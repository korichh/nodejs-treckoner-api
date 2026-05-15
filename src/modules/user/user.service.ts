import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UserInfo } from "@/lib/domain/auth/user-info.types.js";
import { localization } from "@/lib/localization/localization.js";
import { GetMeResponse } from "@/lib/validation/user/user.schema.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";

export type UserService = {
    getMe: (args: { userInfo: UserInfo }) => Promise<GetMeResponse>;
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
});

addDIResolverName(createUserService, "userService");
