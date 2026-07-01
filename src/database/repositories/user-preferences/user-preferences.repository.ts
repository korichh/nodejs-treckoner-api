import { Prisma, PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import {
    PreferencesSelect,
    preferencesSelectFields,
} from "./user-preferences.repository.const.js";

export type UserPreferencesRepository = BaseRepository<"userPreferences"> & {
    findByUserId: (userId: string) => Promise<PreferencesSelect>;

    updatePreferences: (
        userId: string,
        data: Prisma.UserPreferencesUpdateInput
    ) => Promise<PreferencesSelect>;
};

export const createUserPreferencesRepository = (
    prisma: PrismaClient
): UserPreferencesRepository => {
    const repository = generateRepository(prisma, "UserPreferences");

    return {
        ...repository,

        findByUserId: async (userId) => {
            const preferences = await prisma.userPreferences.findUnique({
                where: { userId },
                select: preferencesSelectFields,
            });

            if (!preferences) {
                return await prisma.userPreferences.create({
                    data: { userId },
                    select: preferencesSelectFields,
                });
            }

            return preferences;
        },

        updatePreferences: (userId, data) =>
            prisma.userPreferences.update({
                where: { userId },
                data,
                select: preferencesSelectFields,
            }),
    };
};

addDIResolverName(createUserPreferencesRepository, "userPreferencesRepository");
