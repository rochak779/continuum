// TanStack Start server function that runs the alert resolution workflow
// (ERD §22) for one of the three resolution types.
//
// Auth is enforced by requireSupabaseAuth. The actor is always the signed-in
// user, never client input, and the store runs on their own client so row-level
// security decides which alerts they can resolve.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import type { ResolutionType } from "./types";

export interface ResolveAlertFnInput {
  alertId: string;
  resolutionType: ResolutionType;
  reason: string;
  ownerId?: string | undefined;
  expiresAt?: string | undefined;
}

const RESOLUTION_TYPES: readonly ResolutionType[] = [
  "verified_accepted",
  "false_positive",
  "risk_accepted",
];

function validateInput(input: ResolveAlertFnInput): ResolveAlertFnInput {
  if (!input || typeof input.alertId !== "string" || !input.alertId) {
    throw new Error("alertId is required");
  }
  if (!RESOLUTION_TYPES.includes(input.resolutionType)) {
    throw new Error(`resolutionType must be one of ${RESOLUTION_TYPES.join(", ")}`);
  }
  if (typeof input.reason !== "string" || input.reason.trim().length === 0) {
    throw new Error("reason is required");
  }
  return {
    alertId: input.alertId,
    resolutionType: input.resolutionType,
    reason: input.reason,
    ownerId: input.ownerId,
    expiresAt: input.expiresAt,
  };
}

export const resolveAlertFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(validateInput)
  .handler(async ({ data, context }) => {
    const { resolveAlert } = await import("./resolve-alert");
    const { createSupabaseAlertResolutionStore } = await import("./resolve-alert.server");

    const store = createSupabaseAlertResolutionStore(context.supabase);
    return resolveAlert(store, {
      alertId: data.alertId,
      resolutionType: data.resolutionType,
      reason: data.reason,
      actor: { id: context.userId, type: "user" },
      ownerId: data.ownerId,
      expiresAt: data.expiresAt,
    });
  });
