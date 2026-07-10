import nodemailer from "nodemailer";
import { AlertDirectionEnum } from "@prisma/client";
import { WorkerEnvConfig } from "@/worker/lib/env/env.js";

export type EmailService = {
    sendResetPasswordEmail: (args: {
        to: string;
        resetPasswordUrl: string;
    }) => Promise<void>;

    sendOtpEmail: (args: { to: string; otpCode: string }) => Promise<void>;

    sendWelcomeEmail: (args: {
        to: string;
        firstName: string;
    }) => Promise<void>;

    sendSubscriptionStartedEmail: (args: {
        to: string;
        plan: string;
        isTrial: boolean;
    }) => Promise<void>;

    sendTrialEndingEmail: (args: { to: string }) => Promise<void>;

    sendPaymentFailedEmail: (args: { to: string }) => Promise<void>;

    sendSubscriptionCancelledEmail: (args: { to: string }) => Promise<void>;

    sendPriceAlertEmail: (args: {
        to: string;
        symbol: string;
        direction: AlertDirectionEnum;
        targetPrice: string;
        actualPrice: string;
        note?: string | null;
    }) => Promise<void>;
};

export const createEmailService = (config: WorkerEnvConfig): EmailService => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: config.SMTP_USER,
            pass: config.SMTP_PASS,
        },
    });

    return {
        sendResetPasswordEmail: async ({ to, resetPasswordUrl }) => {
            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: "Reset your password",
                text: `Click the link below to reset your password. It expires in ${config.JWT_RESET_PASSWORD_EXPIRES_IN}.\n\n${resetPasswordUrl}\n\nIf you didn't request this, ignore this email.`,
            });
        },

        sendOtpEmail: async ({ to, otpCode }) => {
            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: "Your verification code",
                text: `Your verification code is: ${otpCode}\n\nIt expires in ${config.OTP_EXPIRES_IN}. Do not share it with anyone.`,
            });
        },

        sendWelcomeEmail: async ({ to, firstName }) => {
            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: "Welcome!",
                text: `Hi ${firstName},\n\nWelcome! Your account is ready. You're on the Free plan — upgrade anytime to unlock more features.`,
            });
        },

        sendSubscriptionStartedEmail: async ({ to, plan, isTrial }) => {
            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: "Your subscription has started",
                text: isTrial
                    ? `Your ${plan} subscription is now active. Enjoy your 7-day free trial — you won't be charged until it ends.`
                    : `Your ${plan} subscription is now active.`,
            });
        },

        sendTrialEndingEmail: async ({ to }) => {
            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: "Your trial ends in 3 days",
                text: "Your free trial ends in 3 days. Make sure your payment method is up to date to keep access without interruption.",
            });
        },

        sendPaymentFailedEmail: async ({ to }) => {
            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: "Payment failed — action required",
                text: "We couldn't process your payment. Please update your payment method to avoid losing access to your subscription.",
            });
        },

        sendSubscriptionCancelledEmail: async ({ to }) => {
            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: "Your subscription has been cancelled",
                text: "Your subscription has been cancelled. You'll keep access until the end of your current billing period.",
            });
        },

        sendPriceAlertEmail: async ({
            to,
            symbol,
            direction,
            targetPrice,
            actualPrice,
            note,
        }) => {
            const directionText =
                direction === AlertDirectionEnum.Above ? "above" : "below";

            await transporter.sendMail({
                from: config.SMTP_USER,
                to,
                subject: `Price alert: ${symbol} is ${directionText} ${targetPrice}`,
                text: `${symbol} just crossed ${directionText} your target of ${targetPrice}. Current price: ${actualPrice}.${note ? `\n\nNote: ${note}` : ""}`,
            });
        },
    };
};
