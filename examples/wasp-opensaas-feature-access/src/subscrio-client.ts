import { Subscrio } from "subscrio";
import { createFeatureAccess } from "./entitlements.js";

const connectionString = process.env.SUBSCRIO_DATABASE_URL;
if (!connectionString) throw new Error("Set SUBSCRIO_DATABASE_URL to an existing Subscrio database.");

const subscrio = new Subscrio({ database: { connectionString } });
// Instantiate once in server-only Wasp code; never import this module into React.
export const featureAccess = createFeatureAccess(subscrio.featureChecker, "open-saas-demo");

