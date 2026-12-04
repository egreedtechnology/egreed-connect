export const WEBHOOK_EVENTS = [
  { id: "session.revoked", label: "Session revoked", description: "Sign out everywhere, or a device was signed out or locked remotely." },
  { id: "user.updated", label: "User updated", description: "Profile details changed." },
  { id: "consent.revoked", label: "App access removed", description: "The person removed your app's access." },
  { id: "auth.backup_code_recovered", label: "Account recovered", description: "Passkeys and authenticators were reset with a backup code." },
] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number]["id"];
export const WEBHOOK_EVENT_IDS = WEBHOOK_EVENTS.map((e) => e.id) as [WebhookEvent, ...WebhookEvent[]];
