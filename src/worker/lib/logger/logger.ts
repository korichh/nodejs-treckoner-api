import pino from "pino";

const envToLogger = {
    development: {
        transport: {
            target: "pino-pretty",
            options: {
                translateTime: "HH:MM:ss Z",
                ignore: "pid,hostname",
            },
        },
    },
    production: {},
    test: {
        transport: {
            target: "pino-pretty",
            options: {
                translateTime: "HH:MM:ss Z",
                ignore: "pid,hostname",
            },
        },
        level: "fatal",
    },
};

export const logger = pino(
    envToLogger[
        process.env.NODE_ENV as "development" | "production" | "test"
    ] ?? {}
);
