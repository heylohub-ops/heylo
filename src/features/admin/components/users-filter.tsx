"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const ROLES = [
  { value: "", label: "All roles" },
  { value: "customer", label: "Customers" },
  { value: "talent", label: "Creators" },
  { value: "admin", label: "Admins" },
];

export function AdminUsersFilter({ initialQ, initialRole }: { initialQ: string; initialRole: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(initialQ);
  const [role, setRole] = useState(initialRole);

  function apply(nextQ: string, nextRole: string) {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    if (nextRole) sp.set("role", nextRole);
    const s = sp.toString();
    startTransition(() => {
      router.replace(s ? `/admin/users?${s}` : "/admin/users", { scroll: false });
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(q, role);
      }}
      className="mb-4 flex flex-col gap-2 sm:flex-row"
    >
      <label htmlFor="users-q" className="sr-only">
        Search by name or email
      </label>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id="users-q"
          name="q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or email"
          className={cn(inputClass, "pl-9")}
        />
      </div>
      <label htmlFor="users-role" className="sr-only">
        Role
      </label>
      <select
        id="users-role"
        name="role"
        value={role}
        onChange={(e) => {
          const nextRole = e.target.value;
          setRole(nextRole);
          apply(q, nextRole);
        }}
        className={cn(inputClass, "sm:w-40")}
      >
        {ROLES.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={buttonClass("primary")}>
        {pending ? "Filtering..." : "Search"}
      </button>
    </form>
  );
}
