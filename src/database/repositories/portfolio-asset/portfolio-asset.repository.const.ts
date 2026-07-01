import { Prisma } from "@prisma/client";
import { assetSelectFields } from "@/database/repositories/asset/asset.repository.const.js";

export const portfolioAssetSelectFields = {
    id: true,
    portfolioId: true,
    assetId: true,
    totalBought: true,
    totalBoughtValue: true,
    totalSold: true,
    totalSoldValue: true,
    tradeCount: true,
    asset: { select: assetSelectFields },
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.PortfolioAssetSelect;

export type PortfolioAssetSelect = Prisma.PortfolioAssetGetPayload<{
    select: typeof portfolioAssetSelectFields;
}>;

export type PortfolioAssetDelta = Pick<
    PortfolioAssetSelect,
    | "totalBought"
    | "totalBoughtValue"
    | "totalSold"
    | "totalSoldValue"
    | "tradeCount"
>;
