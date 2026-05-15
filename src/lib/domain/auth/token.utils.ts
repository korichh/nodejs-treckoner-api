import ms, { StringValue } from "ms";
import { dayjs } from "@/lib/date/date.js";

export const parseExpiresIn = (expiresIn: string): Date => {
    const milliseconds = ms(expiresIn as StringValue);

    if (typeof milliseconds !== "number") {
        throw new Error(`Invalid expiresIn format: ${expiresIn}`);
    }

    return dayjs.utc().add(milliseconds, "millisecond").toDate();
};
