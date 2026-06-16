import { Prisma } from "@prisma/client";
import type { ListPortfoliosQuery } from "@/lib/validation/portfolio/portfolio.schema.js";

export const buildPortfoliosSearchFilter = (
    search: string
): Prisma.PortfolioWhereInput => ({
    name: { contains: search, mode: "insensitive" },
});

export const buildPortfoliosFilter = ({
    type,
    search,
}: Omit<
    ListPortfoliosQuery,
    "cursor" | "limit"
>): Prisma.PortfolioWhereInput => {
    const filters: Prisma.PortfolioWhereInput[] = [{ deletedAt: null }];

    if (search) {
        filters.push(buildPortfoliosSearchFilter(search));
    }

    if (type) {
        filters.push({ type });
    }

    return { AND: filters };
};
