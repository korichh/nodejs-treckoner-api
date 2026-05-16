import { Prisma } from "@prisma/client";

export const userSelectFields = {
    id: true,
    email: true,
    firstName: true,
    lastName: true,
    passwordHash: true,
    isVerified: true,
    platformRole: true,
    paymentPlan: true,
    oauthAccounts: { select: { id: true } },
} satisfies Prisma.UserSelect;

export type UserSelect = Prisma.UserGetPayload<{
    select: typeof userSelectFields;
}>;

export const userRegisterSelectFields = {
    id: true,
    isVerified: true,
    passwordHash: true,
    oauthAccounts: { select: { id: true } },
} satisfies Prisma.UserSelect;

export type UserRegisterSelect = Prisma.UserGetPayload<{
    select: typeof userRegisterSelectFields;
}>;
