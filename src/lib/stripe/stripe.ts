import Stripe from "stripe";

export const createStripeClient = (secretKey: string): Stripe => {
    return new Stripe(secretKey, {
        apiVersion: "2026-04-22.dahlia",
    });
};
