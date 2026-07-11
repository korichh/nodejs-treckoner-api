import { FastifyReply } from "fastify";

const SSE_HEARTBEAT_INTERVAL_MS = 20_000;

// Comment lines (":...") are valid SSE and ignored by any spec-compliant
// parser - purely to keep the connection alive. Without this, a quiet
// symbol (no price movement, nothing else to push) can sit idle long enough
// for a reverse proxy/load balancer to time it out, and a client that
// disconnects ungracefully (sleep, network loss) never triggers a write
// error that would let the server notice and clean up.
export const initSse = (reply: FastifyReply): (() => void) => {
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

    const heartbeat = setInterval(() => {
        reply.raw.write(": ping\n\n");
    }, SSE_HEARTBEAT_INTERVAL_MS);

    return () => clearInterval(heartbeat);
};

export const writeSse = (
    reply: FastifyReply,
    event: string,
    data: unknown
): void => {
    reply.raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};
