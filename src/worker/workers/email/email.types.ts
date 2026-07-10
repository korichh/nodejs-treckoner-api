import { AlertDirectionEnum } from "@prisma/client";

export enum EmailWorkerJob {
    SendResetPasswordEmail = "send-reset-password-email",
    SendOtpEmail = "send-otp-email",
    SendWelcomeEmail = "send-welcome-email",
    SendSubscriptionStartedEmail = "send-subscription-started-email",
    SendTrialEndingEmail = "send-trial-ending-email",
    SendPaymentFailedEmail = "send-payment-failed-email",
    SendSubscriptionCancelledEmail = "send-subscription-cancelled-email",
    SendPriceAlertEmail = "send-price-alert-email",
}

export type EmailJobPayloads = {
    [EmailWorkerJob.SendResetPasswordEmail]: {
        to: string;
        resetPasswordUrl: string;
    };
    [EmailWorkerJob.SendOtpEmail]: { to: string; otpCode: string };
    [EmailWorkerJob.SendWelcomeEmail]: { to: string; firstName: string };
    [EmailWorkerJob.SendSubscriptionStartedEmail]: {
        to: string;
        plan: string;
        isTrial: boolean;
    };
    [EmailWorkerJob.SendTrialEndingEmail]: { to: string };
    [EmailWorkerJob.SendPaymentFailedEmail]: { to: string };
    [EmailWorkerJob.SendSubscriptionCancelledEmail]: { to: string };
    [EmailWorkerJob.SendPriceAlertEmail]: {
        to: string;
        symbol: string;
        direction: AlertDirectionEnum;
        targetPrice: string;
        actualPrice: string;
        note?: string | null;
    };
};
