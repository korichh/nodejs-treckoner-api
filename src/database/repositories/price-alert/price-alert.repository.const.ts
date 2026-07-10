import { Prisma } from "@prisma/client";
import { assetSelectFields } from "@/database/repositories/asset/asset.repository.const.js";

export const priceAlertSelectFields = {
    id: true,
    portfolioId: true,
    symbol: true,
    direction: true,
    targetMode: true,
    targetValue: true,
    targetPrice: true,
    note: true,
    repeat: true,
    armed: true,
    channels: true,
    status: true,
    triggeredAt: true,
    actualPrice: true,
    createdAt: true,
    asset: { select: assetSelectFields },
} satisfies Prisma.PriceAlertSelect;

export type PriceAlertSelect = Prisma.PriceAlertGetPayload<{
    select: typeof priceAlertSelectFields;
}>;
