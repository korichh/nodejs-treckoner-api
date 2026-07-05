import { FastifyReply } from "fastify";

export const initSse = (reply: FastifyReply): void => {
    reply.hijack();

    // hijack() skips Fastify's onSend hooks, so @fastify/cors never runs for
    // this response — its CORS headers have to be set manually here instead.
    const origin = reply.request.headers.origin;

    reply.raw.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        ...(origin && {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
            Vary: "Origin",
        }),
    });
};

export const writeSse = (
    reply: FastifyReply,
    event: string,
    data: unknown
): void => {
    reply.raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};
