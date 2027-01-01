import Link from "next/link";
import { ago, Block, Chip, Filter, Head, inr, isOnline, Kpis, Pager, param, SearchBox, Table, when, type Search } from "@/components/admin/ui";
import ViewAsButton from "@/components/admin/ViewAsButton";
import UserActions from "@/components/admin/UserActions";
import { onboardingOf, planOf } from "@/components/admin/user-bits";
import { overview, paging, users } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
const BASE = "/admin/users";
const ACTIVITY = [["all", "Anyone"], ["online", "Online now"], ["24h", "Active 24 h"], ["7d", "Active 7 days"], ["inactive", "Inactive 7+ days"]] as const;
const PLAN = [["all", "Any plan"], ["paying", "Paying"], ["expired", "Expired"], ["never", "Never paid"]] as const;
export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const s = await searchParams;
  const { page, per } = paging(param(s, "page"), param(s, "per"));
  const [o, list] = await Promise.all([
    overview(),
    users({ q: param(s, "q"), activity: param(s, "activity") || "all", plan: param(s, "plan") || "all", page, per }),
  ]);
  return (
    <>
      <Head title="Users" text="Everyone with an account. Open a user for their payments and full timeline." />
      <Kpis items={[
        ["Accounts", o.users, `${o.new_7d} new in 7 days`],
        ["Online now", o.online, "last 10 minutes", o.online ? "good" : undefined],
        ["Active 24 h", o.active_24h],
        ["Paying now", o.paying, "", "good"],
        ["Ever paid", o.ever_paid],
        ["Onboarded and paid", o.onboarded],
      ]} />
      <Block title={`Users (${list.total})`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Filter base={BASE} search={s} name="activity" options={ACTIVITY} />
            <Filter base={BASE} search={s} name="plan" options={PLAN} />
          </div>
          <SearchBox search={s} placeholder="Name or email" keep={["activity", "plan"]} />
        </div>
        <Table head={["User", "Last seen", "Onboarding", "Plan", "Paid in all", "Joined", ""]} empty={!list.rows.length && "No users match."}>
          {list.rows.map((u) => (
            <tr key={u.id}>
              <td>
                <Link prefetch={false} href={`/admin/users/${u.id}`} className="font-medium hover:text-accent">{u.name}</Link>
                {u.blocked ? <b className="ml-1 text-xs text-bear">blocked</b> : null}
                <span className="block text-xs text-muted">{u.email}</span>
              </td>
              <td className="whitespace-nowrap">{isOnline(u.last_seen) ? <Chip tone="good">online</Chip> : ago(u.last_seen)}</td>
              <td>{onboardingOf(u)}</td>
              <td>{planOf(u)}</td>
              <td className="font-mono">{u.paid_total ? `${inr(u.paid_total)} · ${u.payments}×` : "-"}</td>
              <td className="whitespace-nowrap">{when(u.created_at)}</td>
              <td>
                <div className="flex items-center justify-end gap-1.5">
                  <Link prefetch={false} href={`/admin/users/${u.id}`} className="btn-quiet text-xs">Open</Link>
                  {!u.blocked && <ViewAsButton id={u.id} name={u.name} />}
                  <UserActions user={{ id: u.id, name: u.name, email: u.email, paid_until: u.paid_until, plus_until: u.plus_until, full_until: u.full_until, paid: u.payments > 0, admin: u.role === "admin" }} />
                </div>
              </td>
            </tr>
          ))}
        </Table>
        <Pager base={BASE} search={s} page={page} pages={list.pages} total={list.total} per={per} />
      </Block>
    </>
  );
}
