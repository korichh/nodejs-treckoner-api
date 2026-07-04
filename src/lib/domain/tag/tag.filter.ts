import { Prisma } from "@prisma/client";
import { ListTagsQuery } from "@/lib/validation/tag/tag.schema.js";

export const buildTagsFilter = ({
    search,
}: Omit<ListTagsQuery, "cursor" | "limit">): Prisma.TagWhereInput => {
    const filters: Prisma.TagWhereInput[] = [];

    if (search) {
        filters.push({ name: { contains: search, mode: "insensitive" } });
    }

    return filters.length > 0 ? { AND: filters } : {};
};
