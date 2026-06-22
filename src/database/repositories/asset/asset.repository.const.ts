import { Prisma } from "@prisma/client";

export const assetSelectFields = {
    id: true,
    symbol: true,
    baseAsset: true,
    baseAssetName: true,
    quoteAsset: true,
    status: true,
    isSpotTradingAllowed: true,
    type: true,
} satisfies Prisma.AssetSelect;

export type AssetSelect = Prisma.AssetGetPayload<{
    select: typeof assetSelectFields;
}>;
