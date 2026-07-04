import { TagService } from "./tag.service.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import {
    CreateTagBody,
    ListTagsQuery,
    TagIdParam,
    UpdateTagBody,
} from "@/lib/validation/tag/tag.schema.js";

export type TagHandler = {
    listTags: (
        request: FastifyRequest<{ Querystring: ListTagsQuery }>,
        reply: FastifyReply
    ) => Promise<void>;

    createTag: (
        request: FastifyRequest<{ Body: CreateTagBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    updateTag: (
        request: FastifyRequest<{ Params: TagIdParam; Body: UpdateTagBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    deleteTag: (
        request: FastifyRequest<{ Params: TagIdParam }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createTagHandler = (tagService: TagService): TagHandler => ({
    listTags: async (request, reply) => {
        const data = await tagService.listTags({
            userId: request.userInfo.id,
            query: request.query,
        });

        reply.send(data);
    },

    createTag: async (request, reply) => {
        const data = await tagService.createTag({
            userId: request.userInfo.id,
            body: request.body,
        });

        reply.status(201).send(data);
    },

    updateTag: async (request, reply) => {
        const data = await tagService.updateTag({
            userId: request.userInfo.id,
            tagId: request.params.tagId,
            body: request.body,
        });

        reply.send(data);
    },

    deleteTag: async (request, reply) => {
        const data = await tagService.deleteTag({
            userId: request.userInfo.id,
            tagId: request.params.tagId,
        });

        reply.send(data);
    },
});

addDIResolverName(createTagHandler, "tagHandler");
