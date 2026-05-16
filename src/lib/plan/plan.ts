import { PaymentPlanEnum } from "@prisma/client";

export const planOrder: Record<PaymentPlanEnum, number> = {
    [PaymentPlanEnum.Free]: 0,
    [PaymentPlanEnum.Premium]: 1,
    [PaymentPlanEnum.Business]: 2,
};
