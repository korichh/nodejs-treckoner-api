import { Prisma } from "@prisma/client";

export const userSelectFields = {
    id: true,
    email: true,
    firstName: true,
    lastName: true,
    passwordHash: true,
} satisfies Prisma.UserSelect;

export type UserSelect = Prisma.UserGetPayload<{
    select: typeof userSelectFields;
}>;
