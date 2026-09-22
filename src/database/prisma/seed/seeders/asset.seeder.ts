import { PrismaClient } from "@prisma/client";
import { SEED_ASSETS } from "../data/assets.data.js";

export const seedAssets = async (
    prisma: PrismaClient
): Promise<Map<string, string>> => {
    const assetIdBySymbol = new Map<string, string>();

    for (const seedAsset of SEED_ASSETS) {
        const asset = await prisma.asset.upsert({
            where: { symbol: seedAsset.symbol },
            create: {
                symbol: seedAsset.symbol,
                baseAsset: seedAsset.baseAsset,
                baseAssetName: seedAsset.baseAssetName,
                quoteAsset: seedAsset.quoteAsset,
                status: "TRADING",
                isSpotTradingAllowed: true,
            },
            update: {},
        });

        assetIdBySymbol.set(seedAsset.symbol, asset.id);
    }

    return assetIdBySymbol;
};
