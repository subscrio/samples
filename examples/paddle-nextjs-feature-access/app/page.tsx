import type { Metadata } from "next";
import Script from "next/script";
import { CheckoutButton } from "./checkout-button";

export const metadata: Metadata = { title: "Paddle + Subscrio feature access" };

export default function Home() {
  return <main>
    <h1>Paid features are checked by your server</h1>
    <p>Start a sandbox checkout, then call the protected export route while signed in.</p>
    <CheckoutButton />
    <form action="/api/exports" method="post"><button>Try protected export</button></form>
    <Script src="https://cdn.paddle.com/paddle/v2/paddle.js" strategy="beforeInteractive" />
  </main>;
}
