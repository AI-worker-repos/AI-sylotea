import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getOrderByRef, getAdminNamesByIds } from "@/shared/db/queries";
import { ORDER_STATUSES } from "@/shared/db/schema";
import type { OrderStatus } from "@/shared/db/schema";
import { formatPrice } from "@/shared/lib/money";
import { formatDateTimeBd } from "@/shared/lib/datetime";
import OrderDetailActions from "./OrderDetailActions";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { canAccessOnlineShipments } from "@/modules/admin/permissions";
import { getStoreById } from "@/modules/admin/repository";
import ShipmentStatusForm from "@/modules/orders/ui/ShipmentStatusForm";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ ref: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ref } = await params;
  return { title: `Order ${ref}` };
}

const STATUS_COLOR: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-purple-100 text-purple-800",
  shipped: "bg-orange-100 text-orange-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function OrderDetailPage({ params }: Props) {
  const { ref } = await params;
  const [order, admin] = await Promise.all([
    getOrderByRef(ref.toUpperCase()),
    getCurrentAdmin(),
  ]);
  if (!order) notFound();
  if (!admin || admin.kind !== "user") redirect("/admin/login");

  const isAdmin = isSuperAdmin(admin);
  const canOnline = canAccessOnlineShipments({
    role: admin.role,
    canManageOnlineOrders: admin.canManageOnlineOrders,
  });
  if (!isAdmin && !canOnline) redirect("/admin");

  const visibleShipments = isAdmin
    ? order.shipments
    : order.shipments.filter((s) => s.store_id === admin.storeId);
  if (!isAdmin && visibleShipments.length === 0) notFound();

  const storeNames = new Map<number, string>();
  if (isAdmin) {
    await Promise.all(
      order.shipments.map(async (s) => {
        if (storeNames.has(s.store_id)) return;
        const store = await getStoreById(s.store_id).catch(() => null);
        if (store) storeNames.set(s.store_id, store.name);
      }),
    );
  }

  const canManagePayment = isAdmin;
  const actorIds = [order.recorded_by, order.status_updated_by].filter(
    (id): id is number => typeof id === "number" && id > 0,
  );
  const actorNames = await getAdminNamesByIds(actorIds).catch(
    () => new Map<number, string>(),
  );
  const recordedByName =
    order.recorded_by != null ? actorNames.get(order.recorded_by) : null;
  const statusUpdatedByName =
    order.status_updated_by != null
      ? actorNames.get(order.status_updated_by)
      : null;

  const isOffline = (order.sale_channel ?? "online") === "offline";
  const waPhone = order.customer_phone.replace(/[\s\-+]/g, "");
  const waLink = `https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${order.customer_name}, this is SyloTea regarding your order ${order.order_ref}.`)}`;

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Link href="/admin" className="hover:text-[var(--color-primary)]">Dashboard</Link>
        <span>/</span>
        <Link
          href={isOffline ? "/admin/offline" : "/admin/orders"}
          className="hover:text-[var(--color-primary)]"
        >
          {isOffline ? "Offline" : "Orders"}
        </Link>
        <span>/</span>
        <span className="font-mono font-semibold text-[var(--color-dark)]">{order.order_ref}</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-2xl font-bold text-[var(--color-dark)]">
            {order.order_ref}
          </h1>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
              isOffline
                ? "border-slate-200 bg-slate-100 text-slate-700"
                : "border-[var(--color-primary)]/30 bg-[var(--color-light)] text-[var(--color-primary)]"
            }`}
          >
            {isOffline ? "Offline" : "Online"}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_COLOR[order.status]}`}>
            {STATUS_LABEL[order.status]}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
              (order.payment_status ?? "unpaid") === "paid"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-yellow-200 bg-yellow-50 text-yellow-700"
            }`}
          >
            {(order.payment_status ?? "unpaid") === "paid" ? "Paid" : "Unpaid"}
          </span>
        </div>
        <div className="text-right text-xs text-gray-400">
          <p>{formatDateTimeBd(order.created_at, { dateStyle: "long" })}</p>
          {recordedByName && <p className="mt-0.5">Recorded by {recordedByName}</p>}
          {statusUpdatedByName && (
            <p className="mt-0.5">Status last updated by {statusUpdatedByName}</p>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">

        {/* Left column */}
        <div className="space-y-5">

          {/* Shipments + line items */}
          <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 space-y-6">
            <h2 className="font-bold text-[var(--color-dark)]">
              {order.shipments.length > 1 ? "Shipments" : "Items Ordered"}
            </h2>
            {visibleShipments.map((shipment) => {
              const lines = order.lines.filter(
                (l) => l.shipment_id === shipment.id,
              );
              return (
                <div
                  key={shipment.id}
                  className="space-y-3 border-t border-[#e8eee4] pt-4 first:border-t-0 first:pt-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--color-dark)]">
                        Shipment {shipment.shipment_index} of{" "}
                        {order.shipments.length}
                      </span>
                      {isAdmin && (
                        <span className="text-xs text-gray-500">
                          {storeNames.get(shipment.store_id) ??
                            `Store #${shipment.store_id}`}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_COLOR[shipment.status]}`}
                      >
                        {STATUS_LABEL[shipment.status]}
                      </span>
                    </div>
                    {!isAdmin && (
                      <ShipmentStatusForm
                        shipmentId={shipment.id}
                        currentStatus={shipment.status}
                      />
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e8eee4] text-xs font-semibold uppercase tracking-wider text-gray-400">
                          <th className="pb-2 text-left">Product</th>
                          <th className="pb-2 text-left">Variant</th>
                          <th className="pb-2 text-right">Unit price</th>
                          <th className="pb-2 text-right">Qty</th>
                          <th className="pb-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e8eee4]">
                        {lines.map((line) => (
                          <tr key={`${line.id}-${line.variant_label}`}>
                            <td className="py-2.5 font-semibold text-[var(--color-dark)]">
                              {line.product_name}
                            </td>
                            <td className="py-2.5 text-gray-500">
                              {line.variant_label}
                            </td>
                            <td className="py-2.5 text-right text-gray-600">
                              {formatPrice(line.unit_price)}
                            </td>
                            <td className="py-2.5 text-right text-gray-600">
                              ×{line.qty}
                            </td>
                            <td className="py-2.5 text-right font-semibold text-[var(--color-dark)]">
                              {formatPrice(line.unit_price * line.qty)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                    <span>Merch {formatPrice(shipment.subtotal)}</span>
                    <span>
                      Delivery{" "}
                      {shipment.delivery_charge === 0
                        ? "FREE"
                        : formatPrice(shipment.delivery_charge)}
                    </span>
                    {isAdmin && (
                      <span>
                        Commission {shipment.commission_rate_bps_snapshot / 100}%
                        · platform {formatPrice(shipment.platform_share)} · net{" "}
                        {formatPrice(shipment.manager_net)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            {/* Parent totals */}
            <div className="mt-3 space-y-1 border-t border-[#e8eee4] pt-3 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Delivery</span>
                <span>
                  {order.delivery_charge === 0
                    ? "FREE"
                    : formatPrice(order.delivery_charge)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#e8eee4] pt-2 font-bold text-[var(--color-dark)]">
                <span>{isOffline ? "Total" : "Total (COD)"}</span>
                <span className="text-[var(--color-primary)]">
                  {formatPrice(order.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Customer info */}
          <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
            <h2 className="mb-4 font-bold text-[var(--color-dark)]">
              {isOffline ? "Customer" : "Customer & Delivery"}
            </h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                { label: "Name", value: order.customer_name },
                { label: "Phone", value: order.customer_phone },
                { label: "Email", value: order.customer_email },
                { label: "Division", value: order.division },
                { label: "District", value: order.district },
                { label: "Upazila", value: order.upazila },
              ].map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400">{label}</dt>
                  <dd className="mt-0.5 text-[var(--color-dark)]">{value}</dd>
                </div>
              ))}
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400">Address</dt>
                <dd className="mt-0.5 text-[var(--color-dark)]">{order.customer_address}</dd>
              </div>
              {order.order_note && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400">Order Note</dt>
                  <dd className="mt-0.5 text-[var(--color-dark)]">{order.order_note}</dd>
                </div>
              )}
            </dl>

            {/* Quick action links */}
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                WhatsApp
              </a>
              <a
                href={`tel:${order.customer_phone}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e8eee4] px-4 py-2 text-xs font-semibold text-[var(--color-dark)] hover:border-[var(--color-primary)]"
              >
                Call
              </a>
            </div>
          </div>
        </div>

        {/* Right column — actions (client component) */}
        <OrderDetailActions
          orderRef={order.order_ref}
          currentStatus={order.status}
          currentAdminNote={order.admin_note ?? ""}
          invoiceId={order.invoice_id ?? null}
          receiptId={order.receipt_id ?? null}
          paymentStatus={order.payment_status ?? "unpaid"}
          statuses={ORDER_STATUSES}
          statusLabel={STATUS_LABEL}
          saleChannel={order.sale_channel ?? "online"}
          canManagePayment={canManagePayment}
        />
      </div>
    </div>
  );
}
