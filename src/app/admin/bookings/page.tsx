import { AdminBookingsExplorer } from "@/features/admin/components/bookings-explorer";
import { PageTitle } from "@/features/admin/components/admin-ui";
import { ADMIN_BOOKING_FILTERS, getAdminBookings } from "@/features/admin/queries";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function AdminBookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  const params = await searchParams;
  const rawFilter = one(params.status);
  const filter = ADMIN_BOOKING_FILTERS.find((f) => f === rawFilter) ?? "all";
  const q = one(params.q);

  const { bookings } = await getAdminBookings("all");

  return (
    <>
      <PageTitle title="Bookings & Orders" subtitle="Monitor every booking from payment to video delivery and completion." />
      <AdminBookingsExplorer bookings={bookings} initialFilter={filter} initialQ={q} />
    </>
  );
}
