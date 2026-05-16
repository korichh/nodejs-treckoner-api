import z from "zod";
import fp from "fastify-plugin";
import OAuth2, { fastifyOauth2 } from "@fastify/oauth2";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { generateOAuthState } from "@/lib/domain/auth/oauth.utils.js";
import { googleRedirectQuerySchema } from "@/lib/validation/auth/auth.schema.js";
import {
    getGoogleOAuthRedirectUri,
    GOOGLE_OAUTH_START_PATH,
} from "@/lib/domain/auth/googleOAuth.js";

const configureGoogleOAuth = async (fastify: FastifyInstance) => {
    await fastify.register(OAuth2, {
        name: "googleOAuth2",
        credentials: {
            client: {
                id: fastify.config.GOOGLE_CLIENT_ID,
                secret: fastify.config.GOOGLE_CLIENT_SECRET,
            },
            auth: fastifyOauth2.GOOGLE_CONFIGURATION,
        },
        scope: ["email", "profile", "openid"],
        callbackUri: getGoogleOAuthRedirectUri(fastify.config.FRONTEND_URL),
        startRedirectPath: GOOGLE_OAUTH_START_PATH,
        schema: {
            tags: ["auth"],
            summary: "Google OAuth Redirect",
            querystring: googleRedirectQuerySchema,
            response: {
                "302": z.object({}),
            },
        },
        redirectStateCookieName: "oauth_state",
        generateStateFunction: generateOAuthState,
        checkStateFunction: () => true,
    });
};

export default fp(configureGoogleOAuth, {
    dependencies: [
        FastifyPlugin.Env,
        FastifyPlugin.Swagger,
        FastifyPlugin.Cookie,
    ],
});
