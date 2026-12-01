import Link from "next/link";
import { Search } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { PageTitle, Panel, formatDate } from "@/features/admin/components/admin-ui";
import { USERS_PAGE_SIZE, getUsers } from "@/features/admin/queries";

const ROLES = [
  { value: "", label: "All roles" },
  { value: "customer", label: "Customers" },
  { value: "talent", label: "Creators" },
  { value: "admin", label: "Admins" },
];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const params = await searchParams;
  const q = one(params.q);
  const role = one(params.role);
  const page = Math.max(1, Number.parseInt(one(params.page), 10) || 1);
  const { users, total } = await getUsers({ q, role, page });
  const pages = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));

  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (role) sp.set("role", role);
    if (p > 1) sp.set("page", String(p));
    const s = sp.toString();
    return s ? `/admin/users?${s}` : "/admin/users";
  };

  return (
    <>
      <PageTitle title="Users" subtitle={`${total} ${total === 1 ? "person" : "people"} found`} />

      {/* Plain GET form: filters live in the URL, so they're shareable and work without JS. */}
      <form action="/admin/users" className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="users-q" className="sr-only">
          Search by name or email
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input id="users-q" name="q" type="search" defaultValue={q} placeholder="Search name or email" className={cn(inputClass, "pl-9")} />
        </div>
        <label htmlFor="users-role" className="sr-only">
          Role
        </label>
        <select id="users-role" name="role" defaultValue={role} className={cn(inputClass, "sm:w-40")}>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonClass("primary")}>
          Search
        </button>
      </form>

      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Name</th>
              <th scope="col" className="px-5 py-3 font-medium">Email</th>
              <th scope="col" className="px-5 py-3 font-medium">Role</th>
              <th scope="col" className="px-5 py-3 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-6 text-muted">
                  No users match.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium text-fg">{u.fullName ?? "—"}</td>
                  <td className="px-5 py-3 text-muted">{u.email ?? "—"}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs text-fg">
                      {u.role === "talent" ? "Creator" : u.role === "admin" ? "Admin" : "Customer"}
                    </span>
                  </td>
                  <td className="px-5 py-3 tabular-nums text-muted">{formatDate(u.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Panel>

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="font-semibold text-brand hover:underline">
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted tabular-nums">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="font-semibold text-brand hover:underline">
              Next →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
