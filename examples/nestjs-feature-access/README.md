# NestJS feature access with Subscrio

This standalone NestJS 12 companion demonstrates a route decorator, a dependency-injected feature guard and a numeric report limit. Its HTTP test uses a fake feature checker and test bearer tokens. It does not connect to a live database or validate real tokens.

Run with Node.js 22 or later.

```sh
npm ci
npm test
```

## Add it to a NestJS app

Copy the access adapter and guard into your server module. Register the module with an initialized Subscrio SDK's feature checker and an authentication function that verifies credentials and resolves authorized customer membership. Never use a customer key supplied by the client as proof of access.

Configure the product and feature values in Subscrio first. The sample's in-memory report count and write are for demonstration. Use an atomic database operation in production to enforce limits under concurrent requests. The export handler returns a description instead of generating a file. Check report ownership separately.

