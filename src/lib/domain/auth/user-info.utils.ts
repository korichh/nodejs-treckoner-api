import { UserInfo } from "./user-info.types.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";

export const buildUserInfo = (user: {
    id: string;
    isVerified: boolean;
    platformRole: PlatformRoleEnum;
    paymentPlan: PaymentPlanEnum;
}): UserInfo => {
    return {
        id: user.id,
        isVerified: user.isVerified,
        platformRole: user.platformRole,
        paymentPlan: user.paymentPlan,
    };
};
