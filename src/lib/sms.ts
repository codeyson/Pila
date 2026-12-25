import "server-only";

/**
 * Whether PilaPilot really sends SMS: true once SEMAPHORE_API_KEY is set (Vercel
 * → Settings → Environment Variables, then redeploy). Until then no page asks
 * Customers for a phone number or puts SMS in the price, and the Owner's SMS
 * panel says texts aren't sending yet.
 */
export const SMS_ON: boolean = Boolean(process.env.SEMAPHORE_API_KEY?.trim());
