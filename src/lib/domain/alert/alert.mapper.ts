import { Prisma } from "@prisma/client";
import { computeAlertDelta } from "./alert.utils.js";
import { toAssetShape } from "../trade/trade.utils.js";
import { AlertSummary } from "@/lib/validation/alert/alert.schema.js";
import { PriceAlertSelect } from "@/database/repositories/price-alert/price-alert.repository.const.js";

export const mapAlertToSummary = (
    alert: PriceAlertSelect,
    currentPrice: Prisma.Decimal | null
): AlertSummary => {
    const { deltaAbsolute, deltaPercent } =
        currentPrice === null
            ? { deltaAbsolute: null, deltaPercent: null }
            : computeAlertDelta(
                alert.direction,
                alert.targetPrice,
                currentPrice
            );

    return {
        id: alert.id,
        asset: toAssetShape(alert.asset),
        direction: alert.direction,
        targetMode: alert.targetMode,
        targetValue: alert.targetValue.toString(),
        targetPrice: alert.targetPrice.toString(),
        currentPrice: currentPrice === null ? null : currentPrice.toString(),
        deltaAbsolute: deltaAbsolute === null ? null : deltaAbsolute.toString(),
        deltaPercent: deltaPercent === null ? null : deltaPercent.toString(),
        note: alert.note,
        repeat: alert.repeat,
        channels: alert.channels,
        status: alert.status,
        triggeredAt: alert.triggeredAt?.toISOString() ?? null,
        actualPrice:
            alert.actualPrice === null ? null : alert.actualPrice.toString(),
        createdAt: alert.createdAt.toISOString(),
    };
};
