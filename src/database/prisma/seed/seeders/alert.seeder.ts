/* eslint-disable no-console */
import { daysAgo } from "../lib/date.util.js";
import { SEED_ALERTS } from "../data/alerts.data.js";
import {
    AlertChannelEnum,
    AlertStatusEnum,
    AlertTargetModeEnum,
    PrismaClient,
} from "@prisma/client";

export const seedAlerts = async (
    prisma: PrismaClient,
    portfolioIdByName: Map<string, string>,
    assetIdBySymbol: Map<string, string>
): Promise<void> => {
    for (const seedAlert of SEED_ALERTS) {
        const portfolioId = portfolioIdByName.get(seedAlert.portfolio);
        const assetId = assetIdBySymbol.get(seedAlert.symbol);

        if (!portfolioId || !assetId) {
            continue;
        }

        await prisma.priceAlert.create({
            data: {
                portfolioId,
                assetId,
                symbol: seedAlert.symbol,
                direction: seedAlert.direction,
                targetMode: AlertTargetModeEnum.Absolute,
                targetValue: seedAlert.targetPrice,
                targetPrice: seedAlert.targetPrice,
                note: seedAlert.note ?? null,
                repeat: seedAlert.repeat,
                channels: [AlertChannelEnum.Email],
                status: seedAlert.status,
                armed: seedAlert.status === AlertStatusEnum.Active,
                triggeredAt:
                    seedAlert.triggeredDaysAgo === undefined
                        ? null
                        : daysAgo(seedAlert.triggeredDaysAgo),
                actualPrice: seedAlert.actualPrice ?? null,
            },
        });
    }

    console.log(`Seeded ${SEED_ALERTS.length} price alerts`);
};
