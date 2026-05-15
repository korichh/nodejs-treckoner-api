import { Prisma } from "@prisma/client";

export const tokenSelectFields = {
    id: true,
} satisfies Prisma.TokenSelect;

export type TokenSelect = Prisma.TokenGetPayload<{
    select: typeof tokenSelectFields;
}>;
