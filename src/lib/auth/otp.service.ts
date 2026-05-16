/* eslint-disable no-magic-numbers */
import ms, { StringValue } from "ms";
import { Redis } from "ioredis";
import { randomInt } from "crypto";
import { EnvConfig } from "@/plugins/env.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import {
    OTP_CODE_MAX,
    OTP_CODE_MIN,
    OTP_KEY_PREFIX,
    OTP_LOCK_KEY_PREFIX,
} from "./otp.const.js";

type OtpEntry = {
    code: string;
    attempts: number;
};

export type OtpService = {
    generateAndStoreOtp: (userId: string) => Promise<string>;

    verifyOtp: (
        userId: string,
        code: string
    ) => Promise<{ valid: boolean; locked: boolean }>;

    deleteOtp: (userId: string) => Promise<void>;

    isLocked: (userId: string) => Promise<boolean>;
};

export const createOtpService = (
    config: EnvConfig,
    redis: Redis
): OtpService => {
    const otpKey = (userId: string) => `${OTP_KEY_PREFIX}:${userId}`;
    const lockKey = (userId: string) => `${OTP_LOCK_KEY_PREFIX}:${userId}`;

    const otpTtlSeconds = Math.floor(
        ms(config.OTP_EXPIRES_IN as StringValue) / 1000
    );

    return {
        generateAndStoreOtp: async (userId) => {
            const code = randomInt(OTP_CODE_MIN, OTP_CODE_MAX + 1).toString();

            const entry: OtpEntry = { code, attempts: 0 };

            await redis.set(
                otpKey(userId),
                JSON.stringify(entry),
                "EX",
                otpTtlSeconds
            );

            return code;
        },

        verifyOtp: async (userId, code) => {
            const locked = await redis.exists(lockKey(userId));

            if (locked) {
                return { valid: false, locked: true };
            }

            const raw = await redis.get(otpKey(userId));

            if (!raw) {
                return { valid: false, locked: false };
            }

            const entry: OtpEntry = JSON.parse(raw);

            if (entry.code !== code) {
                const attempts = entry.attempts + 1;

                if (attempts >= config.OTP_MAX_ATTEMPTS) {
                    await redis.del(otpKey(userId));
                    await redis.set(lockKey(userId), "1", "EX", otpTtlSeconds);

                    return { valid: false, locked: true };
                }

                const ttl = await redis.ttl(otpKey(userId));

                await redis.set(
                    otpKey(userId),
                    JSON.stringify({ ...entry, attempts }),
                    "EX",
                    ttl > 0 ? ttl : otpTtlSeconds
                );

                return { valid: false, locked: false };
            }

            await redis.del(otpKey(userId));
            await redis.del(lockKey(userId));

            return { valid: true, locked: false };
        },

        deleteOtp: async (userId) => {
            await redis.del(otpKey(userId));
            await redis.del(lockKey(userId));
        },

        isLocked: async (userId) => {
            const locked = await redis.exists(lockKey(userId));

            return locked === 1;
        },
    };
};

addDIResolverName(createOtpService, "otpService");
