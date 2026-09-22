/* eslint-disable no-console */
import { D } from "../lib/decimal.util.js";
import { SEED_TRADES } from "../data/trades.data.js";
import { Prisma, PrismaClient } from "@prisma/client";
import { tradeToDelta } from "@/lib/domain/trade/trade.utils.js";

export const seedTrades = async (
    prisma: PrismaClient,
    portfolioIdByName: Map<string, string>,
    assetIdBySymbol: Map<string, string>,
    tagIdByName: Map<string, string>
): Promise<void> => {
    for (const group of SEED_TRADES) {
        const portfolioId = portfolioIdByName.get(group.portfolio);
        const assetId = assetIdBySymbol.get(group.symbol);

        if (!portfolioId || !assetId) {
            console.warn(
                `Skipping ${group.symbol} - portfolio "${group.portfolio}" or asset not found`
            );

            continue;
        }

        let totalBought = D(0);
        let totalBoughtValue = D(0);
        let totalSold = D(0);
        let totalSoldValue = D(0);
        let tradeCount = 0;

        for (const seedTrade of group.trades) {
            const trade = await prisma.trade.create({
                data: {
                    portfolioId,
                    assetId,
                    side: seedTrade.side,
                    price: seedTrade.price,
                    amount: seedTrade.amount,
                    feeRate: seedTrade.feeRate,
                    executedAt: seedTrade.executedAt,
                    note: seedTrade.note ?? null,
                },
            });

            if (seedTrade.tags) {
                await prisma.tradeTag.createMany({
                    data: seedTrade.tags.map((tagName) => ({
                        tradeId: trade.id,
                        tagId: tagIdByName.get(tagName) as string,
                    })),
                });
            }

            const delta = tradeToDelta(seedTrade, 1);

            totalBought = totalBought.plus(delta.totalBought);
            totalBoughtValue = totalBoughtValue.plus(delta.totalBoughtValue);
            totalSold = totalSold.plus(delta.totalSold);
            totalSoldValue = totalSoldValue.plus(delta.totalSoldValue);
            tradeCount += 1;
        }

        await upsertPortfolioAsset(prisma, portfolioId, assetId, {
            totalBought,
            totalBoughtValue,
            totalSold,
            totalSoldValue,
            tradeCount,
        });

        console.log(
            `Seeded ${group.trades.length} trades for ${group.symbol} in ${group.portfolio}`
        );
    }
};

const upsertPortfolioAsset = (
    prisma: PrismaClient,
    portfolioId: string,
    assetId: string,
    delta: {
        totalBought: Prisma.Decimal;
        totalBoughtValue: Prisma.Decimal;
        totalSold: Prisma.Decimal;
        totalSoldValue: Prisma.Decimal;
        tradeCount: number;
    }
) =>
    prisma.portfolioAsset.upsert({
        where: { portfolioId_assetId: { portfolioId, assetId } },
        create: { portfolioId, assetId, ...delta },
        update: {
            totalBought: { increment: delta.totalBought },
            totalBoughtValue: { increment: delta.totalBoughtValue },
            totalSold: { increment: delta.totalSold },
            totalSoldValue: { increment: delta.totalSoldValue },
            tradeCount: { increment: delta.tradeCount },
        },
    });
