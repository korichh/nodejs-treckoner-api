import { dayjs } from "@/lib/date/date.js";
import { Prisma, PrismaClient } from "@prisma/client";
import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import { PORTFOLIO_SOFT_DELETE_GRACE_DAYS } from "@/lib/domain/portfolio/portfolio.const.js";
import {
    getCursorParams,
    getNextCursor,
} from "@/lib/pagination/cursor.pagination.js";
import {
    DeletedPortfolioSelect,
    deletedPortfolioSelectFields,
    PortfolioSelect,
    portfolioSelectFields,
} from "./portfolio.repository.const.js";

export type PortfolioRepository = BaseRepository<"portfolio"> & {
    findPortfoliosByUser: (
        userId: string,
        params: {
            cursor?: string;
            limit: number;
            where?: Prisma.PortfolioWhereInput;
        }
    ) => Promise<{ items: PortfolioSelect[]; nextCursor: string | null }>;

    findDeletedPortfoliosByUser: (
        userId: string,
        params: { cursor?: string; limit: number }
    ) => Promise<{
        items: DeletedPortfolioSelect[];
        nextCursor: string | null;
    }>;

    findPortfolioById: (
        id: string,
        userId: string
    ) => Promise<PortfolioSelect | null>;

    findPortfolioByIdOrFail: (
        id: string,
        userId: string
    ) => Promise<PortfolioSelect>;

    findDeletedPortfolioById: (
        id: string,
        userId: string
    ) => Promise<DeletedPortfolioSelect | null>;

    findSelectedPortfolio: (userId: string) => Promise<PortfolioSelect | null>;

    countActiveByUser: (userId: string) => Promise<number>;

    countDeletedByUser: (userId: string) => Promise<number>;

    createPortfolio: (
        userId: string,
        input: Pick<
            Prisma.PortfolioUncheckedCreateInput,
            "name" | "description"
        >
    ) => Promise<PortfolioSelect>;

    updatePortfolio: (
        id: string,
        userId: string,
        input: Pick<
            Prisma.PortfolioUncheckedUpdateInput,
            "name" | "description"
        >
    ) => Promise<PortfolioSelect>;

    selectPortfolio: (userId: string, portfolioId: string) => Promise<void>;

    clearSelectedPortfolio: (userId: string) => Promise<void>;

    softDeletePortfolio: (id: string, userId: string) => Promise<void>;

    restorePortfolio: (id: string, userId: string) => Promise<PortfolioSelect>;

    /**
     * Hard-deletes portfolios soft-deleted more than PORTFOLIO_SOFT_DELETE_GRACE_DAYS
     * days ago. Must be called by a scheduled background job — not triggered by user
     * requests.
     */
    purgeExpiredPortfolios: () => Promise<void>;

    findOwnerContact: (
        portfolioId: string
    ) => Promise<{ email: string; telegramChatId: string | null } | null>;

    /**
     * All active portfolios for a user, unpaginated - dashboard aggregation
     * needs every portfolio to compute totals across. Newest first, so
     * callers can slice() for "latest N".
     */
    findAllActiveByUser: (userId: string) => Promise<PortfolioSelect[]>;
};

export const createPortfolioRepository = (
    prisma: PrismaClient
): PortfolioRepository => {
    const repository = generateRepository(prisma, "Portfolio");

    return {
        ...repository,

        findPortfoliosByUser: async (userId, { cursor, limit, where = {} }) => {
            const rows = await prisma.portfolio.findMany({
                where: { userId, ...where },
                select: portfolioSelectFields,
                orderBy: { createdAt: "asc" },
                ...getCursorParams({ cursor, limit }),
            });

            return {
                items: rows.slice(0, limit),
                nextCursor: getNextCursor(rows, limit),
            };
        },

        findDeletedPortfoliosByUser: async (userId, { cursor, limit }) => {
            const rows = await prisma.portfolio.findMany({
                where: { userId, deletedAt: { not: null } },
                select: deletedPortfolioSelectFields,
                orderBy: { deletedAt: "desc" },
                ...getCursorParams({ cursor, limit }),
            });

            return {
                items: rows.slice(0, limit),
                nextCursor: getNextCursor(rows, limit),
            };
        },

        findPortfolioById: (id, userId) => {
            return prisma.portfolio.findUnique({
                where: { id, userId, deletedAt: null },
                select: portfolioSelectFields,
            });
        },

        findPortfolioByIdOrFail: async (id, userId) => {
            const portfolio = await prisma.portfolio.findUnique({
                where: { id, userId, deletedAt: null },
                select: portfolioSelectFields,
            });

            if (!portfolio) {
                throw NotFoundError(localization.portfolio.notFound);
            }

            return portfolio;
        },

        findDeletedPortfolioById: (id, userId) => {
            return prisma.portfolio.findFirst({
                where: { id, userId, deletedAt: { not: null } },
                select: deletedPortfolioSelectFields,
            });
        },

        findSelectedPortfolio: async (userId) => {
            const prefs = await prisma.userPreferences.findUnique({
                where: { userId },
                select: { lastPortfolioId: true },
            });

            if (!prefs?.lastPortfolioId) {
                return null;
            }

            return prisma.portfolio.findUnique({
                where: { id: prefs.lastPortfolioId, userId, deletedAt: null },
                select: portfolioSelectFields,
            });
        },

        countActiveByUser: (userId) => {
            return prisma.portfolio.count({
                where: { userId, deletedAt: null },
            });
        },

        countDeletedByUser: (userId) => {
            return prisma.portfolio.count({
                where: { userId, deletedAt: { not: null } },
            });
        },

        createPortfolio: (userId, input) => {
            return prisma.portfolio.create({
                data: { ...input, userId },
                select: portfolioSelectFields,
            });
        },

        updatePortfolio: (id, userId, input) => {
            return prisma.portfolio.update({
                where: { id, userId, deletedAt: null },
                data: input,
                select: portfolioSelectFields,
            });
        },

        selectPortfolio: async (userId, portfolioId) => {
            await prisma.userPreferences.upsert({
                where: { userId },
                create: { userId, lastPortfolioId: portfolioId },
                update: { lastPortfolioId: portfolioId },
                select: { id: true },
            });
        },

        clearSelectedPortfolio: async (userId) => {
            await prisma.userPreferences.upsert({
                where: { userId },
                create: { userId },
                update: { lastPortfolioId: null },
                select: { id: true },
            });
        },

        softDeletePortfolio: async (id, userId) => {
            await prisma.portfolio.update({
                where: { id, userId },
                data: { deletedAt: dayjs.utc().toDate() },
                select: { id: true },
            });
        },

        restorePortfolio: (id, userId) => {
            return prisma.portfolio.update({
                where: { id, userId },
                data: { deletedAt: null },
                select: portfolioSelectFields,
            });
        },

        purgeExpiredPortfolios: async () => {
            await prisma.portfolio.deleteMany({
                where: {
                    deletedAt: {
                        lte: dayjs
                            .utc()
                            .subtract(PORTFOLIO_SOFT_DELETE_GRACE_DAYS, "day")
                            .toDate(),
                    },
                },
            });
        },

        findOwnerContact: async (portfolioId) => {
            const portfolio = await prisma.portfolio.findUnique({
                where: { id: portfolioId },
                select: {
                    user: {
                        select: {
                            email: true,
                            preferences: { select: { telegramChatId: true } },
                        },
                    },
                },
            });

            if (!portfolio) {
                return null;
            }

            return {
                email: portfolio.user.email,
                telegramChatId:
                    portfolio.user.preferences?.telegramChatId ?? null,
            };
        },

        findAllActiveByUser: (userId) =>
            prisma.portfolio.findMany({
                where: { userId, deletedAt: null },
                select: portfolioSelectFields,
                orderBy: { createdAt: "desc" },
            }),
    };
};

addDIResolverName(createPortfolioRepository, "portfolioRepository");
