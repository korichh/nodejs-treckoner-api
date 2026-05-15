/* eslint-disable no-console */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is not found");
}

const prisma = new PrismaClient({ datasourceUrl: databaseUrl });

const main = async () => {};

main()
    .catch((err) => {
        console.error(err);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
