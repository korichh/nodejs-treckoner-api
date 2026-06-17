import { PrismaClient } from "@prisma/client";

export const createPrisma = (datasourceUrl: string) => {
    return new PrismaClient({ datasourceUrl });
};
