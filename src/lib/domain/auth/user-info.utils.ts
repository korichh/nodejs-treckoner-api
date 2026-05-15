import { UserInfo } from "./user-info.types.js";

export const buildUserInfo = (user: { id: string }): UserInfo => {
    return {
        id: user.id,
    };
};
