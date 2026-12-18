import { randomBytes } from "node:crypto";
import type { Db } from "@/db/db";
import type { Notifier, PushMessage, PushTarget } from "@/notify/notifier";
import { dayIn } from "./day";
import { normalizePhMobile } from "./phone";
import { accessOn, type Access } from "./access";
import { isValidSlug, slugInUse } from "./slug";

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
}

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
  /** The Get started checklist, or null once it's done (or for Businesses made by hand). */
  checklist: GetStartedChecklist | null;
}

export interface GetStartedChecklist {
  staffPinSet: boolean;
  posterOpened: boolean;
  triedJoining: boolean;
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
  /** Gives the Customer a Ticket. A phone number (optional) gets them the one SMS alert. */
  join(businessSlug: string, options?: { phone?: string }): Promise<JoinResult>;
  getTicket(token: string): Promise<TicketView | null>;
  /** Serves the called Ticket and calls the lowest waiting Number, atomically. */
  callNext(businessSlug: string): Promise<CallNextResult>;
  getQueueStatus(businessSlug: string): Promise<QueueStatus | null>;
  /** The called Customer didn't show: skip them and start their grace period. */
  skip(businessSlug: string): Promise<SkipResult>;
  /** A skipped Customer is back within the grace period: they're called next. */
  returnFromSkip(token: string): Promise<ReturnResult>;
  markServed(businessSlug: string): Promise<ServeResult>;
  /** Reverses the last Call next. */
  undoLastCall(businessSlug: string): Promise<UndoResult>;
  /** Opens or closes today's Queue for new joins. Tomorrow starts open. A locked Queue can't open. */
  setOpen(businessSlug: string, open: boolean): Promise<{ kind: "ok" } | { kind: "locked" } | { kind: "business_not_found" }>;
  smsSentThisMonth(businessSlug: string): Promise<number>;
  /** Owner setting: how many people ahead triggers the SMS (0 to 20). */
  setAlertThreshold(businessSlug: string, threshold: number): Promise<{ kind: "ok" | "invalid" | "business_not_found" }>;
  getOwnerStats(businessSlug: string): Promise<OwnerStats | null>;
  /** The Owner opened the Join QR poster page (a Get started step). */
  markPosterOpened(businessSlug: string): Promise<void>;
  /** The Customer leaves the line themselves (only while waiting or skipped). */
  leave(token: string): Promise<{ kind: "left" } | { kind: "cannot_leave" } | { kind: "not_found" }>;
  /** Saves the browser's push subscription for a Ticket. False if the Ticket doesn't exist. */
  savePushSubscription(token: string, subscription: PushTarget): Promise<boolean>;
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
 * order they came back, then by number. Every query about who is next uses it.
 */
const LINE_ORDER = "returned_at nulls last, number";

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
    ? `Pila: #${number}, ikaw na ang susunod! ${where}`
    : `Pila: #${number}, ${peopleAhead} na lang bago ka! ${where}`;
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

/** After a Call next: the called Customer hears it's their turn; everyone waiting hears their new place. */
async function pushesAfterCall(tx: Tx, queueDayId: string): Promise<DuePush[]> {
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
     select t.id, t.number, t.token, t.status, t.push_subscription, line.ahead,
            (select max(number) from ticket where queue_day_id = $1 and status = 'called') as now_serving,
            b.name as business_name
       from ticket t
       join queue_day q on q.id = t.queue_day_id
       join business b on b.id = q.business_id
       left join line on line.id = t.id
      where t.queue_day_id = $1 and t.push_subscription is not null and t.status in ('waiting', 'called')`,
    [queueDayId],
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
          return "sent" as const;
        });
        if (outcome === "gone") {
          await db.query(`update ticket set push_subscription = null where id = $1`, [p.ticketId]);
        }
      }),
    ]);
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
        if (existing && !existing.is_open) return { kind: "closed" } as const;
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
          `insert into ticket (queue_day_id, number, token, phone, created_at, alert_when_next)
           select $1, $2, $3, $4, $5,
                  (select count(*) from ticket where queue_day_id = $1 and status = 'waiting')
                    <= (select alert_threshold from business where id = $6)`,
          [queueDay.id, queueDay.last_number, token, phone, clock.now(), business.id],
        );
        return { kind: "joined", number: queueDay.last_number, token, day } as const;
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
          `update ticket set status = 'called', called_at = $2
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
            `update ticket set status = 'waiting', called_at = null where id = $1 and status = 'called'`,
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

    async savePushSubscription(token, subscription) {
      const rows = await db.query(
        `update ticket set push_subscription = $2::jsonb where token = $1 returning id`,
        [token, JSON.stringify({ endpoint: subscription.endpoint, keys: subscription.keys })],
      );
      return rows.length > 0;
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
        poster_opened: boolean;
        tried_joining: boolean;
      } & AccessRow>(
        `select b.id, b.timezone, b.alert_threshold, b.sms_monthly_cap, b.approved, ${ACCESS_COLUMNS},
                b.signed_up_at is not null as signed_up,
                b.staff_pin_hash is not null as staff_pin_set,
                b.poster_opened_at is not null as poster_opened,
                exists (select 1 from queue_day q join ticket t on t.queue_day_id = q.id where q.business_id = b.id)
                  as tried_joining
           from business b where b.slug = $1`,
        [businessSlug],
      );
      if (!business) return null;
      const [served] = await db.query<{ count: number }>(
        `select count(t.id)::int as count from queue_day q join ticket t on t.queue_day_id = q.id
          where q.business_id = $1 and q.day = $2 and t.status = 'served'`,
        [business.id, dayIn(business.timezone, clock.now())],
      );
      return {
        servedToday: served?.count ?? 0,
        smsThisMonth: await this.smsSentThisMonth(businessSlug),
        smsMonthlyCap: business.sms_monthly_cap,
        alertThreshold: business.alert_threshold,
        approved: business.approved,
        access: accessToday(business, clock.now()),
        checklist:
          business.signed_up && !(business.staff_pin_set && business.poster_opened && business.tried_joining)
            ? {
                staffPinSet: business.staff_pin_set,
                posterOpened: business.poster_opened,
                triedJoining: business.tried_joining,
              }
            : null,
      };
    },

    async markPosterOpened(businessSlug) {
      await db.query(
        `update business set poster_opened_at = $2 where slug = $1 and poster_opened_at is null`,
        [businessSlug, clock.now()],
      );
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
      const locked = accessToday(business, clock.now()).state === "locked";
      const [row] = await db.query<{ now_serving: number | null; waiting_count: number; is_open: boolean }>(
        `select max(t.number) filter (where t.status = 'called') as now_serving,
                count(t.id) filter (where t.status = 'waiting')::int as waiting_count,
                bool_and(q.is_open) as is_open
           from queue_day q
           left join ticket t on t.queue_day_id = q.id
          where q.business_id = $1 and q.day = $2`,
        [business.id, dayIn(business.timezone, clock.now())],
      );
      return {
        businessName: business.name,
        nowServing: row?.now_serving ?? null,
        waitingCount: row?.waiting_count ?? 0,
        isOpen: !locked && (row?.is_open ?? true),
        locked,
      };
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
        people_ahead: number;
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
                case when t.status = 'waiting' then
                  (select count(*)::int from ticket a
                    where a.queue_day_id = t.queue_day_id and a.status = 'waiting' and a.id <> t.id
                      and (
                        -- Same order as LINE_ORDER: Customers back from a skip are ahead of everyone who wasn't skipped.
                        (a.returned_at is not null and (t.returned_at is null or a.returned_at < t.returned_at))
                        or (a.returned_at is null and t.returned_at is null and a.number < t.number)
                      ))
                else 0 end as people_ahead
           from ticket t
           join queue_day q on q.id = t.queue_day_id
           join business b on b.id = q.business_id
          where t.token = $1`,
        [token, new Date(now.getTime() - GRACE_PERIOD_MS), now],
      );
      if (!row) return null;
      return {
        number: row.number,
        status: row.status,
        businessName: row.business_name,
        businessSlug: row.business_slug,
        day: row.day,
        nowServing: row.now_serving,
        peopleAhead: row.people_ahead,
        graceEndsAt:
          row.status === "skipped" && row.skipped_at
            ? new Date(new Date(row.skipped_at).getTime() + GRACE_PERIOD_MS).toISOString()
            : null,
      };
    },
  };
}
