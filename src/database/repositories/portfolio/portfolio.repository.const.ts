import { Prisma } from "@prisma/client";

export const portfolioSelectFields = {
    id: true,
    name: true,
    type: true,
    description: true,
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.PortfolioSelect;

export type PortfolioSelect = Prisma.PortfolioGetPayload<{
    select: typeof portfolioSelectFields;
}>;

export const deletedPortfolioSelectFields = {
    id: true,
    name: true,
    type: true,
    description: true,
    deletedAt: true,
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.PortfolioSelect;

export type DeletedPortfolioSelect = Prisma.PortfolioGetPayload<{
    select: typeof deletedPortfolioSelectFields;
}>;
