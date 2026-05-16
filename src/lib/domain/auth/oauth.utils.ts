import crypto from "crypto";
import { ZodType } from "zod";
import { FastifyRequest } from "fastify";
import { UnauthorizedError } from "@/lib/errors/errors.js";
import { localization } from "@/lib/localization/localization.js";

const NONCE_BYTE_LENGTH = 32;

export const generateOAuthState = (request: FastifyRequest): string => {
    const nonce = crypto.randomBytes(NONCE_BYTE_LENGTH).toString("hex");
    const statePayload = { nonce, query: request.query };

    return Buffer.from(JSON.stringify(statePayload)).toString("base64");
};

export const parseOAuthStateQuery = <T>(
    state: string,
    cookies: Record<string, string | undefined>,
    schema: ZodType<T>
): T => {
    if (!cookies["oauth_state"] || cookies["oauth_state"] !== state) {
        throw UnauthorizedError(localization.auth.invalidOAuthState);
    }

    const { query } = JSON.parse(Buffer.from(state, "base64").toString());

    return schema.parse(query);
};
