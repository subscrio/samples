# Create T3 App feature access example

This standalone TypeScript example uses tRPC 11 procedures in the same server-side pattern as Create T3 App. It demonstrates a boolean export feature and a numeric saved-report allowance. The offline fixture supplies resolved values, including a customer override. It does not connect to a live Subscrio database or identity provider.

Run with Node.js 22 or later.

```sh
npm ci
npm test
npm run demo
```

## Integrate into a T3 application

Copy the access wrapper and procedure middleware into the server API layer. Merge the router into the generated root router. In the generated context, derive the customer key from the verified session and authorized organization membership. Supply a real report repository and construct the Subscrio SDK with the existing database configuration. Pass its instance to `subscrioAccess` in production wiring. Keep database credentials on the server.

The sample uses an in-memory report repository and a count followed by a write for clarity. In production, make the count and insertion atomic in the application database to prevent concurrent requests exceeding the limit. Configure the product and feature keys in Subscrio before connecting the adapter. The application owns billing and export execution.

