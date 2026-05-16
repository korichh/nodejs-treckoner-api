import nodemailer from "nodemailer";
import { EnvConfig } from "@/plugins/env.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";

export type EmailService = {
    sendResetPasswordEmail: (args: {
        to: string;
        resetPasswordUrl: string;
    }) => Promise<void>;

    sendOtpEmail: (args: { to: string; otpCode: string }) => Promise<void>;
};

export const createEmailService = (config: EnvConfig): EmailService => {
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
    };
};

addDIResolverName(createEmailService, "emailService");
