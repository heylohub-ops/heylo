import Link from "next/link";
import { Banknote, Clock, Film, Heart, Wallet } from "lucide-react";
import { EmptyState, Panel, StatTile } from "@/components/shared/dashboard-ui";
import { Stagger, StaggerItem } from "@/components/shared/motion-ui";
import { RequestsBars } from "@/components/shared/overview-charts";
import { TalentCard } from "@/components/shared/talent-card";
import { buttonClass } from "@/components/ui/button";
import { AccountHero } from "@/features/account/components/account-hero";
import { OrderRow } from "@/features/account/components/order-row";
import { getAccountOverview } from "@/features/account/queries";
import { TransactionList } from "@/features/wallet/components/transaction-list";
import { greeting, todayLabel } from "@/lib/greeting";
import { formatPKR } from "@/lib/utils";

const ATTENTION = {
  watch: { label: "Watch & confirm", className: "text-emerald-700 dark:text-emerald-300" },
  pay: { label: "Payment pending", className: "text-amber-700 dark:text-amber-300" },
  review: { label: "Leave a review", className: "text-brand" },
} as const;

export default async function AccountOverviewPage() {
  const data = await getAccountOverview();
  const { stats } = data;
  const firstName = (data.user.fullName ?? "").split(/\s+/)[0];

  return (
    <>
      <AccountHero
        name={data.user.fullName ?? data.user.email ?? "HEYLO fan"}
        avatarUrl={data.user.avatarUrl}
        eyebrow={todayLabel()}
        greeting={firstName ? `${greeting()}, ${firstName}` : greeting()}
        memberSince={data.memberSince}
        totalOrders={stats.totalOrders}
      />

      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StaggerItem>
          <StatTile
            label="Ready to watch"
            icon={Film}
            tone="violet"
            value={stats.ready}
            note={stats.ready ? "New videos waiting for you" : "Nothing new yet"}
            href="/account/deliveries"
            highlight={stats.ready > 0}
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="On the way"
            icon={Clock}
            tone="amber"
            value={stats.onTheWay}
            note={stats.onTheWay ? "Being recorded for you" : "No open orders"}
            href="/account/deliveries#on-the-way"
          />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="Wallet balance" icon={Wallet} tone="emerald" value={stats.walletBalance} prefix="PKR " note="Ready to spend" href="/account/wallet" />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="Spent this month" icon={Banknote} tone="sky" value={stats.spentThisMonth} prefix="PKR " note="Paid orders" href="/account/orders" />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="Favourites"
            icon={Heart}
            tone="rose"
            value={stats.favourites}
            note={stats.favourites ? "Creators you saved" : "Tap ♥ to save a creator"}
            href="/account/favourites"
          />
        </StaggerItem>
      </Stagger>

      <Panel title="Needs your attention" className="mt-6">
        {data.attention.length === 0 ? (
          <EmptyState
            title="You're all caught up"
            action={
              <Link href="/browse" className={buttonClass("primary", "h-9 px-3 text-xs")}>
                Book a new video
              </Link>
            }
          >
            New videos, unpaid orders and reviews to leave will show up here.
          </EmptyState>
        ) : (
          <Stagger className="-my-1 divide-y divide-border" delay={0.15}>
            {data.attention.map(({ order, kind }) => (
              <StaggerItem key={`${kind}-${order.id}`}>
                <OrderRow
                  order={order}
                  aside={<span className={`text-xs font-semibold ${ATTENTION[kind].className}`}>{ATTENTION[kind].label}</span>}
                />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Panel
          title="Recent orders"
          className="lg:col-span-3"
          action={
            <Link href="/account/orders" className="text-xs font-semibold text-brand hover:underline">
              All orders →
            </Link>
          }
        >
          {data.recentOrders.length === 0 ? (
            <EmptyState title="No orders yet">Book a personalised video and track it here, from request to delivery.</EmptyState>
          ) : (
            <div className="-my-1 divide-y divide-border">
              {data.recentOrders.map((order) => (
                <OrderRow key={order.id} order={order} aside={<span className="text-xs text-muted tabular-nums">{formatPKR(order.totalPkr)}</span>} />
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Wallet"
          className="lg:col-span-2"
          action={
            <Link href="/account/wallet" className="text-xs font-semibold text-brand hover:underline">
              Open wallet →
            </Link>
          }
        >
          <p className="text-3xl font-semibold tracking-tight text-fg tabular-nums">{formatPKR(stats.walletBalance)}</p>
          <p className="mt-1 text-xs text-muted">Pay for orders instantly. Refunds land here too.</p>
          <Link href="/account/wallet" className={buttonClass("outline", "mt-3 h-9 px-3 text-xs")}>
            Add money
          </Link>
          {data.recentTransactions.length > 0 && (
            <div className="mt-4 border-t border-border pt-2">
              <TransactionList transactions={data.recentTransactions} />
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Spending, last 6 months" className="mt-6" action={<span className="text-xs text-muted">paid orders, PKR</span>}>
        <RequestsBars points={data.spendByMonth} valueLabel="Spent" valuePrefix="PKR " />
      </Panel>

      <Panel
        title="Your favourites"
        className="mt-6"
        action={
          data.favourites.length > 0 && (
            <Link href="/account/favourites" className="text-xs font-semibold text-brand hover:underline">
              See all →
            </Link>
          )
        }
      >
        {data.favourites.length === 0 ? (
          <EmptyState
            title="No favourites yet"
            action={
              <Link href="/browse" className={buttonClass("outline", "h-9 px-3 text-xs")}>
                Browse creators
              </Link>
            }
          >
            Tap the heart on any creator to keep them here for the next big moment.
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {data.favourites.map((talent) => (
              <li key={talent.id}>
                <TalentCard talent={talent} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
