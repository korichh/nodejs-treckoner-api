import { Prisma } from "@prisma/client";

export const D = (value: Prisma.Decimal.Value): Prisma.Decimal =>
    new Prisma.Decimal(value);
