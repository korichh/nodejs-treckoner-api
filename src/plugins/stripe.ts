import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { createStripeClient } from "@/lib/stripe/stripe.js";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";

const configureStripe = async (fastify: FastifyInstance) => {
    const stripe = createStripeClient(fastify.config.STRIPE_SECRET_KEY);
    fastify.decorate("stripe", stripe);
};

export default fp(configureStripe, {
    name: FastifyPlugin.Stripe,
    dependencies: [FastifyPlugin.Env],
});
