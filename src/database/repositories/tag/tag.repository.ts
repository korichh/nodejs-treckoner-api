import { Prisma, PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { TagSelect, tagSelectFields } from "./tag.repository.const.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import {
    getCursorParams,
    getNextCursor,
} from "@/lib/pagination/cursor.pagination.js";

export type TagRepository = BaseRepository<"tag"> & {
    findByUser: (
        userId: string,
        params: {
            cursor?: string;
            limit: number;
            where?: Prisma.TagWhereInput;
        }
    ) => Promise<{ items: TagSelect[]; nextCursor: string | null }>;

    countByUser: (
        userId: string,
        where?: Prisma.TagWhereInput
    ) => Promise<number>;

    findDistinctByPortfolio: (portfolioId: string) => Promise<TagSelect[]>;

    findByIdAndUser: (id: string, userId: string) => Promise<TagSelect | null>;

    findByUserAndName: (
        userId: string,
        name: string,
        excludeId?: string
    ) => Promise<TagSelect | null>;

    createTag: (
        userId: string,
        data: { name: string; color: string }
    ) => Promise<TagSelect>;

    updateTag: (
        id: string,
        data: { name?: string; color?: string }
    ) => Promise<TagSelect>;

    deleteTag: (id: string) => Promise<void>;
};

export const createTagRepository = (prisma: PrismaClient): TagRepository => {
    const repository = generateRepository(prisma, "Tag");

    return {
        ...repository,

        findByUser: async (userId, { cursor, limit, where = {} }) => {
            const rows = await prisma.tag.findMany({
                where: { userId, ...where },
                select: tagSelectFields,
                orderBy: [{ createdAt: "desc" }, { id: "asc" }],
                ...getCursorParams({ cursor, limit }),
            });

            return {
                items: rows.slice(0, limit),
                nextCursor: getNextCursor(rows, limit),
            };
        },

        countByUser: (userId, where = {}) =>
            prisma.tag.count({ where: { userId, ...where } }),

        findDistinctByPortfolio: async (portfolioId) => {
            const rows = await prisma.tradeTag.findMany({
                where: { trade: { portfolioId } },
                select: { tag: { select: tagSelectFields } },
                distinct: ["tagId"],
                orderBy: { tag: { name: "asc" } },
            });

            return rows.map((r) => r.tag);
        },

        findByIdAndUser: (id, userId) =>
            prisma.tag.findFirst({
                where: { id, userId },
                select: tagSelectFields,
            }),

        findByUserAndName: (userId, name, excludeId) =>
            prisma.tag.findFirst({
                where: {
                    userId,
                    name,
                    ...(excludeId && { id: { not: excludeId } }),
                },
                select: tagSelectFields,
            }),

        createTag: (userId, { name, color }) =>
            prisma.tag.create({
                data: { userId, name, color },
                select: tagSelectFields,
            }),

        updateTag: (id, data) =>
            prisma.tag.update({
                where: { id },
                data,
                select: tagSelectFields,
            }),

        deleteTag: async (id) => {
            await prisma.tag.delete({ where: { id } });
        },
    };
};

addDIResolverName(createTagRepository, "tagRepository");
