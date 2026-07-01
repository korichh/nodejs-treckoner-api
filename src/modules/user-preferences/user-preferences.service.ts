import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UserInfo } from "@/lib/domain/auth/user-info.types.js";
import { localization } from "@/lib/localization/localization.js";
import { mapUserPreferences } from "@/lib/domain/user-preferences/user-preferences.mapper.js";
import { UserPreferencesRepository } from "@/database/repositories/user-preferences/user-preferences.repository.js";
import {
    GetUserPreferencesResponse,
    UpdatePreferencesBody,
    UpdatePreferencesResponse,
} from "@/lib/validation/user-preferences/user-preferences.schema.js";

export type UserPreferencesService = {
    getPreferences: (args: {
        userInfo: UserInfo;
    }) => Promise<GetUserPreferencesResponse>;

    updatePreferences: (args: {
        userInfo: UserInfo;
        body: UpdatePreferencesBody;
    }) => Promise<UpdatePreferencesResponse>;
};

export const createUserPreferencesService = (
    userPreferencesRepository: UserPreferencesRepository
): UserPreferencesService => ({
    getPreferences: async ({ userInfo }) => {
        const preferences = await userPreferencesRepository.findByUserId(
            userInfo.id
        );

        return {
            message: localization.userPreferences.get,
            data: mapUserPreferences(preferences),
        };
    },

    updatePreferences: async ({ userInfo, body }) => {
        const preferences = await userPreferencesRepository.updatePreferences(
            userInfo.id,
            body
        );

        return {
            message: localization.userPreferences.update,
            data: mapUserPreferences(preferences),
        };
    },
});

addDIResolverName(createUserPreferencesService, "userPreferencesService");
