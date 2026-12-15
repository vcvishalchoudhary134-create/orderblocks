import Link from "next/link";
import { Block, Chip, Filter, Head, inr, Pager, Range, Table, when, param, type Search } from "@/components/admin/ui";
import { pagesFor, paging, rangeStart, readDays } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { eventCounts, eventsPage } from "@/lib/events";
import { EVENT_NAMES } from "./names";

export const dynamic = "force-dynamic";
const BASE = "/admin/activity";
const KINDS = [["", "Everything"], ...Object.entries(EVENT_NAMES)] as const;

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const s = await searchParams;
  const kind = param(s, "kind");
  const since = rangeStart(readDays(s.days, 7));
  const { page, per, offset } = paging(param(s, "page"), param(s, "per"));
  const [{ rows: events, total }, counts] = await Promise.all([eventsPage({ kind, since, per, offset }), eventCounts({ since })]);
  return (
    <>
      <Head title="Activity" text="Sign-ups, logins, onboarding, checkouts, payments and every admin change. Kept for 180 days.">
        <Range base={BASE} search={s} fallback={7} />
      </Head>
      <Block title={`${total.toLocaleString("en-IN")} events`}>
        <div className="mb-4"><Filter base={BASE} search={s} name="kind" options={KINDS.map(([k, t]) => [k, k && counts[k] !== undefined && !kind ? `${t} · ${counts[k]}` : t] as const)} /></div>
        <Table head={["When", "What", "Who", "Detail", "Amount"]} empty={!events.length && "Nothing in this range."}>
          {events.map((e) => (
            <tr key={e.id}>
              <td className="whitespace-nowrap">{when(e.created_at)}</td>
              <td><Chip tone={e.kind === "payment_ok" ? "paid" : e.kind === "payment_failed" ? "failed" : e.kind === "admin" ? "warn" : undefined}>{EVENT_NAMES[e.kind] ?? e.kind}</Chip></td>
              <td>{e.user_id ? <Link prefetch={false} href={`/admin/users/${e.user_id}`} className="hover:text-accent">{e.name ?? `#${e.user_id}`}<span className="block text-xs text-muted">{e.email}</span></Link> : "-"}</td>
              <td className="text-muted">{e.detail || "-"}</td>
              <td className="font-mono">{e.amount ? inr(e.amount) : ""}</td>
            </tr>
          ))}
        </Table>
        <Pager base={BASE} search={s} page={page} pages={pagesFor(total, per)} total={total} per={per} />
      </Block>
    </>
  );
}
