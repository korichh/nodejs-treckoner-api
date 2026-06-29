/* eslint-disable no-magic-numbers */
import z from "zod";
import { localization } from "../localization/localization.js";

export const emailSchema = z.email().trim().toLowerCase();

export const passwordSchema = z
    .string()
    .trim()
    .min(8, localization.validation.passwordMinLength)
    .max(20, localization.validation.passwordMaxLength)
    .regex(/[A-Z]/, localization.validation.passwordUppercase)
    .regex(/[0-9]/, localization.validation.passwordNumber)
    .regex(/[^A-Za-z0-9]/, localization.validation.passwordSymbol);

export const queryBooleanSchema = z
    .enum(["true", "false"])
    .transform((v) => v === "true");

export const queryArraySchema = <T extends z.ZodType<string, string>>(
    v: T = z.string() as unknown as T
) => {
    const values = v instanceof z.ZodEnum ? Object.values(v.enum) : [];

    let schema = z
        .string()
        .transform((val) => val.split(",").map((s) => s.trim()))
        .pipe(z.array(v));

    if (values.length) {
        schema = schema.describe(
            `(array) Available values: ${values.join(", ")}`
        );
    }

    return schema;
};

export enum SortEnum {
    Newest = "Newest",
    Oldest = "Oldest",
}

export const sortSchema = z.enum(SortEnum).default(SortEnum.Newest);

export enum PeriodEnum {
    All = "All",
    Month = "Month",
    Week = "Week",
    Today = "Today",
}

export const periodSchema = z.enum(PeriodEnum);
