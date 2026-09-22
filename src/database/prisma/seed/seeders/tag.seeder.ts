import { PrismaClient } from "@prisma/client";
import { SEED_TAGS } from "../data/tags.data.js";

export const seedTags = async (
    prisma: PrismaClient,
    userId: string
): Promise<Map<string, string>> => {
    const tagIdByName = new Map<string, string>();

    for (const name of SEED_TAGS) {
        const tag = await prisma.tag.upsert({
            where: { userId_name: { userId, name } },
            create: { userId, name },
            update: {},
        });

        tagIdByName.set(name, tag.id);
    }

    return tagIdByName;
};
