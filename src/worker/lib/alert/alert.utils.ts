import { AlertDirectionEnum, Prisma } from "@prisma/client";

export const hasCrossedTarget = (
    direction: AlertDirectionEnum,
    targetPrice: Prisma.Decimal,
    currentPrice: Prisma.Decimal
): boolean =>
    direction === AlertDirectionEnum.Above
        ? currentPrice.gte(targetPrice)
        : currentPrice.lte(targetPrice);
