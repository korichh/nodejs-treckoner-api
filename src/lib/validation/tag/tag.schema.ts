/* eslint-disable no-magic-numbers */
import z from "zod";
import { localization } from "@/lib/localization/localization.js";

export const tagIdParamSchema = z.object({
    tagId: z.uuid(),
});

export type TagIdParam = z.infer<typeof tagIdParamSchema>;

export const listTagsQuerySchema = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().optional(),
});

export type ListTagsQuery = z.infer<typeof listTagsQuerySchema>;

export const createTagBodySchema = z.object({
    name: z.string().trim().min(1).max(50),
    color: z
        .string()
        .trim()
        .regex(/^#[0-9a-fA-F]{6}$/),
});

export type CreateTagBody = z.infer<typeof createTagBodySchema>;

export const updateTagBodySchema = z
    .object({
        name: z.string().trim().min(1).max(50).optional(),
        color: z
            .string()
            .trim()
            .regex(/^#[0-9a-fA-F]{6}$/)
            .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: localization.validation.atLeastOneProvided,
    });

export type UpdateTagBody = z.infer<typeof updateTagBodySchema>;

export const tagItemSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    color: z.string(),
});

export type TagItem = z.infer<typeof tagItemSchema>;

export const listTagsResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        items: z.array(tagItemSchema),
        total: z.number().int(),
        nextCursor: z.string().nullable(),
    }),
});

export type ListTagsResponse = z.infer<typeof listTagsResponseSchema>;

export const createTagResponseSchema = z.object({
    message: z.string(),
    data: tagItemSchema,
});

export type CreateTagResponse = z.infer<typeof createTagResponseSchema>;

export const updateTagResponseSchema = z.object({
    message: z.string(),
    data: tagItemSchema,
});

export type UpdateTagResponse = z.infer<typeof updateTagResponseSchema>;

export const deleteTagResponseSchema = z.object({
    message: z.string(),
});

export type DeleteTagResponse = z.infer<typeof deleteTagResponseSchema>;
