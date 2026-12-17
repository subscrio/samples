import { Subscrio, loadConfig } from "subscrio";

let client: Subscrio | undefined;

/** Keep this module in server-only code; the connection string is privileged. */
export function getSubscrio(): Subscrio {
  client ??= new Subscrio(loadConfig());
  return client;
}
