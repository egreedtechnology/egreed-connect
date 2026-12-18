import { z } from "zod";

export type TelcoProvider = "mtn" | "airtel";
export const telcoCheckoutSchema = z.object({
  planId: z.string().uuid(),
  phone: z.string().trim().min(9).max(20),
  connection: z.enum(["simulator", "provider"]),
  scenario: z.enum(["success", "failed", "pending"]).default("success"),
}).superRefine((data, ctx) => {
  if (!normalizeRwandaPhone(data.phone)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["phone"], message: "Enter a valid Rwanda MTN or Airtel number." });
});

export function normalizeRwandaPhone(value: string): string | null {
  const digits = value.replace(/[\s()+-]/g, "");
  const local = digits.startsWith("250") ? digits.slice(3) : digits.startsWith("0") ? digits.slice(1) : digits;
  return /^(72|73|78|79)\d{7}$/.test(local) ? `250${local}` : null;
}
export function detectTelco(value: string): TelcoProvider | null {
  const phone = normalizeRwandaPhone(value);
  return phone ? (/^2507[89]/.test(phone) ? "mtn" : "airtel") : null;
}
export function simulatedStatus(scenario: "success" | "failed" | "pending") {
  return scenario === "success" ? "completed" : scenario === "failed" ? "failed" : "pending";
}
export function canActivateTelcoPayment(environment: string, status: string): boolean {
  return environment === "live" && status === "completed";
}
