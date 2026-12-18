import { randomBytes } from "node:crypto";
import type { Db } from "@/db/db";
import { dayIn } from "./day";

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
  /** Waiting Tickets with a lower Number. 0 unless this Ticket is waiting. */
  peopleAhead: number;
}

export type CallNextResult =
  | { kind: "called"; number: number }
  | { kind: "empty" }
  | { kind: "business_not_found" };

export interface QueueStatus {
  businessName: string;
  /** The Number currently called, or null if nobody is being served. */
  nowServing: number | null;
  waitingCount: number;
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
  createBusiness(business: NewBusiness): Promise<{ id: string; slug: string }>;
  findBusiness(slug: string): Promise<Business | null>;
  join(businessSlug: string): Promise<JoinResult>;
  getTicket(token: string): Promise<TicketView | null>;
  /** Serves the called Ticket and calls the lowest waiting Number, atomically. */
  callNext(businessSlug: string): Promise<CallNextResult>;
  getQueueStatus(businessSlug: string): Promise<QueueStatus | null>;
}

function newToken(): string {
  return randomBytes(18).toString("base64url");
}

export function createQueue({ db, clock }: { db: Db; clock: Clock }): Queue {
  return {
    async createBusiness({ slug, name, alertThreshold = 3, timezone = "Asia/Manila" }) {
      const [row] = await db.query<{ id: string; slug: string }>(
        `insert into business (slug, name, alert_threshold, timezone)
         values ($1, $2, $3, $4) returning id, slug`,
        [slug, name, alertThreshold, timezone],
      );
      return row;
    },

    async findBusiness(slug) {
      const [row] = await db.query<Business>(
        `select name, slug, timezone from business where slug = $1`,
        [slug],
      );
      return row ?? null;
    },

    async join(businessSlug) {
      return db.transaction(async (tx) => {
        const [business] = await tx.query<{ id: string; timezone: string }>(
          `select id, timezone from business where slug = $1`,
          [businessSlug],
        );
        if (!business) return { kind: "business_not_found" } as const;

        const day = dayIn(business.timezone, clock.now());
        // One atomic upsert both creates today's Queue day and claims the next
        // Number, so two people joining at once can't get the same Number.
        const [queueDay] = await tx.query<{ id: string; last_number: number }>(
          `insert into queue_day (business_id, day, last_number) values ($1, $2, 1)
           on conflict (business_id, day)
           do update set last_number = queue_day.last_number + 1
           returning id, last_number`,
          [business.id, day],
        );

        const token = newToken();
        await tx.query(
          `insert into ticket (queue_day_id, number, token, created_at) values ($1, $2, $3, $4)`,
          [queueDay.id, queueDay.last_number, token, clock.now()],
        );
        return { kind: "joined", number: queueDay.last_number, token, day } as const;
      });
    },

    async callNext(businessSlug) {
      return db.transaction(async (tx) => {
        const [business] = await tx.query<{ id: string; timezone: string }>(
          `select id, timezone from business where slug = $1`,
          [businessSlug],
        );
        if (!business) return { kind: "business_not_found" } as const;

        // Locking today's Queue day makes concurrent Call next taps run one
        // after another, so two Staff phones can't call the same Ticket.
        const [queueDay] = await tx.query<{ id: string }>(
          `select id from queue_day where business_id = $1 and day = $2 for update`,
          [business.id, dayIn(business.timezone, clock.now())],
        );
        if (!queueDay) return { kind: "empty" } as const;

        await tx.query(
          `update ticket set status = 'served' where queue_day_id = $1 and status = 'called'`,
          [queueDay.id],
        );
        const [called] = await tx.query<{ number: number }>(
          `update ticket set status = 'called', called_at = $2
            where id = (select id from ticket
                         where queue_day_id = $1 and status = 'waiting'
                         order by number limit 1)
            returning number`,
          [queueDay.id, clock.now()],
        );
        return called ? ({ kind: "called", number: called.number } as const) : ({ kind: "empty" } as const);
      });
    },

    async getQueueStatus(businessSlug) {
      const [business] = await db.query<{ id: string; name: string; timezone: string }>(
        `select id, name, timezone from business where slug = $1`,
        [businessSlug],
      );
      if (!business) return null;
      const [row] = await db.query<{ now_serving: number | null; waiting_count: number }>(
        `select max(t.number) filter (where t.status = 'called') as now_serving,
                count(t.id) filter (where t.status = 'waiting')::int as waiting_count
           from queue_day q
           left join ticket t on t.queue_day_id = q.id
          where q.business_id = $1 and q.day = $2`,
        [business.id, dayIn(business.timezone, clock.now())],
      );
      return {
        businessName: business.name,
        nowServing: row?.now_serving ?? null,
        waitingCount: row?.waiting_count ?? 0,
      };
    },

    async getTicket(token) {
      const [row] = await db.query<{
        number: number;
        status: TicketStatus;
        business_name: string;
        business_slug: string;
        day: string;
        now_serving: number | null;
        people_ahead: number;
      }>(
        `select t.number, t.status,
                b.name as business_name, b.slug as business_slug,
                to_char(q.day, 'YYYY-MM-DD') as day,
                (select max(c.number) from ticket c
                  where c.queue_day_id = t.queue_day_id and c.status = 'called') as now_serving,
                case when t.status = 'waiting' then
                  (select count(*)::int from ticket a
                    where a.queue_day_id = t.queue_day_id
                      and a.status = 'waiting' and a.number < t.number)
                else 0 end as people_ahead
           from ticket t
           join queue_day q on q.id = t.queue_day_id
           join business b on b.id = q.business_id
          where t.token = $1`,
        [token],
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
      };
    },
  };
}
