import fp from "fastify-plugin";
import fastifyCookie, { CookieSerializeOptions } from "@fastify/cookie";
import { FastifyInstance } from "fastify";
import { EnvConfig } from "@/plugins/env.js";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";

const configureCookie = async (fastify: FastifyInstance) => {
    const parseOptions = {
        development: {
            path: "/",
            httpOnly: true,
            secure: false,
            sameSite: "lax",
        },
        test: {
            path: "/",
            httpOnly: true,
            secure: false,
            sameSite: "lax",
        },
        production: {
            path: "/",
            httpOnly: true,
            secure: true,
            sameSite: "none",
        },
    } satisfies Record<EnvConfig["NODE_ENV"], CookieSerializeOptions>;

    await fastify.register(fastifyCookie, {
        secret: fastify.config.APPLICATION_SECRET,
        hook: "preHandler",
        parseOptions: parseOptions[fastify.config.NODE_ENV],
    });
};

export default fp(configureCookie, {
    name: FastifyPlugin.Cookie,
    dependencies: [FastifyPlugin.Env],
});
