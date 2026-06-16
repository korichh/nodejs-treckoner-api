export const getCursorParams = ({
    cursor,
    limit,
}: {
    cursor?: string;
    limit: number;
}) => ({
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    take: limit + 1,
});

export const getNextCursor = <T extends { id: string }>(
    items: T[],
    limit: number
): string | null => {
    if (items.length <= limit) {
        return null;
    }

    return items[limit - 1].id;
};
