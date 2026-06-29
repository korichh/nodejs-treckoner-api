import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { MainClient, USDMClient } from "binance";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";

export type Binance = { spot: MainClient; futures: USDMClient };

const configureBinance = async (fastify: FastifyInstance) => {
    fastify.decorate("binance", {
        spot: new MainClient({}),
        futures: new USDMClient({}),
    });
};

export default fp(configureBinance, {
    name: FastifyPlugin.Binance,
    dependencies: [],
});
