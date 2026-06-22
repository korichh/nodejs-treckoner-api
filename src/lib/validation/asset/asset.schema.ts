/* eslint-disable no-magic-numbers */
import z from "zod";
import { AssetTypeEnum } from "@prisma/client";

export const searchAssetsQuerySchema = z.object({
    q: z.string().trim().min(1).max(20),
    type: z.enum(AssetTypeEnum),
});

export type SearchAssetsQuery = z.infer<typeof searchAssetsQuerySchema>;

export const assetSearchResultSchema = z.object({
    symbol: z.string(),
    baseAsset: z.string(),
    baseAssetName: z.string().nullable(),
    quoteAsset: z.string(),
    status: z.string(),
    isSpotTradingAllowed: z.boolean(),
    type: z.enum(AssetTypeEnum),
});

export type AssetSearchResult = z.infer<typeof assetSearchResultSchema>;

export const assetSearchResultListSchema = z.array(assetSearchResultSchema);

export type AssetSearchResultList = z.infer<typeof assetSearchResultListSchema>;

export const searchAssetsResponseSchema = z.object({
    message: z.string(),
    data: z.array(assetSearchResultSchema),
});

export type SearchAssetsResponse = z.infer<typeof searchAssetsResponseSchema>;
