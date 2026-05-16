import fp from "fastify-plugin";
import fastifyJWT from "@fastify/jwt";
import { dayjs } from "@/lib/date/date.js";
import { UnauthorizedError } from "@/lib/errors/errors.js";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { localization } from "@/lib/localization/localization.js";
import { buildUserInfo } from "@/lib/domain/auth/user-info.utils.js";
import {
    FastifyInstance,
    FastifyRequest,
    RouteGenericInterface,
} from "fastify";
import {
    AuthJwtFields,
    JwtPayload,
    JwtType,
} from "@/lib/domain/auth/token.types.js";

const configureJwt = async (fastify: FastifyInstance) => {
    fastify.register(fastifyJWT, {
        secret: fastify.config.APPLICATION_SECRET,
    });

    fastify.decorate(
        "authenticate",
        async <T extends RouteGenericInterface>(request: FastifyRequest<T>) => {
            const refreshToken = request.cookies?.["refresh_token"];

            if (!refreshToken) {
                throw UnauthorizedError(localization.auth.missingAuthToken);
            }

            const token = await fastify.prisma.token.findUnique({
                where: {
                    token: refreshToken,
                    expiresAt: { gte: dayjs.utc().toDate() },
                },
                select: { id: true },
            });

            if (!token) {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            let refreshPayload: JwtPayload<AuthJwtFields>;

            try {
                refreshPayload =
                    fastify.jwt.verify<JwtPayload<AuthJwtFields>>(refreshToken);
            } catch {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            if (refreshPayload.type !== JwtType.Refresh) {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            const authHeader = request.headers.authorization;

            if (!authHeader) {
                throw UnauthorizedError(localization.auth.missingAuthHeader);
            }

            const accessToken = authHeader.split(" ")[1];

            if (!accessToken) {
                throw UnauthorizedError(localization.auth.missingAuthToken);
            }

            let accessPayload: JwtPayload<AuthJwtFields>;

            try {
                accessPayload =
                    fastify.jwt.verify<JwtPayload<AuthJwtFields>>(accessToken);
            } catch {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            if (accessPayload.type !== JwtType.Access) {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            const user = await fastify.prisma.user.findUnique({
                where: { id: accessPayload.userInfo.id },
                select: {
                    id: true,
                    isVerified: true,
                    platformRole: true,
                    paymentPlan: true,
                },
            });

            if (!user) {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            request.userInfo = buildUserInfo(user);
        }
    );
};

export default fp(configureJwt, {
    name: FastifyPlugin.Jwt,
    dependencies: [FastifyPlugin.Env, FastifyPlugin.Prisma],
});
