import { handleLicense } from "@/lib/server/licenseApi";
import { deactivate } from "@/lib/server/licenseStore";

/** POST { key, deviceId } (see src/lib/server/licenseApi.ts). */
export const dynamic = "force-dynamic";

export function POST(req: Request) {
  return handleLicense(req, "deactivate", deactivate);
}
