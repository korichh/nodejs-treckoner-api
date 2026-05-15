import { PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UserSelect, userSelectFields } from "./user.repository.const.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";

export type UserRepository = BaseRepository<"user"> & {
    findUserById: (id: string) => Promise<UserSelect | null>;

    findUserByEmail: (email: string) => Promise<UserSelect | null>;

    resetPassword: (userId: string, passwordHash: string) => Promise<void>;
};

export const createUserRepository = (prisma: PrismaClient): UserRepository => {
    const repository = generateRepository(prisma, "User");

    return {
        ...repository,

        findUserById: (id) => {
            return prisma.user.findUnique({
                where: { id },
                select: userSelectFields,
            });
        },

        findUserByEmail: (email) => {
            return prisma.user.findUnique({
                where: { email },
                select: userSelectFields,
            });
        },

        resetPassword: async (userId, passwordHash) => {
            await prisma.$transaction([
                prisma.user.update({
                    where: { id: userId },
                    data: { passwordHash },
                    select: { id: true },
                }),

                prisma.token.deleteMany({
                    where: { userId },
                }),
            ]);
        },
    };
};

addDIResolverName(createUserRepository, "userRepository");
