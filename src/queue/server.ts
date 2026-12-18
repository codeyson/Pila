import "server-only";
import { getDb } from "@/db/postgres";
import { createQueue, type Queue } from "./queue";

let queue: Queue | undefined;

/** The Queue wired to the real database and clock. Server-side only. */
export function getQueue(): Queue {
  queue ??= createQueue({ db: getDb(), clock: { now: () => new Date() } });
  return queue;
}
