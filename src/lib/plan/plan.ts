import { PaymentPlanEnum } from "@prisma/client";

export const planOrder: Record<PaymentPlanEnum, number> = {
    [PaymentPlanEnum.Free]: 0,
    [PaymentPlanEnum.Premium]: 1,
    [PaymentPlanEnum.Business]: 2,
};

export const UPGRADABLE_PLANS = [
    PaymentPlanEnum.Premium,
    PaymentPlanEnum.Business,
];

export const TRIAL_PERIOD_DAYS = 7;
