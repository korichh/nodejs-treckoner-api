/* eslint-disable no-magic-numbers */
import { AlertSummary } from "@/lib/validation/alert/alert.schema.js";
import {
    AlertDirectionEnum,
    AlertTargetModeEnum,
    Prisma,
} from "@prisma/client";

/**
 * Resolves a user-entered target (absolute price, or a % magnitude from
 * either the current price or their average entry) into one absolute
 * targetPrice, frozen at creation time. Percent modes are always a positive
 * magnitude in the request - direction decides whether it's added or
 * subtracted from the base price.
 */
export const resolveTargetPrice = (
    direction: AlertDirectionEnum,
    targetMode: AlertTargetModeEnum,
    targetValue: Prisma.Decimal,
    currentPrice: Prisma.Decimal,
    avgEntry: Prisma.Decimal | null
): Prisma.Decimal => {
    if (targetMode === AlertTargetModeEnum.Absolute) {
        return targetValue;
    }

    const base =
        targetMode === AlertTargetModeEnum.PercentFromAvgEntry
            ? (avgEntry ?? currentPrice)
            : currentPrice;

    const offset = base.times(targetValue).div(100);

    return direction === AlertDirectionEnum.Above
        ? base.plus(offset)
        : base.minus(offset);
};

export const hasCrossedTarget = (
    direction: AlertDirectionEnum,
    targetPrice: Prisma.Decimal,
    currentPrice: Prisma.Decimal
): boolean =>
    direction === AlertDirectionEnum.Above
        ? currentPrice.gte(targetPrice)
        : currentPrice.lte(targetPrice);

// Distance remaining to the target, in the direction that matters: positive
// while not yet crossed, negative/zero once price has crossed past target.
// Plain targetPrice-minus-currentPrice would flip sign depending on
// direction and read as a loss for "Below" alerts even when nothing has
// happened yet, so direction picks which side of the subtraction current/
// target go on.
export const computeAlertDelta = (
    direction: AlertDirectionEnum,
    targetPrice: Prisma.Decimal,
    currentPrice: Prisma.Decimal
): { deltaAbsolute: Prisma.Decimal; deltaPercent: Prisma.Decimal | null } => {
    const deltaAbsolute =
        direction === AlertDirectionEnum.Above
            ? targetPrice.minus(currentPrice)
            : currentPrice.minus(targetPrice);

    const deltaPercent = currentPrice.isZero()
        ? null
        : deltaAbsolute.div(currentPrice).times(100);

    return { deltaAbsolute, deltaPercent };
};

// Re-derives the price-dependent fields of an already-mapped summary from a
// fresh tick, without needing the raw DB row - mirrors applyPriceToSummary
// for assets, so the SSE stream can patch in place on every tick.
export const applyPriceToAlertSummary = (
    summary: AlertSummary,
    currentPrice: Prisma.Decimal
): AlertSummary => {
    const targetPrice = new Prisma.Decimal(summary.targetPrice);

    const { deltaAbsolute, deltaPercent } = computeAlertDelta(
        summary.direction,
        targetPrice,
        currentPrice
    );

    return {
        ...summary,
        currentPrice: currentPrice.toString(),
        deltaAbsolute: deltaAbsolute.toString(),
        deltaPercent: deltaPercent === null ? null : deltaPercent.toString(),
    };
};
