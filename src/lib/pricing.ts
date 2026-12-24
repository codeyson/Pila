import { SMS_ON } from "./sms";

/** The Pila plan (CONTEXT.md: Business model). */
export { TRIAL_DAYS } from "@/queue/access";
export const PRICE_PESOS = 399;
export const SMS_PER_MONTH = 300;
export const PRICE_LINE = `₱${PRICE_PESOS} a month${SMS_ON ? ` with ${SMS_PER_MONTH} SMS` : ""}`;
