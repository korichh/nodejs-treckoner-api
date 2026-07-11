import { Redis } from "ioredis";
import { hasCrossedTarget } from "./alert.utils.js";
import { logger } from "@/worker/lib/logger/logger.js";
import { Queues } from "@/worker/lib/queues/queues.js";
import { EmailWorkerJob } from "@/worker/workers/email/email.types.js";
import { Repositories } from "@/worker/lib/repositories/repositories.js";
import { AlertChannelEnum, AlertStatusEnum, Prisma } from "@prisma/client";
import { BinancePriceCacheEntry } from "@/worker/lib/binance/binance.types.js";
import { TelegramWorkerJob } from "@/worker/workers/telegram/telegram.types.js";
import { ALERT_STATUS_CHANGED_CHANNEL } from "@/worker/lib/alert/alert.const.js";
import { AssetPriceWorkerJob } from "@/worker/workers/asset-price/asset-price.types.js";
import { PriceAlertSelect } from "@/database/repositories/price-alert/price-alert.repository.const.js";
import {
    BINANCE_PRICE_UPDATES_CHANNEL_PREFIX,
    getSymbolFromBinancePriceChannel,
} from "@/worker/lib/binance/binance.const.js";

// Independent Redis pub/sub subscriber - Observer pattern. Reuses the exact
// per-symbol channel asset-price.stream.ts publishes ticks to, so the price
// flush loop never knows alerts exist.
export const createAlertChecker = (
    redis: Redis,
    repositories: Repositories,
    queues: Queues
) => {
    const subscriber = redis.duplicate();

    const publishStatusChanged = async (alertId: string) => {
        await redis.publish(
            ALERT_STATUS_CHANGED_CHANNEL,
            JSON.stringify({ alertId })
        );
    };

    const rearmIfCrossedBack = async (
        alert: PriceAlertSelect,
        crossed: boolean
    ) => {
        if (!crossed && !alert.armed && alert.repeat) {
            await repositories.priceAlert.rearm(alert.id);
            await publishStatusChanged(alert.id);
        }
    };

    const notifyChannels = async (
        alert: PriceAlertSelect,
        actualPrice: string
    ) => {
        const contact = await repositories.portfolio.findOwnerContact(
            alert.portfolioId
        );

        if (!contact) {
            return;
        }

        if (alert.channels.includes(AlertChannelEnum.Email)) {
            await queues.email.addTyped(EmailWorkerJob.SendPriceAlertEmail, {
                to: contact.email,
                symbol: alert.symbol,
                direction: alert.direction,
                targetPrice: alert.targetPrice.toString(),
                actualPrice,
                note: alert.note,
            });
        }

        if (
            alert.channels.includes(AlertChannelEnum.Telegram) &&
            contact.telegramChatId
        ) {
            await queues.telegram.addTyped(
                TelegramWorkerJob.SendPriceAlertTelegram,
                {
                    chatId: contact.telegramChatId,
                    symbol: alert.symbol,
                    direction: alert.direction,
                    targetPrice: alert.targetPrice.toString(),
                    actualPrice,
                    note: alert.note,
                }
            );
        }
    };

    const triggerAlert = async (
        alert: PriceAlertSelect,
        currentPrice: Prisma.Decimal
    ) => {
        const status = alert.repeat
            ? AlertStatusEnum.Active
            : AlertStatusEnum.Triggered;

        const { assetDeleted } = await repositories.priceAlert.markTriggered(
            alert.id,
            alert.asset.id,
            { actualPrice: currentPrice, status }
        );

        if (assetDeleted) {
            await queues.assetPrice.addTyped(AssetPriceWorkerJob.Unsubscribe, {
                symbol: alert.symbol,
            });
        }

        await publishStatusChanged(alert.id);
        await notifyChannels(alert, currentPrice.toString());
    };

    const checkAlert = async (
        alert: PriceAlertSelect,
        currentPrice: Prisma.Decimal
    ) => {
        const crossed = hasCrossedTarget(
            alert.direction,
            alert.targetPrice,
            currentPrice
        );

        if (crossed && alert.armed) {
            await triggerAlert(alert, currentPrice);
        } else {
            await rearmIfCrossedBack(alert, crossed);
        }
    };

    const handleTick = async (channel: string, message: string) => {
        const symbol = getSymbolFromBinancePriceChannel(channel);
        const entry: BinancePriceCacheEntry = JSON.parse(message);
        const currentPrice = new Prisma.Decimal(entry.price);

        const alerts = await repositories.priceAlert.findActiveBySymbol(symbol);

        for (const alert of alerts) {
            await checkAlert(alert, currentPrice);
        }
    };

    subscriber.on("pmessage", (_pattern, channel, message) => {
        handleTick(channel, message).catch((err) => {
            logger.error({ err }, "Alert check failed");
        });
    });

    subscriber.on("error", (err) => {
        logger.error({ err }, "Alert checker redis error");
    });

    void subscriber.psubscribe(`${BINANCE_PRICE_UPDATES_CHANNEL_PREFIX}*`);

    return {
        close: () => subscriber.quit(),
    };
};

export type AlertChecker = ReturnType<typeof createAlertChecker>;
