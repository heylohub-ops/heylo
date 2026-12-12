"use client";

import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { CountUp } from "./motion-ui";

export type MixSlice = { name: string; value: number; color: string };

const tip = {
  contentStyle: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, boxShadow: "0 8px 24px -8px rgb(0 0 0 / .25)" },
  labelStyle: { color: "var(--muted)" },
} as const;

/** Donut of requests by stage, with the total in the middle and a legend beside it. */
export function RequestMixDonut({ slices }: { slices: MixSlice[] }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const data = total ? slices.filter((s) => s.value > 0) : [{ name: "None yet", value: 1, color: "var(--border)" }];
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative size-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={52} outerRadius={74} paddingAngle={total ? 4 : 0} cornerRadius={6} stroke="none" animationDuration={900}>
              {data.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
            {total > 0 && <Tooltip {...tip} />}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-2xl font-semibold leading-none text-fg">
              <CountUp to={total} />
            </p>
            <p className="mt-1 text-[11px] text-muted">requests</p>
          </div>
        </div>
      </div>
      <ul className="grid flex-1 gap-2 text-sm">
        {slices.map((s) => (
          <li key={s.name} className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full" style={{ background: s.color }} />
            <span className="text-muted">{s.name}</span>
            <span className="ml-auto font-semibold tabular-nums text-fg">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Requests received per day. Today's bar is highlighted. */
export function RequestsBars({
  points,
  valueLabel = "Requests",
  valuePrefix = "",
}: {
  points: { label: string; value: number }[];
  valueLabel?: string;
  valuePrefix?: string;
}) {
  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="bar-g" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 10 }} interval="preserveStartEnd" minTickGap={24} />
          <Tooltip {...tip} cursor={{ fill: "var(--surface-2)" }} formatter={(v) => [`${valuePrefix}${Number(v).toLocaleString("en-PK")}`, valueLabel]} />
          <Bar dataKey="value" radius={[6, 6, 2, 2]} fill="url(#bar-g)" animationDuration={800} minPointSize={2} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
