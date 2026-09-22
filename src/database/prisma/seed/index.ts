/* eslint-disable no-console */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { seedTags } from "./seeders/tag.seeder.js";
import { seedUser } from "./seeders/user.seeder.js";
import { seedAssets } from "./seeders/asset.seeder.js";
import { seedAlerts } from "./seeders/alert.seeder.js";
import { seedTrades } from "./seeders/trade.seeder.js";
import { SEED_PORTFOLIOS } from "./data/portfolios.data.js";
import { seedPortfolios } from "./seeders/portfolio.seeder.js";
import { seedPreferences } from "./seeders/preferences.seeder.js";
import { seedPriceSubscriptions } from "./seeders/subscribe.seeder.js";

const databaseUrl = process.env.DATABASE_URL;
const redisUrl = process.env.REDIS_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is not found");
}

if (!redisUrl) {
    throw new Error("REDIS_URL is not found");
}

const prisma = new PrismaClient({ datasourceUrl: databaseUrl });

const main = async () => {
    const user = await seedUser(prisma);

    console.log(`Seeding for ${user.email} (${user.id})`);

    const portfolioIdByName = await seedPortfolios(prisma, user.id);
    const assetIdBySymbol = await seedAssets(prisma);
    const tagIdByName = await seedTags(prisma, user.id);

    await seedTrades(prisma, portfolioIdByName, assetIdBySymbol, tagIdByName);

    await seedAlerts(prisma, portfolioIdByName, assetIdBySymbol);

    await seedPreferences(
        prisma,
        user.id,
        portfolioIdByName.get(SEED_PORTFOLIOS[0])
    );

    await seedPriceSubscriptions(redisUrl, [...assetIdBySymbol.keys()]);

    console.log("Done.");
};

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
