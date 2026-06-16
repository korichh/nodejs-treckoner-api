export type OffsetPaginationArgs = {
    page: number;
    limit: number;
};

export const getOffsetParams = ({ page, limit }: OffsetPaginationArgs) => ({
    skip: (page - 1) * limit,
    take: limit,
});
