export const SEED_TAGS = ["DCA", "Long-term", "Swing"] as const;

export type SeedTagName = (typeof SEED_TAGS)[number];
