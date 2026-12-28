import { createContext, data, Form } from "react-router";
import type { Route } from "./+types/home";
import { customerFromRequest } from "../customer.server";
import { featureValues } from "../features.server";

const customerContext = createContext<string | null>(null);
export const middleware: Route.MiddlewareFunction[] = [
  async ({ request, context }, next) => {
    context.set(customerContext, customerFromRequest(request));
    return next();
  }
];
export async function loader({ context }: Route.LoaderArgs) {
  const customer = context.get(customerContext);
  if (!customer) return data({ signedIn: false, enabled: false, limit: 0 }, { status: 401 });
  const { enabled, limit } = await featureValues(customer);
  return { signedIn: true, enabled, limit };
}
export async function action({ request, context }: Route.ActionArgs) {
  const customer = context.get(customerContext);
  if (!customer) return data({ message: "Sign in required" }, { status: 401 });
  const raw = (await request.formData()).get("count");
  const count = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : 0;
  if (!Number.isSafeInteger(count) || count < 1) return data({ message: "Invalid count" }, { status: 400 });
  const { enabled, limit } = await featureValues(customer);
  if (!enabled) return data({ message: "Export not included" }, { status: 403 });
  if (count > limit) return data({ message: "Batch limit exceeded" }, { status: 409 });
  return data({ message: "Export permitted" });
}
export default function Home({ loaderData, actionData }: Route.ComponentProps) {
  return <main><h1>Report export</h1>
    {!loaderData.signedIn ? <p>Sign in to continue.</p> :
      <><p>Batch limit: {loaderData.limit}</p>{loaderData.enabled &&
        <Form method="post"><label>Reports <input name="count" type="number" min="1" required /></label>
          <button type="submit">Export</button></Form>}</>}
    {actionData && <p role="status">{actionData.message}</p>}
  </main>;
}
