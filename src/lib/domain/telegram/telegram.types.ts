export type TelegramUpdate = {
    message?: {
        text?: string;
        chat?: { id: number };
    };
};
