import { Prisma } from "@prisma/client";
import { assetSelectFields } from "../asset/asset.repository.const.js";

export const tradeSelectFields = {
    id: true,
    side: true,
    price: true,
    amount: true,
    feeRate: true,
    executedAt: true,
    note: true,
    createdAt: true,
    updatedAt: true,
    asset: { select: assetSelectFields },
    tags: {
        select: {
            tag: {
                select: {
                    id: true,
                    name: true,
                    color: true,
                },
            },
        },
    },
} satisfies Prisma.TradeSelect;

export type TradeSelect = Prisma.TradeGetPayload<{
    select: typeof tradeSelectFields;
}>;

export const tradeDeltaSelectFields = {
    side: true,
    price: true,
    amount: true,
    assetId: true,
} satisfies Prisma.TradeSelect;

export type TradeDeltaSelect = Prisma.TradeGetPayload<{
    select: typeof tradeDeltaSelectFields;
}>;
