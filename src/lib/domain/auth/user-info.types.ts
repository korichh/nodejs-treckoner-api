import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";

export type UserInfo = {
    id: string;
    isVerified: boolean;
    platformRole: PlatformRoleEnum;
    paymentPlan: PaymentPlanEnum;
};
