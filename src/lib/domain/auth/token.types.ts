import { UserInfo } from "./user-info.types.js";

export enum JwtType {
    Access = "access",
    Refresh = "refresh",
    ResetPassword = "reset_password",
}

export type AuthJwtFields = {
    userInfo: UserInfo;
};

export type ResetJwtFields = {
    userId: string;
};

export type JwtPayload<TFields> = TFields & {
    type: JwtType;
};
