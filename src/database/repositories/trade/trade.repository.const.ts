import { Prisma } from "@prisma/client";
import { assetSelectFields } from "../asset/asset.repository.const.js";

export const tradeSelectFields = {
    id: true,
    side: true,
    price: true,
    amount: true,
    feeRate: true,
    leverage: true,
    margin: true,
    liquidationPrice: true,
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
