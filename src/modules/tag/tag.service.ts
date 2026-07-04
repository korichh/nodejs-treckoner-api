import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { buildTagsFilter } from "@/lib/domain/tag/tag.filter.js";
import { localization } from "@/lib/localization/localization.js";
import { ConflictError, NotFoundError } from "@/lib/errors/errors.js";
import { TagRepository } from "@/database/repositories/tag/tag.repository.js";
import {
    CreateTagBody,
    CreateTagResponse,
    DeleteTagResponse,
    ListTagsQuery,
    ListTagsResponse,
    UpdateTagBody,
    UpdateTagResponse,
} from "@/lib/validation/tag/tag.schema.js";

export type TagService = {
    listTags: (args: {
        userId: string;
        query: ListTagsQuery;
    }) => Promise<ListTagsResponse>;

    createTag: (args: {
        userId: string;
        body: CreateTagBody;
    }) => Promise<CreateTagResponse>;

    updateTag: (args: {
        userId: string;
        tagId: string;
        body: UpdateTagBody;
    }) => Promise<UpdateTagResponse>;

    deleteTag: (args: {
        userId: string;
        tagId: string;
    }) => Promise<DeleteTagResponse>;
};

export const createTagService = (tagRepository: TagRepository): TagService => ({
    listTags: async ({ userId, query }) => {
        const { cursor, limit, search } = query;
        const where = buildTagsFilter({ search });

        const [{ items, nextCursor }, total] = await Promise.all([
            tagRepository.findByUser(userId, { cursor, limit, where }),
            tagRepository.countByUser(userId, where),
        ]);

        return {
            message: localization.tag.list,
            data: { items, total, nextCursor },
        };
    },

    createTag: async ({ userId, body }) => {
        const existing = await tagRepository.findByUserAndName(
            userId,
            body.name
        );

        if (existing) {
            throw ConflictError(localization.tag.alreadyExists);
        }

        const tag = await tagRepository.createTag(userId, body);

        return { message: localization.tag.create, data: tag };
    },

    updateTag: async ({ userId, tagId, body }) => {
        const existing = await tagRepository.findByIdAndUser(tagId, userId);

        if (!existing) {
            throw NotFoundError(localization.tag.notFound);
        }

        if (body.name) {
            const duplicate = await tagRepository.findByUserAndName(
                userId,
                body.name,
                tagId
            );

            if (duplicate) {
                throw ConflictError(localization.tag.alreadyExists);
            }
        }

        const tag = await tagRepository.updateTag(tagId, body);

        return { message: localization.tag.update, data: tag };
    },

    deleteTag: async ({ userId, tagId }) => {
        const existing = await tagRepository.findByIdAndUser(tagId, userId);

        if (!existing) {
            throw NotFoundError(localization.tag.notFound);
        }

        await tagRepository.deleteTag(tagId);

        return { message: localization.tag.delete };
    },
});

addDIResolverName(createTagService, "tagService");
