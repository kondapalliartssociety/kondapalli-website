import "server-only";

import { revalidateTag } from "next/cache";

export function invalidateStorefrontCatalog(): void {
  revalidateTag("storefront-catalog", { expire: 0 });
}
