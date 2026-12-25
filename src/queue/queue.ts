import { BRAND } from "@/lib/brand";
import { randomBytes } from "node:crypto";
import type { Db } from "@/db/db";
import type { Notifier, PushMessage, PushOutcome, PushTarget } from "@/notify/notifier";
import { dayIn } from "./day";
import { normalizePhMobile } from "./phone";
import { accessOn, type Access } from "./access";
import { isValidSlug, slugInUse } from "./slug";
import { estimateWait, MIN_PACE_SAMPLES, PACE_SAMPLES } from "./estimate";

/**
 * The Queue module holds every Queue rule (see CONTEXT.md). Pages and scripts
 * call it; they never touch the ticket tables themselves.
 */

export type TicketStatus = "waiting" | "called" | "served" | "skipped" | "expired" | "left";

export interface Clock {
  now(): Date;
}

export type JoinResult =
  | { kind: "joined"; number: number; token: string; day: string }
  | { kind: "closed" }
  /** The Trial ended or payment is overdue, so the Queue can't run today (CONTEXT.md: Trial). */
  | { kind: "locked" }
  | { kind: "invalid_phone" }
  | { kind: "business_not_found" };

export interface TicketView {
  number: number;
  status: TicketStatus;
  businessName: string;
  businessSlug: string;
  /** The Queue day this Ticket belongs to, YYYY-MM-DD in the Business's time zone. */
  day: string;
  /** The Number currently called, or null if nobody is being served. */
  nowServing: number | null;
  /** Waiting Tickets that will be called before this one. 0 unless this Ticket is waiting. */
  peopleAhead: number;
  /** When a skipped Ticket's grace period ends (ISO time), otherwise null. */
  graceEndsAt: string | null;
  /** The Numbers right in front of this one, in calling order. At most NEARBY of them. */
  nearbyAhead: number[];
  /** How many of the people ahead are in the priority lane. */
  priorityAhead: number;
  /** True when Staff put this Ticket in the priority lane. */
  priority: boolean;
  /** Wait estimate in minutes, or null when unknown or not waiting. */
  waitMinutes: number | null;
  /** When the Customer was last called or called again (ISO time), or null. */
  rungAt: string | null;
  /** Minutes between joining and being called, once called. */
  waitedMinutes: number | null;
  /** The Customer's rating, 1 to 3, once given. */
  rating: Rating | null;
}

/** How the visit went: 1 not great, 2 okay, 3 great. */
export type Rating = 1 | 2 | 3;

/** How many Numbers a Ticket page or TV lists around the front of the line. */
const NEARBY = 5;

export type CallNextResult =
  | { kind: "called"; number: number }
  | { kind: "empty" }
  | { kind: "business_not_found" };

export type SkipResult = { kind: "skipped"; number: number } | { kind: "nothing_called" } | { kind: "business_not_found" };
export type ServeResult = { kind: "served"; number: number } | { kind: "nothing_called" } | { kind: "business_not_found" };
export type ReturnResult =
  | { kind: "returned" }
  | { kind: "too_late" }
  | { kind: "not_skipped" }
  | { kind: "not_found" };
export type UndoResult =
  | { kind: "undone"; nowServing: number | null }
  | { kind: "nothing_to_undo" }
  | { kind: "business_not_found" };

/** How long a skipped Customer has to come back (CONTEXT.md: grace period). */
export const GRACE_PERIOD_MS = 5 * 60 * 1000;

export interface QueueStatus {
  businessName: string;
  /** The Number currently called, or null if nobody is being served. */
  nowServing: number | null;
  waitingCount: number;
  /** Whether today's Queue accepts new joins. */
  isOpen: boolean;
  /** True when the Trial ended or payment is overdue: the Queue can't open today. */
  locked: boolean;
  /** The next Numbers to be called, in order. At most NEARBY of them. */
  upNext: number[];
  /** Which Numbers in upNext are in the priority lane. */
  upNextPriority: number[];
  /** When the current Number was last called or called again (ISO time), or null. */
  rungAt: string | null;
  /** Wait estimate in minutes for someone who joins now, or null when unknown. */
  waitMinutes: number | null;
}

/** One waiting Ticket as Staff see it. */
export interface LineEntry {
  number: number;
  priority: boolean;
  walkIn: boolean;
  /** Back from a Skip, so called before everyone else. */
  returned: boolean;
  /** The Owner's own Number, taken to try the line. */
  test: boolean;
  /** When they joined (ISO time). */
  joinedAt: string;
}

/** What the Staff screen shows: the Queue status and the whole line. */
export interface StaffView extends QueueStatus {
  line: LineEntry[];
  /** Skipped Customers still in their grace period, and when it ends (ISO time). */
  missed: { number: number; graceEndsAt: string }[];
  servedToday: number;
}

export type RecallResult = { kind: "recalled"; number: number } | { kind: "nothing_called" } | { kind: "business_not_found" };

/** The Owner's last 7 Queue days, today included (CONTEXT.md: Insights). */
export interface Insights {
  /** Oldest first, always 7 entries. */
  days: { day: string; served: number }[];
  /** Tickets taken by hour of the day (0 to 23, shop time), over the 7 days. */
  hours: number[];
  served: number;
  /** Tickets that ended skipped for good or left. */
  lost: number;
  /** Average minutes from joining to being called, or null with nobody called. */
  averageWaitMinutes: number | null;
  /** All the minutes served Customers waited on Pila instead of standing in line. */
  minutesFreed: number;
  ratings: { great: number; okay: number; bad: number };
}

export interface OwnerStats {
  servedToday: number;
  smsThisMonth: number;
  smsMonthlyCap: number;
  alertThreshold: number;
  /** Whether the Pila team has turned SMS on for this Business. */
  approved: boolean;
  /** Trial and payment status today. */
  access: Access;
  /** Whether a Staff PIN exists, so workers can sign in. */
  staffPinSet: boolean;
  /** The Get started checklist, or null once a Customer from the Join QR was called (or for Businesses made by hand). */
  checklist: GetStartedChecklist | null;
}

export interface GetStartedChecklist {
  /** The Owner took a Number themselves and called it. */
  triedLine: boolean;
  /** The Owner's own Number is in line now, so what's left is to call it. */
  testWaiting: boolean;
  /** The Owner printed, saved or sent the Join QR poster, or put the QR on a TV. */
  posterReady: boolean;
}

export interface Business {
  name: string;
  slug: string;
  timezone: string;
}

export interface NewBusiness {
  slug: string;
  name: string;
  alertThreshold?: number;
  timezone?: string;
}

export interface Queue {
  /** A Business made by hand by the Pila team: Approved, with no Trial. New Businesses normally come from Signup. */
  createBusiness(business: NewBusiness): Promise<{ id: string; slug: string }>;
  /** Finds a Business by its Slug or an old one. The result has the current Slug, so pages can redirect. */
  findBusiness(slug: string): Promise<Business | null>;
  /** The Owner renames the Slug. The old one keeps leading here and stays reserved. */
  renameSlug(
    currentSlug: string,
    newSlug: string,
  ): Promise<{ kind: "ok"; slug: string } | { kind: "invalid" } | { kind: "taken" } | { kind: "business_not_found" }>;
  /**
   * Gives the Customer a Ticket. A phone number (optional) gets them the one SMS alert.
   * `test` marks the Owner's own Number, which the shop's stats leave out.
   */
  join(businessSlug: string, options?: { phone?: string; test?: boolean }): Promise<JoinResult>;
  /** Staff give a Number by hand to a Customer without a phone. Works on a closed Queue too, but not a locked one. */
  addWalkIn(businessSlug: string, options?: { priority?: boolean }): Promise<JoinResult>;
  /** Moves a waiting Ticket into or out of the priority lane. False if that Number isn't waiting. */
  setPriority(businessSlug: string, number: number, priority: boolean): Promise<boolean>;
  getTicket(token: string): Promise<TicketView | null>;
  /** Serves the called Ticket and calls the lowest waiting Number, atomically. */
  callNext(businessSlug: string): Promise<CallNextResult>;
  getQueueStatus(businessSlug: string): Promise<QueueStatus | null>;
  /** The Queue status plus the whole line, for the Staff screen. */
  getStaffView(businessSlug: string): Promise<StaffView | null>;
  /** Rings for the called Customer again: the TV, their Ticket page and their push notification. */
  recall(businessSlug: string): Promise<RecallResult>;
  /** The called Customer didn't show: skip them and start their grace period. */
  skip(businessSlug: string): Promise<SkipResult>;
  /** A skipped Customer is back within the grace period: they're called next. */
  returnFromSkip(token: string): Promise<ReturnResult>;
  /** Staff do the same for a Customer standing at the counter, e.g. a walk-in without a phone. */
  bringBack(businessSlug: string, number: number): Promise<ReturnResult>;
  markServed(businessSlug: string): Promise<ServeResult>;
  /** Reverses the last Call next. */
  undoLastCall(businessSlug: string): Promise<UndoResult>;
  /** Opens or closes today's Queue for new joins. Tomorrow starts open. A locked Queue can't open. */
  setOpen(businessSlug: string, open: boolean): Promise<{ kind: "ok" } | { kind: "locked" } | { kind: "business_not_found" }>;
  smsSentThisMonth(businessSlug: string): Promise<number>;
  /** Whether a phone number given now could still get the SMS: the Business is Approved and under this month's cap. */
  canText(businessSlug: string): Promise<boolean>;
  /** Owner setting: how many people ahead triggers the SMS (0 to 20). */
  setAlertThreshold(businessSlug: string, threshold: number): Promise<{ kind: "ok" | "invalid" | "business_not_found" }>;
  getOwnerStats(businessSlug: string): Promise<OwnerStats | null>;
  getInsights(businessSlug: string): Promise<Insights | null>;
  /** A served Customer says how it went. They can change their mind. False if not served. */
  rate(token: string, rating: Rating): Promise<boolean>;
  /** The Owner printed, saved or sent the Join QR poster, or opened it on a TV (a Get started step). */
  markPosterReady(businessSlug: string): Promise<void>;
  /** The Customer leaves the line themselves (only while waiting or skipped). */
  leave(token: string): Promise<{ kind: "left" } | { kind: "cannot_leave" } | { kind: "not_found" }>;
  /**
   * Saves the browser's push subscription for a Ticket. With `confirm`, also sends a first
   * alert, and keeps the subscription only if that alert went out. False if alerts are not on.
   */
  savePushSubscription(token: string, subscription: PushTarget, options?: { confirm?: boolean }): Promise<boolean>;
  /** Expires Tickets left unfinished from earlier days and deletes their phone numbers. Returns how many expired. */
  expireLeftoverTickets(): Promise<number>;
}

type Tx = Db;

/**
 * Finds the Business and locks today's Queue day, so Staff actions on the
 * same Queue run one after another. queueDayId is null before anyone joined.
 */
async function lockToday(tx: Tx, businessSlug: string, now: Date) {
  const [business] = await tx.query<{ id: string; timezone: string }>(
    `select id, timezone from business where slug = $1`,
    [businessSlug],
  );
  if (!business) return null;
  const [queueDay] = await tx.query<{ id: string }>(
    `select id from queue_day where business_id = $1 and day = $2 for update`,
    [business.id, dayIn(business.timezone, now)],
  );
  if (queueDay) {
    await tx.query(
      `update ticket set status = 'expired'
        where queue_day_id = $1 and status = 'skipped' and skipped_at <= $2`,
      [queueDay.id, new Date(now.getTime() - GRACE_PERIOD_MS)],
    );
  }
  return { queueDayId: queueDay?.id ?? null };
}

/**
 * The order Customers are called in: those back from a skip first, in the
 * order they came back, then the priority lane, then by number. Every query
 * about who is next uses it.
 */
const LINE_ORDER = "returned_at nulls last, priority_at nulls last, number";

/** The shop's Pace: median seconds at the counter over the latest served Tickets, or null if too few. */
async function paceSeconds(db: Db, businessId: string, today: string): Promise<number | null> {
  const [row] = await db.query<{ pace: number | null; samples: number }>(
    `select percentile_cont(0.5) within group (order by seconds)::float8 as pace, count(*)::int as samples
       from (select extract(epoch from t.served_at - t.called_at) as seconds
               from ticket t join queue_day q on q.id = t.queue_day_id
              where q.business_id = $1 and q.day > $2::date - 14
                and t.status = 'served' and t.served_at > t.called_at and not t.is_test
              order by t.served_at desc limit ${PACE_SAMPLES}) latest`,
    [businessId, today],
  );
  return row && row.samples >= MIN_PACE_SAMPLES ? row.pace : null;
}

const iso = (date: Date | string | null | undefined) => (date ? new Date(date).toISOString() : null);

function secondsSince(date: Date | null, now: Date): number | null {
  return date ? Math.max(0, (now.getTime() - new Date(date).getTime()) / 1000) : null;
}

/** Columns that say whether a Business may run its Queue (see access.ts). */
const ACCESS_COLUMNS = `to_char(trial_ends_on, 'YYYY-MM-DD') as trial_ends_on, to_char(paid_until, 'YYYY-MM-DD') as paid_until`;

function accessToday(
  business: { timezone: string; trial_ends_on: string | null; paid_until: string | null },
  now: Date,
): Access {
  return accessOn({ trialEndsOn: business.trial_ends_on, paidUntil: business.paid_until }, dayIn(business.timezone, now));
}

type AccessRow = { trial_ends_on: string | null; paid_until: string | null };

/** Records what the latest Call next changed, so Undo can reverse exactly that. */
async function rememberForUndo(tx: Tx, queueDayId: string, called: string | null, served: string | null) {
  await tx.query(
    `update queue_day set undo_called_ticket_id = $2, undo_served_ticket_id = $3 where id = $1`,
    [queueDayId, called, served],
  );
}

interface DueSms {
  to: string;
  message: string;
}

export function alertMessage(number: number, peopleAhead: number, businessName: string): string {
  const where = `Bumalik na sa ${businessName}.`;
  return peopleAhead === 0
    ? `${BRAND}: #${number}, ikaw na ang susunod! ${where}`
    : `${BRAND}: #${number}, ${peopleAhead} na lang bago ka! ${where}`;
}

/**
 * Finds waiting Tickets with a phone number that are now within the Alert
 * threshold (or next in line, for those who joined within it) and haven't had their SMS, up to the monthly cap, and marks them
 * sent in the same transaction. That marking is what guarantees one SMS per
 * Ticket, even when calls happen fast or a send is retried.
 */
async function claimDueSms(tx: Tx, queueDayId: string, now: Date): Promise<DueSms[]> {
  const [business] = await tx.query<{
    id: string;
    name: string;
    alert_threshold: number;
    sms_monthly_cap: number;
    timezone: string;
    approved: boolean;
  }>(
    `select b.id, b.name, b.alert_threshold, b.sms_monthly_cap, b.timezone, b.approved
       from queue_day q join business b on b.id = q.business_id where q.id = $1`,
    [queueDayId],
  );
  // Only Approved Businesses send SMS, so spam signups cost nothing (CONTEXT.md: Approved).
  if (!business.approved) return [];
  const [{ sent }] = await tx.query<{ sent: number }>(
    `select count(*)::int as sent from ticket t join queue_day q on q.id = t.queue_day_id
      where q.business_id = $1 and t.sms_sent_at is not null
        and date_trunc('month', t.sms_sent_at at time zone $2) = date_trunc('month', $3::timestamptz at time zone $2)`,
    [business.id, business.timezone, now],
  );
  const room = business.sms_monthly_cap - sent;
  if (room <= 0) return [];

  const due = await tx.query<{ id: string; number: number; phone: string; ahead: number }>(
    `with line as (
       select id, number, phone, sms_sent_at, alert_when_next,
              (row_number() over (order by ${LINE_ORDER}) - 1)::int as ahead
         from ticket where queue_day_id = $1 and status = 'waiting')
     select id, number, phone, ahead from line
      where ahead <= (case when alert_when_next then 0 else $2 end) and phone is not null and sms_sent_at is null
      order by ahead limit $3`,
    [queueDayId, business.alert_threshold, room],
  );
  if (due.length === 0) return [];
  await tx.query(`update ticket set sms_sent_at = $2 where id = any($1::uuid[])`, [due.map((d) => d.id), now]);
  return due.map((d) => ({ to: d.phone, message: alertMessage(d.number, d.ahead, business.name) }));
}

interface DuePush {
  ticketId: string;
  target: PushTarget;
  message: PushMessage;
}

/**
 * After a Call next: the called Customer hears it's their turn; everyone waiting hears their
 * new place. After a Call again, only the called Customer hears it.
 */
async function pushesAfterCall(tx: Tx, queueDayId: string, statuses: TicketStatus[] = ["waiting", "called"]): Promise<DuePush[]> {
  const rows = await tx.query<{
    id: string;
    number: number;
    token: string;
    status: TicketStatus;
    push_subscription: PushTarget;
    ahead: number | null;
    now_serving: number | null;
    business_name: string;
  }>(
    `with line as (
       select id, (row_number() over (order by ${LINE_ORDER}) - 1)::int as ahead
         from ticket where queue_day_id = $1 and status = 'waiting')
     select t.id, t.number, t.token, t.status, (t.push_subscription #>> '{}')::jsonb as push_subscription, line.ahead,
            (select max(number) from ticket where queue_day_id = $1 and status = 'called') as now_serving,
            b.name as business_name
       from ticket t
       join queue_day q on q.id = t.queue_day_id
       join business b on b.id = q.business_id
       left join line on line.id = t.id
      where t.queue_day_id = $1 and t.push_subscription is not null and t.status = any($2::text[])`,
    [queueDayId, statuses],
  );
  return rows.map((r) => ({
    ticketId: r.id,
    target: r.push_subscription,
    message:
      r.status === "called"
        ? {
            title: `It's your turn! (#${r.number})`,
            body: `Please go to the counter at ${r.business_name}.`,
            url: `/t/${r.token}`,
          }
        : {
            title: `Now serving #${r.now_serving}`,
            body:
              r.ahead === 0
                ? `You're #${r.number}. You're next!`
                : `You're #${r.number}. ${r.ahead} ${r.ahead === 1 ? "person" : "people"} ahead of you.`,
            url: `/t/${r.token}`,
          },
  }));
}

function newToken(): string {
  return randomBytes(18).toString("base64url");
}

const silentNotifier: Notifier = { async sms() {}, async push() { return "sent"; } };

export function createQueue({
  db,
  clock,
  notifier = silentNotifier,
}: {
  db: Db;
  clock: Clock;
  notifier?: Notifier;
}): Queue {
  /** Sends after the transaction commits; a failed send is logged, never retried. */
  async function send(due: DueSms[], pushes: DuePush[] = []) {
    await Promise.all([
      ...due.map((sms) =>
        notifier.sms(sms.to, sms.message).catch((error) => console.error("SMS failed", error)),
      ),
      ...pushes.map(async (p) => {
        const outcome = await notifier.push(p.target, p.message).catch((error) => {
          console.error("Push failed", error);
          return "failed" as const;
        });
        if (outcome === "gone") {
          await db.query(`update ticket set push_subscription = null where id = $1`, [p.ticketId]);
        }
      }),
    ]);
  }

  /** Gives out the next Number. Walk-ins get one from Staff even when the Queue is closed. */
  function giveTicket(
    businessSlug: string,
    {
      phone = null,
      walkIn = false,
      priority = false,
      test = false,
    }: { phone?: string | null; walkIn?: boolean; priority?: boolean; test?: boolean },
  ): Promise<JoinResult> {
    return db.transaction(async (tx) => {
      const [business] = await tx.query<{ id: string; timezone: string } & AccessRow>(
        `select id, timezone, ${ACCESS_COLUMNS} from business where slug = $1`,
        [businessSlug],
      );
      if (!business) return { kind: "business_not_found" } as const;
      if (accessToday(business, clock.now()).state === "locked") return { kind: "locked" } as const;

      const day = dayIn(business.timezone, clock.now());
      const [existing] = await tx.query<{ is_open: boolean }>(
        `select is_open from queue_day where business_id = $1 and day = $2`,
        [business.id, day],
      );
      if (existing && !existing.is_open && !walkIn) return { kind: "closed" } as const;
      // One atomic upsert both creates today's Queue day and claims the next
      // Number, so two people joining at once can't get the same Number.
      const [queueDay] = await tx.query<{ id: string; last_number: number }>(
        `insert into queue_day (business_id, day, last_number) values ($1, $2, 1)
         on conflict (business_id, day)
         do update set last_number = queue_day.last_number + 1
         returning id, last_number`,
        [business.id, day],
      );

      // Joining never moves anyone else closer, so no SMS is due now. A
      // Customer who joins already within the Alert threshold sees that on
      // their screen; their one SMS waits until they're next instead.
      const token = newToken();
      await tx.query(
        `insert into ticket (queue_day_id, number, token, phone, created_at, walk_in, priority_at, is_test, alert_when_next)
         select $1, $2, $3, $4, $5, $7, case when $8 then $5::timestamptz end, $9,
                (select count(*) from ticket where queue_day_id = $1 and status = 'waiting')
                  <= (select alert_threshold from business where id = $6)`,
        [queueDay.id, queueDay.last_number, token, phone, clock.now(), business.id, walkIn, priority, test],
      );
      return { kind: "joined", number: queueDay.last_number, token, day } as const;
    });
  }

  return {
    async createBusiness({ slug, name, alertThreshold = 3, timezone = "Asia/Manila" }) {
      const [row] = await db.query<{ id: string; slug: string }>(
        `insert into business (slug, name, alert_threshold, timezone, approved)
         values ($1, $2, $3, $4, true) returning id, slug`,
        [slug, name, alertThreshold, timezone],
      );
      return row;
    },

    async findBusiness(slug) {
      const [row] = await db.query<Business>(
        `select name, slug, timezone from business
          where slug = $1 or id = (select business_id from slug_alias where slug = $1)
          order by (slug = $1) desc limit 1`,
        [slug],
      );
      return row ?? null;
    },

    async renameSlug(currentSlug, requested) {
      const newSlug = requested.trim().toLowerCase();
      if (!isValidSlug(newSlug)) return { kind: "invalid" };
      return db.transaction(async (tx) => {
        const [business] = await tx.query<{ id: string }>(`select id from business where slug = $1 for update`, [
          currentSlug,
        ]);
        if (!business) return { kind: "business_not_found" } as const;
        if (newSlug === currentSlug) return { kind: "ok", slug: newSlug } as const;
        // Its own old Slugs are free to take back; everyone else's are reserved.
        if (await slugInUse(tx, newSlug, business.id)) return { kind: "taken" } as const;
        await tx.query(`delete from slug_alias where slug = $1`, [newSlug]);
        await tx.query(`insert into slug_alias (slug, business_id) values ($1, $2)`, [currentSlug, business.id]);
        await tx.query(`update business set slug = $2 where id = $1`, [business.id, newSlug]);
        return { kind: "ok", slug: newSlug } as const;
      });
    },

    async join(businessSlug, options = {}) {
      let phone: string | null = null;
      if (options.phone?.trim()) {
        phone = normalizePhMobile(options.phone);
        if (!phone) return { kind: "invalid_phone" };
      }
      return giveTicket(businessSlug, { phone, test: options.test });
    },

    async addWalkIn(businessSlug, { priority = false } = {}) {
      return giveTicket(businessSlug, { walkIn: true, priority });
    },

    async setPriority(businessSlug, number, priority) {
      return db.transaction(async (tx) => {
        const now = clock.now();
        const today = await lockToday(tx, businessSlug, now);
        if (!today?.queueDayId) return false;
        const rows = await tx.query(
          `update ticket set priority_at = case when $3 then coalesce(priority_at, $4::timestamptz) end
            where queue_day_id = $1 and number = $2 and status = 'waiting' returning id`,
          [today.queueDayId, number, priority, now],
        );
        return rows.length > 0;
      });
    },

    async callNext(businessSlug) {
      const { result, due, pushes } = await db.transaction(async (tx) => {
        const now = clock.now();
        const today = await lockToday(tx, businessSlug, now);
        if (!today) return { result: { kind: "business_not_found" } as const, due: [], pushes: [] };
        if (!today.queueDayId) return { result: { kind: "empty" } as const, due: [], pushes: [] };

        const [served] = await tx.query<{ id: string }>(
          `update ticket set status = 'served', served_at = $2
            where queue_day_id = $1 and status = 'called' returning id`,
          [today.queueDayId, now],
        );
        // Customers back from a skip go first, in the order they came back.
        const [called] = await tx.query<{ id: string; number: number }>(
          `update ticket set status = 'called', called_at = $2, rung_at = $2
            where id = (select id from ticket
                         where queue_day_id = $1 and status = 'waiting'
                         order by ${LINE_ORDER} limit 1)
            returning id, number`,
          [today.queueDayId, now],
        );
        await rememberForUndo(tx, today.queueDayId, called?.id ?? null, served?.id ?? null);
        return {
          result: called ? ({ kind: "called", number: called.number } as const) : ({ kind: "empty" } as const),
          due: await claimDueSms(tx, today.queueDayId, now),
          pushes: called ? await pushesAfterCall(tx, today.queueDayId) : [],
        };
      });
      await send(due, pushes);
      return result;
    },

    async recall(businessSlug) {
      const { result, pushes } = await db.transaction(async (tx) => {
        const now = clock.now();
        const today = await lockToday(tx, businessSlug, now);
        if (!today) return { result: { kind: "business_not_found" } as const, pushes: [] };
        const [called] = await tx.query<{ number: number }>(
          `update ticket set rung_at = $2 where queue_day_id = $1 and status = 'called' returning number`,
          [today.queueDayId, now],
        );
        if (!called) return { result: { kind: "nothing_called" } as const, pushes: [] };
        return {
          result: { kind: "recalled", number: called.number } as const,
          pushes: await pushesAfterCall(tx, today.queueDayId!, ["called"]),
        };
      });
      await send([], pushes);
      return result;
    },

    async skip(businessSlug) {
      return db.transaction(async (tx) => {
        const now = clock.now();
        const today = await lockToday(tx, businessSlug, now);
        if (!today) return { kind: "business_not_found" } as const;
        const [skipped] = await tx.query<{ number: number }>(
          `update ticket set status = 'skipped', skipped_at = $2
            where queue_day_id = $1 and status = 'called' returning number`,
          [today.queueDayId, now],
        );
        if (skipped) await rememberForUndo(tx, today.queueDayId, null, null);
        return skipped ? ({ kind: "skipped", number: skipped.number } as const) : ({ kind: "nothing_called" } as const);
      });
    },

    async bringBack(businessSlug, number) {
      const [ticket] = await db.query<{ token: string }>(
        `select t.token from ticket t
           join queue_day q on q.id = t.queue_day_id
           join business b on b.id = q.business_id
          where b.slug = $1 and q.day = ($2::timestamptz at time zone b.timezone)::date and t.number = $3`,
        [businessSlug, clock.now(), number],
      );
      return ticket ? this.returnFromSkip(ticket.token) : { kind: "not_found" };
    },

    async returnFromSkip(token) {
      return db.transaction(async (tx) => {
        const now = clock.now();
        const [ticket] = await tx.query<{ id: string; status: TicketStatus; skipped_at: Date | null }>(
          `select id, status, skipped_at from ticket where token = $1 for update`,
          [token],
        );
        if (!ticket) return { kind: "not_found" } as const;
        if (ticket.status !== "skipped") return { kind: "not_skipped" } as const;
        if (now.getTime() - new Date(ticket.skipped_at!).getTime() >= GRACE_PERIOD_MS) {
          await tx.query(`update ticket set status = 'expired' where id = $1`, [ticket.id]);
          return { kind: "too_late" } as const;
        }
        await tx.query(`update ticket set status = 'waiting', returned_at = $2 where id = $1`, [ticket.id, now]);
        return { kind: "returned" } as const;
      });
    },

    async markServed(businessSlug) {
      return db.transaction(async (tx) => {
        const now = clock.now();
        const today = await lockToday(tx, businessSlug, now);
        if (!today) return { kind: "business_not_found" } as const;
        const [served] = await tx.query<{ number: number }>(
          `update ticket set status = 'served', served_at = $2
            where queue_day_id = $1 and status = 'called' returning number`,
          [today.queueDayId, now],
        );
        if (served) await rememberForUndo(tx, today.queueDayId, null, null);
        return served ? ({ kind: "served", number: served.number } as const) : ({ kind: "nothing_called" } as const);
      });
    },

    async undoLastCall(businessSlug) {
      return db.transaction(async (tx) => {
        const today = await lockToday(tx, businessSlug, clock.now());
        if (!today) return { kind: "business_not_found" } as const;
        if (!today.queueDayId) return { kind: "nothing_to_undo" } as const;

        // Only the most recent Call next can be undone, and only once.
        const [undo] = await tx.query<{ called: string | null; served: string | null }>(
          `select undo_called_ticket_id as called, undo_served_ticket_id as served
             from queue_day where id = $1`,
          [today.queueDayId],
        );
        if (!undo?.called && !undo?.served) return { kind: "nothing_to_undo" } as const;
        await rememberForUndo(tx, today.queueDayId, null, null);

        if (undo.called) {
          await tx.query(
            `update ticket set status = 'waiting', called_at = null, rung_at = null where id = $1 and status = 'called'`,
            [undo.called],
          );
        }
        const [previous] = undo.served
          ? await tx.query<{ number: number }>(
              `update ticket set status = 'called', served_at = null
                where id = $1 and status = 'served' returning number`,
              [undo.served],
            )
          : [];
        return { kind: "undone", nowServing: previous?.number ?? null } as const;
      });
    },

    async setOpen(businessSlug, open) {
      const [business] = await db.query<{ id: string; timezone: string } & AccessRow>(
        `select id, timezone, ${ACCESS_COLUMNS} from business where slug = $1`,
        [businessSlug],
      );
      if (!business) return { kind: "business_not_found" };
      if (open && accessToday(business, clock.now()).state === "locked") return { kind: "locked" };
      await db.query(
        `insert into queue_day (business_id, day, is_open) values ($1, $2, $3)
         on conflict (business_id, day) do update set is_open = excluded.is_open`,
        [business.id, dayIn(business.timezone, clock.now()), open],
      );
      return { kind: "ok" };
    },

    async leave(token) {
      const { result, due } = await db.transaction(async (tx) => {
        const [ticket] = await tx.query<{ id: string; status: TicketStatus; queue_day_id: string }>(
          `select id, status, queue_day_id from ticket where token = $1`,
          [token],
        );
        if (!ticket) return { result: { kind: "not_found" } as const, due: [] };
        // Lock the Queue day first, like Staff actions, so the line can't change under us.
        await tx.query(`select id from queue_day where id = $1 for update`, [ticket.queue_day_id]);
        const left = await tx.query(
          `update ticket set status = 'left' where id = $1 and status in ('waiting', 'skipped') returning id`,
          [ticket.id],
        );
        if (left.length === 0) return { result: { kind: "cannot_leave" } as const, due: [] };
        return { result: { kind: "left" } as const, due: await claimDueSms(tx, ticket.queue_day_id, clock.now()) };
      });
      await send(due);
      return result;
    },

    async savePushSubscription(token, subscription, { confirm = false } = {}) {
      // ::text first: postgres.js encodes a jsonb parameter itself, so a ready-made
      // JSON string would be stored as one long string instead of an object.
      const [ticket] = await db.query<{ id: string; number: number }>(
        `update ticket set push_subscription = $2::text::jsonb where token = $1 returning id, number`,
        [token, JSON.stringify({ endpoint: subscription.endpoint, keys: subscription.keys })],
      );
      if (!ticket) return false;
      if (!confirm) return true;
      const outcome: PushOutcome = await notifier
        .push(subscription, {
          title: "Alerts are on",
          body: `You're #${ticket.number}. We'll alert you each time the line moves.`,
          url: `/t/${token}`,
        })
        .catch((error) => {
          console.error("Push failed", error);
          return "failed";
        });
      if (outcome === "sent") return true;
      await db.query(`update ticket set push_subscription = null where id = $1`, [ticket.id]);
      return false;
    },

    async setAlertThreshold(businessSlug, threshold) {
      if (!Number.isInteger(threshold) || threshold < 0 || threshold > 20) return { kind: "invalid" };
      const rows = await db.query(`update business set alert_threshold = $2 where slug = $1 returning id`, [
        businessSlug,
        threshold,
      ]);
      return { kind: rows.length ? "ok" : "business_not_found" };
    },

    async getOwnerStats(businessSlug) {
      const [business] = await db.query<{
        id: string;
        timezone: string;
        alert_threshold: number;
        sms_monthly_cap: number;
        approved: boolean;
        signed_up: boolean;
        staff_pin_set: boolean;
        poster_ready: boolean;
        tried_line: boolean;
        test_waiting: boolean;
        customer_called: boolean;
      } & AccessRow>(
        `select b.id, b.timezone, b.alert_threshold, b.sms_monthly_cap, b.approved, ${ACCESS_COLUMNS},
                b.signed_up_at is not null as signed_up,
                b.staff_pin_hash is not null as staff_pin_set,
                b.poster_opened_at is not null as poster_ready,
                coalesce(tried.line, false) as tried_line,
                coalesce(tried.waiting, false) as test_waiting,
                coalesce(tried.customer, false) as customer_called
           from business b
           left join lateral (
             select bool_or(t.is_test and t.called_at is not null) as line,
                    bool_or(t.is_test and t.status = 'waiting'
                            and q.day = ($2::timestamptz at time zone b.timezone)::date) as waiting,
                    bool_or(not t.is_test and not t.walk_in and t.called_at is not null) as customer
               from queue_day q join ticket t on t.queue_day_id = q.id
              where q.business_id = b.id) tried on true
          where b.slug = $1`,
        [businessSlug, clock.now()],
      );
      if (!business) return null;
      const [served] = await db.query<{ count: number }>(
        `select count(t.id)::int as count from queue_day q join ticket t on t.queue_day_id = q.id
          where q.business_id = $1 and q.day = $2 and t.status = 'served' and not t.is_test`,
        [business.id, dayIn(business.timezone, clock.now())],
      );
      return {
        servedToday: served?.count ?? 0,
        smsThisMonth: await this.smsSentThisMonth(businessSlug),
        smsMonthlyCap: business.sms_monthly_cap,
        alertThreshold: business.alert_threshold,
        approved: business.approved,
        access: accessToday(business, clock.now()),
        staffPinSet: business.staff_pin_set,
        checklist:
          business.signed_up && !business.customer_called
            ? {
                triedLine: business.tried_line,
                testWaiting: business.test_waiting,
                posterReady: business.poster_ready,
              }
            : null,
      };
    },

    async markPosterReady(businessSlug) {
      await db.query(
        `update business set poster_opened_at = $2 where slug = $1 and poster_opened_at is null`,
        [businessSlug, clock.now()],
      );
    },

    async canText(businessSlug) {
      const [business] = await db.query<{ approved: boolean; sms_monthly_cap: number }>(
        `select approved, sms_monthly_cap from business where slug = $1`,
        [businessSlug],
      );
      if (!business?.approved) return false;
      return (await this.smsSentThisMonth(businessSlug)) < business.sms_monthly_cap;
    },

    async smsSentThisMonth(businessSlug) {
      const [row] = await db.query<{ sent: number }>(
        `select count(t.id)::int as sent
           from business b
           join queue_day q on q.business_id = b.id
           join ticket t on t.queue_day_id = q.id
          where b.slug = $1 and t.sms_sent_at is not null
            and date_trunc('month', t.sms_sent_at at time zone b.timezone)
                = date_trunc('month', $2::timestamptz at time zone b.timezone)`,
        [businessSlug, clock.now()],
      );
      return row?.sent ?? 0;
    },

    async expireLeftoverTickets() {
      const rows = await db.query(
        `update ticket t set status = 'expired'
           from queue_day q, business b
          where t.queue_day_id = q.id and q.business_id = b.id
            and t.status in ('waiting', 'called', 'skipped')
            and q.day < ($1::timestamptz at time zone b.timezone)::date
          returning t.id`,
        [clock.now()],
      );
      // Phone numbers are only kept for the day the Customer waited (privacy notice).
      await db.query(
        `update ticket t set phone = null
           from queue_day q, business b
          where t.queue_day_id = q.id and q.business_id = b.id and t.phone is not null
            and q.day < ($1::timestamptz at time zone b.timezone)::date`,
        [clock.now()],
      );
      return rows.length;
    },

    async getQueueStatus(businessSlug) {
      const [business] = await db.query<{ id: string; name: string; timezone: string } & AccessRow>(
        `select id, name, timezone, ${ACCESS_COLUMNS} from business where slug = $1`,
        [businessSlug],
      );
      if (!business) return null;
      const now = clock.now();
      const today = dayIn(business.timezone, now);
      const locked = accessToday(business, now).state === "locked";
      const [[row], next, pace] = await Promise.all([
        db.query<{
          now_serving: number | null;
          called_at: Date | null;
          rung_at: Date | null;
          waiting_count: number;
          is_open: boolean;
        }>(
          `select max(t.number) filter (where t.status = 'called') as now_serving,
                  max(t.called_at) filter (where t.status = 'called') as called_at,
                  max(t.rung_at) filter (where t.status = 'called') as rung_at,
                  count(t.id) filter (where t.status = 'waiting')::int as waiting_count,
                  bool_and(q.is_open) as is_open
             from queue_day q
             left join ticket t on t.queue_day_id = q.id
            where q.business_id = $1 and q.day = $2`,
          [business.id, today],
        ),
        db.query<{ number: number; priority: boolean }>(
          `select t.number, t.priority_at is not null as priority
             from ticket t join queue_day q on q.id = t.queue_day_id
            where q.business_id = $1 and q.day = $2 and t.status = 'waiting'
            order by ${LINE_ORDER} limit ${NEARBY}`,
          [business.id, today],
        ),
        paceSeconds(db, business.id, today),
      ]);
      const waitingCount = row?.waiting_count ?? 0;
      return {
        businessName: business.name,
        nowServing: row?.now_serving ?? null,
        waitingCount,
        isOpen: !locked && (row?.is_open ?? true),
        locked,
        upNext: next.map((t) => t.number),
        upNextPriority: next.filter((t) => t.priority).map((t) => t.number),
        rungAt: iso(row?.rung_at),
        waitMinutes: estimateWait(waitingCount, pace, secondsSince(row?.called_at ?? null, now)),
      };
    },

    async getStaffView(businessSlug) {
      const status = await this.getQueueStatus(businessSlug);
      if (!status) return null;
      const rows = await db.query<{
        number: number;
        status: TicketStatus;
        priority: boolean;
        walk_in: boolean;
        is_test: boolean;
        returned: boolean;
        created_at: Date;
        skipped_at: Date | null;
      }>(
        `select t.number, t.status, t.priority_at is not null as priority, t.walk_in, t.is_test,
                t.returned_at is not null as returned, t.created_at, t.skipped_at
           from ticket t
           join queue_day q on q.id = t.queue_day_id
           join business b on b.id = q.business_id
          where b.slug = $1 and q.day = ($2::timestamptz at time zone b.timezone)::date
            and t.status in ('waiting', 'served', 'skipped')
          order by ${LINE_ORDER}`,
        [businessSlug, clock.now()],
      );
      const waiting = rows.filter((t) => t.status === "waiting");
      return {
        ...status,
        servedToday: rows.filter((t) => t.status === "served" && !t.is_test).length,
        missed: rows
          .filter((t) => t.status === "skipped")
          .map((t) => ({ number: t.number, endsAt: new Date(t.skipped_at!).getTime() + GRACE_PERIOD_MS }))
          .filter((t) => t.endsAt > clock.now().getTime())
          .sort((a, b) => a.endsAt - b.endsAt)
          .map((t) => ({ number: t.number, graceEndsAt: new Date(t.endsAt).toISOString() })),
        line: waiting.map((t) => ({
          number: t.number,
          priority: t.priority,
          walkIn: t.walk_in,
          test: t.is_test,
          returned: t.returned,
          joinedAt: iso(t.created_at)!,
        })),
      };
    },

    async getInsights(businessSlug) {
      const [business] = await db.query<{ id: string; timezone: string }>(
        `select id, timezone from business where slug = $1`,
        [businessSlug],
      );
      if (!business) return null;
      const today = dayIn(business.timezone, clock.now());
      const range = [business.id, today];
      const [days, hours, [totals]] = await Promise.all([
        db.query<{ day: string; served: number }>(
          `select to_char(d, 'YYYY-MM-DD') as day, count(t.id)::int as served
             from generate_series($2::date - 6, $2::date, interval '1 day') d
             left join queue_day q on q.business_id = $1 and q.day = d::date
             left join ticket t on t.queue_day_id = q.id and t.status = 'served' and not t.is_test
            group by d order by d`,
          range,
        ),
        db.query<{ hour: number; joined: number }>(
          `select extract(hour from t.created_at at time zone $3)::int as hour, count(*)::int as joined
             from ticket t join queue_day q on q.id = t.queue_day_id
            where q.business_id = $1 and q.day > $2::date - 7 and q.day <= $2::date and not t.is_test
            group by 1`,
          [...range, business.timezone],
        ),
        db.query<{
          served: number;
          lost: number;
          average_wait: number | null;
          freed: number | null;
          great: number;
          okay: number;
          bad: number;
        }>(
          `select count(*) filter (where t.status = 'served')::int as served,
                  count(*) filter (where t.status in ('expired', 'left'))::int as lost,
                  (avg(extract(epoch from t.called_at - t.created_at)) / 60)::float8 as average_wait,
                  (sum(extract(epoch from t.called_at - t.created_at)) filter (where t.status = 'served') / 60)::float8 as freed,
                  count(*) filter (where t.rating = 3)::int as great,
                  count(*) filter (where t.rating = 2)::int as okay,
                  count(*) filter (where t.rating = 1)::int as bad
             from ticket t join queue_day q on q.id = t.queue_day_id
            where q.business_id = $1 and q.day > $2::date - 7 and q.day <= $2::date and not t.is_test`,
          range,
        ),
      ]);
      const byHour = new Array<number>(24).fill(0);
      for (const { hour, joined } of hours) byHour[hour] = joined;
      return {
        days,
        hours: byHour,
        served: totals.served,
        lost: totals.lost,
        averageWaitMinutes: totals.average_wait === null ? null : Math.round(totals.average_wait),
        minutesFreed: Math.round(totals.freed ?? 0),
        ratings: { great: totals.great, okay: totals.okay, bad: totals.bad },
      };
    },

    async rate(token, rating) {
      if (![1, 2, 3].includes(rating)) return false;
      const rows = await db.query(
        `update ticket set rating = $2 where token = $1 and status = 'served' returning id`,
        [token, rating],
      );
      return rows.length > 0;
    },

    async getTicket(token) {
      const now = clock.now();
      const [row] = await db.query<{
        number: number;
        status: TicketStatus;
        skipped_at: Date | null;
        business_name: string;
        business_slug: string;
        day: string;
        now_serving: number | null;
        serving_since: Date | null;
        queue_day_id: string;
        business_id: string;
        priority: boolean;
        created_at: Date;
        called_at: Date | null;
        rung_at: Date | null;
        rating: Rating | null;
      }>(
        `select t.number,
                case
                  when t.status in ('waiting', 'called', 'skipped')
                       and q.day < ($3::timestamptz at time zone b.timezone)::date then 'expired'
                  when t.status = 'skipped' and t.skipped_at <= $2 then 'expired'
                  else t.status
                end as status,
                t.skipped_at,
                b.name as business_name, b.slug as business_slug,
                to_char(q.day, 'YYYY-MM-DD') as day,
                (select max(c.number) from ticket c
                  where c.queue_day_id = t.queue_day_id and c.status = 'called') as now_serving,
                (select max(c.called_at) from ticket c
                  where c.queue_day_id = t.queue_day_id and c.status = 'called') as serving_since,
                t.queue_day_id, b.id as business_id, t.priority_at is not null as priority,
                t.created_at, t.called_at, t.rung_at, t.rating
           from ticket t
           join queue_day q on q.id = t.queue_day_id
           join business b on b.id = q.business_id
          where t.token = $1`,
        [token, new Date(now.getTime() - GRACE_PERIOD_MS), now],
      );
      if (!row) return null;
      let ahead: { number: number; priority: boolean }[] = [];
      let waitMinutes: number | null = null;
      if (row.status === "waiting") {
        const [line, pace] = await Promise.all([
          db.query<{ number: number; priority: boolean }>(
            `select number, priority_at is not null as priority from ticket
              where queue_day_id = $1 and status = 'waiting' order by ${LINE_ORDER}`,
            [row.queue_day_id],
          ),
          paceSeconds(db, row.business_id, row.day),
        ]);
        // Between the two reads Staff may have called this Ticket; then nobody is ahead.
        ahead = line.slice(0, Math.max(0, line.findIndex((t) => t.number === row.number)));
        waitMinutes = estimateWait(ahead.length, pace, secondsSince(row.serving_since, now));
      }
      const wasCalled = (row.status === "called" || row.status === "served") && row.called_at;
      return {
        number: row.number,
        status: row.status,
        businessName: row.business_name,
        businessSlug: row.business_slug,
        day: row.day,
        nowServing: row.now_serving,
        peopleAhead: ahead.length,
        nearbyAhead: ahead.slice(-NEARBY).map((t) => t.number),
        priorityAhead: ahead.filter((t) => t.priority).length,
        priority: row.priority,
        waitMinutes,
        rungAt: row.status === "called" ? iso(row.rung_at) : null,
        waitedMinutes: wasCalled
          ? Math.round((new Date(row.called_at!).getTime() - new Date(row.created_at).getTime()) / 60_000)
          : null,
        rating: row.rating,
        graceEndsAt:
          row.status === "skipped" && row.skipped_at
            ? new Date(new Date(row.skipped_at).getTime() + GRACE_PERIOD_MS).toISOString()
            : null,
      };
    },
  };
}
