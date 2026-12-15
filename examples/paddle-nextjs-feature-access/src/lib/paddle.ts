import { Environment, Paddle } from "@paddle/paddle-node-sdk";

let client: Paddle | undefined;
export function getPaddle(): Paddle {
  if (client) return client;
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey) throw new Error("PADDLE_API_KEY is required at request time");
  client = new Paddle(apiKey, {
    environment: process.env.PADDLE_ENV === "production" ? Environment.production : Environment.sandbox,
  });
  return client;
}
