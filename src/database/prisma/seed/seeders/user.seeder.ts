import { PrismaClient, User } from "@prisma/client";

// Dev-only seed data for the one account already used for manual testing
// throughout this project - not a generic multi-user fixture.
const SEED_USER_EMAIL = "akopyankor@gmail.com";

export const seedUser = (prisma: PrismaClient): Promise<User> =>
    prisma.user.findUniqueOrThrow({
        where: { email: SEED_USER_EMAIL },
    });
