import { Prisma } from "@prisma/client";
import type { ListPortfoliosQuery } from "@/lib/validation/portfolio/portfolio.schema.js";

export const buildPortfoliosSearchFilter = (
    search: string
): Prisma.PortfolioWhereInput => ({
    name: { contains: search, mode: "insensitive" },
});

export const buildPortfoliosFilter = ({
    search,
}: Omit<
    ListPortfoliosQuery,
    "cursor" | "limit"
>): Prisma.PortfolioWhereInput => {
    const filters: Prisma.PortfolioWhereInput[] = [{ deletedAt: null }];

    if (search) {
        filters.push(buildPortfoliosSearchFilter(search));
    }

    return { AND: filters };
};
