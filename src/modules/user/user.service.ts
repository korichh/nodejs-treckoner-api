import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UserInfo } from "@/lib/domain/auth/user-info.types.js";
import { localization } from "@/lib/localization/localization.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";
import {
    GetMeResponse,
    UpdateMeBody,
    UpdateMeResponse,
} from "@/lib/validation/user/user.schema.js";

export type UserService = {
    getMe: (args: { userInfo: UserInfo }) => Promise<GetMeResponse>;

    updateMe: (args: {
        userInfo: UserInfo;
        input: UpdateMeBody;
    }) => Promise<UpdateMeResponse>;
};

export const createUserService = (
    userRepository: UserRepository
): UserService => ({
    getMe: async ({ userInfo }) => {
        const user = await userRepository.findUserById(userInfo.id);

        if (!user) {
            throw NotFoundError(localization.auth.userNotFound);
        }

        return {
            message: localization.user.getMe,
            data: user,
        };
    },

    updateMe: async ({ userInfo, input }) => {
        const user = await userRepository.updateUser(userInfo.id, input);

        return {
            message: localization.user.updateMe,
            data: user,
        };
    },
});

addDIResolverName(createUserService, "userService");
