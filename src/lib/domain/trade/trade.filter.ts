/* eslint-disable no-magic-numbers */
import { Prisma } from "@prisma/client";
import { dayjs } from "@/lib/date/date.js";
import { ListTradesQuery } from "@/lib/validation/trade/trade.schema.js";
import { PeriodEnum, SortEnum } from "@/lib/validation/shared.schema.js";

export const buildTradesOrderBy = (
    sort: ListTradesQuery["sort"]
): Prisma.TradeOrderByWithRelationInput => ({
    executedAt: sort === SortEnum.Oldest ? "asc" : "desc",
});

export const buildTradesFilter = ({
    side,
    period,
    assetIds,
}: Omit<
    ListTradesQuery,
    "cursor" | "limit" | "sort"
>): Prisma.TradeWhereInput => {
    const filters: Prisma.TradeWhereInput[] = [];

    if (side) {
        filters.push({ side });
    }

    if (assetIds?.length) {
        filters.push({ assetId: { in: assetIds } });
    }

    if (period && period !== PeriodEnum.All) {
        const now = dayjs.utc();

        let from = now.startOf("day");

        if (period === PeriodEnum.Week) {
            from = now.subtract(7, "day");
        } else if (period === PeriodEnum.Month) {
            from = now.subtract(30, "day");
        }

        filters.push({ executedAt: { gte: from.toDate() } });
    }

    return filters.length > 0 ? { AND: filters } : {};
};
