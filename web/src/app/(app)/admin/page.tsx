"use client";

import { ShieldAlert } from "lucide-react";
import { LoadError, Loading, PageHeader, Panel, PanelTitle } from "@/components/common";
import { money } from "@/components/PaidHelp";
import { ApiError, getAdminStats } from "@/lib/api";
import { useAsync } from "@/lib/hooks";

// In-app admin stats (api/ROUTES.md "Admin"). Gated server-side by ADMIN_EMAILS;
// a non-admin signed-in user gets 403, shown here as "access required".

function Stat({ label, value, warn }: { label: string; value: string | number; warn?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${warn && value !== 0 && value !== "$0" ? "border-amber-300 bg-amber-50" : "border-line bg-bg"}`}>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-fg-muted">{label}</p>
    </div>
  );
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const grid = "mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3";

export default function AdminPage() {
  const stats = useAsync(getAdminStats, "admin-stats");

  if (stats.error) {
    const forbidden = stats.error instanceof ApiError && stats.error.status === 403;
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Admin" />
        <Panel>
          {forbidden ? (
            <p className="flex items-start gap-2 text-sm text-fg">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-500" />
              This account isn&apos;t on the admin list. Ask an operator to add your email to <code>ADMIN_EMAILS</code>.
            </p>
          ) : (
            <LoadError error={stats.error} onRetry={stats.reload} />
          )}
        </Panel>
      </div>
    );
  }

  const s = stats.data;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Admin" subtitle="Platform and paid-help stats" />
      {!s ? (
        <Loading />
      ) : (
        <>
          <Panel>
            <PanelTitle>Money</PanelTitle>
            <div className={grid}>
              <Stat label="Fees collected (card)" value={money(s.cashCollectedCents)} />
              <Stat label="Fees collected (30d)" value={money(s.cashCollectedLast30dCents)} />
              <Stat label="Paid via credit" value={money(s.creditAppliedCents)} />
              <Stat label="Fees outstanding" value={money(s.feesOutstandingCents)} warn />
              <Stat label="Helper rewards given" value={money(s.creditsDistributedCents)} />
              <Stat label="Credit liability outstanding" value={money(s.creditBalanceOutstandingCents)} />
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Paid help</PanelTitle>
            <div className={grid}>
              <Stat label="Helps completed" value={s.helpsCompleted} />
              <Stat label="No-shows" value={s.noShows} />
              <Stat label="No-show rate" value={pct(s.rates.noShowRate)} />
              <Stat label="Helper withdrawals" value={s.helperWithdrawals} />
              <Stat label="Active (card saved)" value={s.confirmedActive} />
              <Stat label="Pending card setup" value={s.pendingSetup} />
              <Stat label="⚠️ Charges needing recovery" value={s.chargesNeedingRecovery} warn />
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Marketplace health</PanelTitle>
            <div className={grid}>
              <Stat label="Match rate (found a companion)" value={pct(s.rates.matchRate)} />
              <Stat label="Reach-out rate" value={pct(s.rates.reachOutRate)} />
              <Stat label="Free-help rate" value={pct(s.rates.freeHelpRate)} />
              <Stat label="Thanks given" value={s.thanksGiven} />
              <Stat label="Upcoming trips (7d)" value={s.upcomingNeeds7d} />
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Growth</PanelTitle>
            <div className={grid}>
              <Stat label="Users" value={s.users} />
              <Stat label="New users (7d)" value={s.usersLast7d} />
              <Stat label="New users (30d)" value={s.usersLast30d} />
              <Stat label="Needs posted (all time)" value={s.needsTotal} />
              <Stat label="Needs posted (7d)" value={s.needsLast7d} />
              <Stat label="Open needs" value={s.openNeeds} />
              <Stat label="Found a companion" value={s.foundNeeds} />
              <Stat label="“I’m flying” posts" value={s.flightsTotal} />
              <Stat label="New flight posts (7d)" value={s.flightsLast7d} />
              <Stat label="Conversations" value={s.conversations} />
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Trust &amp; safety</PanelTitle>
            <div className={grid}>
              <Stat label="Reports (all time)" value={s.reportsTotal} />
              <Stat label="Reports (7d)" value={s.reportsLast7d} warn />
              <Stat label="Posts auto-hidden" value={s.hiddenNeeds} warn />
              <Stat label="Blocks" value={s.blocks} />
              <Stat label="Helpers with strikes" value={s.helpersWithStrikes} warn />
              <Stat label="Total strikes" value={s.totalStrikes} />
              <Stat label="Deleted accounts" value={s.deletedAccounts} />
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Top routes</PanelTitle>
            {s.topRoutes.length === 0 ? (
              <p className="mt-2 text-sm text-fg-muted">No needs posted yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line text-sm">
                {s.topRoutes.map((r) => (
                  <li key={`${r.origin}-${r.destination}`} className="flex justify-between gap-3 py-2">
                    <span className="font-medium tabular-nums">
                      {r.origin} → {r.destination}
                    </span>
                    <span className="text-fg-muted">
                      {r.count} need{r.count === 1 ? "" : "s"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
