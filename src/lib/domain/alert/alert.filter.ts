/* eslint-disable no-magic-numbers */
import { Prisma } from "@prisma/client";
import { dayjs } from "@/lib/date/date.js";
import { PeriodEnum } from "@/lib/validation/shared.schema.js";
import { ListAlertsQuery } from "@/lib/validation/alert/alert.schema.js";

export const buildAlertsFilter = ({
    status,
    direction,
    period,
    assetIds,
}: Omit<ListAlertsQuery, "cursor" | "limit">): Prisma.PriceAlertWhereInput => {
    const filters: Prisma.PriceAlertWhereInput[] = [];

    if (status) {
        filters.push({ status });
    }

    if (direction) {
        filters.push({ direction });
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

        filters.push({ createdAt: { gte: from.toDate() } });
    }

    return { AND: filters };
};
