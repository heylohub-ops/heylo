"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type EarningsPoint = { label: string; value: number };

export function EarningsChart({ points }: { points: EarningsPoint[] }) {
  const id = useId().replace(/:/g, "");
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} interval="preserveStartEnd" minTickGap={32} />
          <YAxis tickLine={false} axisLine={false} width={44} tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
          <Tooltip
            cursor={{ stroke: "var(--brand)", strokeDasharray: "3 3" }}
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, boxShadow: "0 8px 24px -8px rgb(0 0 0 / .25)" }}
            labelStyle={{ color: "var(--muted)" }}
            formatter={(v) => [`PKR ${Number(v).toLocaleString("en-PK")}`, "Earned"]}
          />
          <Area type="monotone" dataKey="value" stroke="var(--brand)" strokeWidth={2.5} fill={`url(#${id})`} activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--bg)" }} animationDuration={900} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
