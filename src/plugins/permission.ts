import fp from "fastify-plugin";
import { planOrder } from "@/lib/plan/plan.js";
import { ForbiddenError } from "@/lib/errors/errors.js";
import { FastifyInstance, FastifyRequest } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { localization } from "@/lib/localization/localization.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";

const configurePermission = async (fastify: FastifyInstance) => {
    fastify.decorate("checkAccess", async (request: FastifyRequest) => {
        if (!request.userInfo.isVerified) {
            throw ForbiddenError(localization.permission.userNotVerified);
        }
    });

    fastify.decorate(
        "checkPermission",
        (
            options: {
                role?: PlatformRoleEnum;
                plan?: PaymentPlanEnum;
            } = {}
        ) =>
            async (request: FastifyRequest) => {
                const { role, plan } = options;
                const { platformRole, paymentPlan } = request.userInfo;

                if (role && platformRole !== role) {
                    throw ForbiddenError(localization.permission.dontHaveRole);
                }

                if (plan && planOrder[paymentPlan] < planOrder[plan]) {
                    throw ForbiddenError(localization.permission.dontHavePlan);
                }
            }
    );
};

export default fp(configurePermission, {
    name: FastifyPlugin.Permission,
    dependencies: [FastifyPlugin.Jwt],
});
