import { sql } from "drizzle-orm";
import { db } from "../db/index.js";

// Aggregate stats for the admin page (GET /admin/stats) and GET /metrics. Pure
// read-only counts; no PII. The raw scalar counts live here once so they can't
// drift between the two surfaces; the admin page adds derived rates and lists.

export type RawStats = {
  // Growth & users
  users: number;
  usersLast7d: number;
  usersLast30d: number;
  deletedAccounts: number;
  // Needs & flights
  needsTotal: number;
  needsLast7d: number;
  openNeeds: number;
  foundNeeds: number;
  upcomingNeeds7d: number; // open, departing in the next 7 days
  hiddenNeeds: number; // auto-hidden by the 3-report rule
  flightsTotal: number;
  flightsLast7d: number;
  // Engagement
  conversations: number;
  needsWithConversation: number; // needs that got at least one reach-out
  thanksGiven: number;
  freeHelpConversations: number; // helper declined the reward
  // Trust & safety
  reportsTotal: number;
  reportsLast7d: number;
  blocks: number;
  helpersWithStrikes: number;
  totalStrikes: number;
  // Paid help
  confirmedActive: number; // card saved, trip not yet resolved
  pendingSetup: number; // accepted, card setup still open
  helpsCompleted: number;
  noShows: number;
  helperWithdrawals: number;
  chargesNeedingRecovery: number; // on-success charge failed, fee still unpaid
  cashCollectedCents: number;
  cashCollectedLast30dCents: number;
  creditAppliedCents: number;
  feesOutstandingCents: number;
  creditsDistributedCents: number; // helper_reward granted (all time)
  creditBalanceOutstandingCents: number; // unredeemed credit liability (ledger sum)
};

type RawRow = Record<keyof RawStats, number>;

export async function rawStats(): Promise<RawStats> {
  const { rows } = await db.execute<RawRow>(sql`
    select
      (select count(*) from users where deleted_at is null)::int as "users",
      (select count(*) from users where deleted_at is null and created_at > now() - interval '7 days')::int as "usersLast7d",
      (select count(*) from users where deleted_at is null and created_at > now() - interval '30 days')::int as "usersLast30d",
      (select count(*) from users where deleted_at is not null)::int as "deletedAccounts",
      (select count(*) from needs)::int as "needsTotal",
      (select count(*) from needs where created_at > now() - interval '7 days')::int as "needsLast7d",
      (select count(*) from needs where status = 'open')::int as "openNeeds",
      (select count(*) from needs where status = 'found')::int as "foundNeeds",
      (select count(*) from needs where status = 'open' and travel_date between current_date and current_date + 7)::int as "upcomingNeeds7d",
      (select count(*) from needs where hidden_at is not null)::int as "hiddenNeeds",
      (select count(*) from flight_posts)::int as "flightsTotal",
      (select count(*) from flight_posts where created_at > now() - interval '7 days')::int as "flightsLast7d",
      (select count(*) from conversations)::int as "conversations",
      (select count(distinct need_id) from conversations)::int as "needsWithConversation",
      (select count(*) from conversations where thanked_at is not null)::int as "thanksGiven",
      (select count(*) from conversations where reward_declined = true)::int as "freeHelpConversations",
      (select count(*) from reports)::int as "reportsTotal",
      (select count(*) from reports where created_at > now() - interval '7 days')::int as "reportsLast7d",
      (select count(*) from user_blocks)::int as "blocks",
      (select count(*) from users where strike_count > 0)::int as "helpersWithStrikes",
      (select coalesce(sum(strike_count), 0) from users)::int as "totalStrikes",
      (select count(*) from helper_acceptances where status = 'confirmed' and outcome is null)::int as "confirmedActive",
      (select count(*) from helper_acceptances where status = 'pending_payment')::int as "pendingSetup",
      (select count(*) from helper_acceptances where outcome = 'helped')::int as "helpsCompleted",
      (select count(*) from helper_acceptances where outcome = 'no_show')::int as "noShows",
      (select count(*) from helper_acceptances where status = 'cancelled' and cancelled_by = 'helper')::int as "helperWithdrawals",
      (select count(*) from helper_acceptances where charge_error is not null and charged_at is null)::int as "chargesNeedingRecovery",
      (select coalesce(sum(cash_cents), 0) from helper_acceptances where charged_at is not null)::int as "cashCollectedCents",
      (select coalesce(sum(cash_cents), 0) from helper_acceptances where charged_at > now() - interval '30 days')::int as "cashCollectedLast30dCents",
      (select coalesce(sum(credit_applied_cents), 0) from helper_acceptances where outcome = 'helped')::int as "creditAppliedCents",
      (select coalesce(sum(cash_cents), 0) from helper_acceptances where outcome = 'helped' and charged_at is null)::int as "feesOutstandingCents",
      (select coalesce(sum(amount_cents), 0) from credit_entries where reason = 'helper_reward')::int as "creditsDistributedCents",
      (select coalesce(sum(amount_cents), 0) from credit_entries)::int as "creditBalanceOutstandingCents"
  `);
  return rows[0];
}

export type Route = { origin: string; destination: string; count: number };

/** Most-posted origin→destination pairs (admin page only; not a scalar metric). */
export async function topRoutes(limit = 5): Promise<Route[]> {
  const { rows } = await db.execute<{ origin: string; destination: string; count: number }>(sql`
    select origin, destination, count(*)::int as count
    from needs
    group by origin, destination
    order by count(*) desc, origin, destination
    limit ${limit}
  `);
  return rows.map((r) => ({ origin: r.origin, destination: r.destination, count: r.count }));
}

export type AdminRates = {
  matchRate: number; // foundNeeds / needsTotal
  reachOutRate: number; // needsWithConversation / needsTotal
  noShowRate: number; // noShows / (helpsCompleted + noShows)
  freeHelpRate: number; // freeHelpConversations / conversations
};

export type AdminStats = RawStats & { rates: AdminRates; topRoutes: Route[] };

export async function adminStats(): Promise<AdminStats> {
  const raw = await rawStats();
  const routes = await topRoutes();
  const pct = (n: number, d: number) => (d > 0 ? n / d : 0);
  return {
    ...raw,
    rates: {
      matchRate: pct(raw.foundNeeds, raw.needsTotal),
      reachOutRate: pct(raw.needsWithConversation, raw.needsTotal),
      noShowRate: pct(raw.noShows, raw.helpsCompleted + raw.noShows),
      freeHelpRate: pct(raw.freeHelpConversations, raw.conversations),
    },
    topRoutes: routes,
  };
}
