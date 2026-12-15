"use client";

import { useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    Paddle?: {
      Environment: { set(value: "sandbox" | "production"): void };
      Initialize(options: { token: string }): void;
      Checkout: { open(options: { transactionId: string }): void };
    };
  }
}

let paddleInitialized = false;

function initializePaddle() {
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
  if (!paddleInitialized && token && window.Paddle) {
    if (process.env.NEXT_PUBLIC_PADDLE_ENV !== "production") window.Paddle.Environment.set("sandbox");
    window.Paddle.Initialize({ token });
    paddleInitialized = true;
  }
}

export function CheckoutButton() {
  useEffect(initializePaddle, []);

  async function startCheckout() {
    const response = await fetch("/api/paddle/checkout", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan: "team" }),
    });
    const result = await response.json() as { transactionId?: string; error?: string };
    if (!response.ok || !result.transactionId) throw new Error(result.error ?? "Checkout could not start");
    window.Paddle?.Checkout.open({ transactionId: result.transactionId });
  }
  return <>
    <Script src="https://cdn.paddle.com/paddle/v2/paddle.js" strategy="afterInteractive" onLoad={initializePaddle} />
    <button onClick={() => void startCheckout()}>Buy Team (sandbox)</button>
  </>;
}
