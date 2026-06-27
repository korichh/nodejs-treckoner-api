import { Prisma } from "@prisma/client";

export const preferencesSelectFields = {
    displayCurrency: true,
    defaultFeeRate: true,
} satisfies Prisma.UserPreferencesSelect;

export type PreferencesSelect = Prisma.UserPreferencesGetPayload<{
    select: typeof preferencesSelectFields;
}>;
