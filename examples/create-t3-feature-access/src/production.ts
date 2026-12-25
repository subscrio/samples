import type { Subscrio } from "subscrio";
import { featureAccess } from "./access.js";

export function subscrioAccess(subscrio: Subscrio, product: string) {
  return featureAccess(subscrio.featureChecker, product);
}

