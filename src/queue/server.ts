import "server-only";
import { getDb } from "@/db/postgres";
import { createLogNotifier } from "@/notify/notifier";
import { createQueue, type Queue } from "./queue";

let queue: Queue | undefined;

/** The Queue wired to the real database and clock. Server-side only. */
export function getQueue(): Queue {
  // SMS only logs until a provider is chosen (issue #4); swap the Notifier here.
  queue ??= createQueue({ db: getDb(), clock: { now: () => new Date() }, notifier: createLogNotifier() });
  return queue;
}
