import { Subscrio, loadConfig } from "subscrio";

let client: Subscrio | undefined;
export function getSubscrio(): Subscrio {
  if (!client) client = new Subscrio(loadConfig());
  return client;
}
