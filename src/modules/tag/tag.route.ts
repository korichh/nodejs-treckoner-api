import { FastifyInstance } from "fastify";
import { TagHandler } from "./tag.handler.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";
import {
    createTagBodySchema,
    createTagResponseSchema,
    deleteTagResponseSchema,
    listTagsQuerySchema,
    listTagsResponseSchema,
    tagIdParamSchema,
    updateTagBodySchema,
    updateTagResponseSchema,
} from "@/lib/validation/tag/tag.schema.js";

enum TagRoutes {
    Root = "/",
    ById = "/:tagId",
}

export const createTagRoutes = (
    fastify: FastifyInstance,
    tagHandler: TagHandler
) => {
    fastify.get(
        TagRoutes.Root,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["tag"],
                summary: "List tags",
                querystring: listTagsQuerySchema,
                response: { 200: listTagsResponseSchema },
            },
        },
        tagHandler.listTags
    );

    fastify.post(
        TagRoutes.Root,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["tag"],
                summary: "Create tag",
                body: createTagBodySchema,
                response: { 201: createTagResponseSchema },
            },
        },
        tagHandler.createTag
    );

    fastify.patch(
        TagRoutes.ById,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["tag"],
                summary: "Update tag",
                params: tagIdParamSchema,
                body: updateTagBodySchema,
                response: { 200: updateTagResponseSchema },
            },
        },
        tagHandler.updateTag
    );

    fastify.delete(
        TagRoutes.ById,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["tag"],
                summary: "Delete tag",
                params: tagIdParamSchema,
                response: { 200: deleteTagResponseSchema },
            },
        },
        tagHandler.deleteTag
    );
};
