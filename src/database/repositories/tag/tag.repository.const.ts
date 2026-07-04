import { Prisma } from "@prisma/client";

export const tagSelectFields = {
    id: true,
    name: true,
    color: true,
} satisfies Prisma.TagSelect;

export type TagSelect = Prisma.TagGetPayload<{
    select: typeof tagSelectFields;
}>;
