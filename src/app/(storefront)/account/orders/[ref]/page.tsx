import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentCustomer } from "@/modules/customers/auth";
import { getOrderForCustomer } from "@/modules/orders/repository";
import { formatPrice } from "@/shared/lib/money";
import ReturnRequestForm from "@/modules/returns/ui/ReturnRequestForm";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ ref: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ref } = await params;
  return { title: `Order ${ref}` };
}

export default async function AccountOrderDetailPage({ params }: Props) {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/account/login");

  const { ref } = await params;
  const order = await getOrderForCustomer(customer.id, ref.toUpperCase());
  if (!order) notFound();

  return (
    <div className="space-y-5">
      <Link
        href="/account/orders"
        className="text-sm text-gray-400 hover:text-[var(--color-primary)]"
      >
        ← Orders
      </Link>
      <div>
        <h2 className="font-mono text-xl font-bold text-[var(--color-dark)]">
          {order.order_ref}
        </h2>
        <p className="text-sm text-gray-500 capitalize">{order.status}</p>
      </div>

      {order.shipments.map((s) => (
        <div
          key={s.id}
          className="rounded-2xl border border-[#e8eee4] bg-white p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-[var(--color-dark)]">
              Shipment {s.shipmentIndex} of {order.shipments.length}
            </p>
            <span className="text-xs capitalize text-gray-500">{s.status}</span>
          </div>
          <ul className="space-y-1 text-sm">
            {order.lines
              .filter((l) => l.shipment_id === s.id)
              .map((l) => (
                <li key={l.id} className="flex justify-between gap-2">
                  <span>
                    {l.product_name} · {l.variant_label} × {l.qty}
                  </span>
                  <span>{formatPrice(l.unit_price * l.qty)}</span>
                </li>
              ))}
          </ul>
          <p className="text-xs text-gray-500">
            Merch {formatPrice(s.subtotal)} · Delivery{" "}
            {s.deliveryCharge === 0 ? "FREE" : formatPrice(s.deliveryCharge)}
          </p>
          {s.status === "delivered" && (
            <ReturnRequestForm
              shipmentId={s.id}
              maxAmount={s.subtotal}
            />
          )}
        </div>
      ))}

      <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 text-sm space-y-1">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatPrice(order.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Delivery</span>
          <span>
            {order.delivery_charge === 0
              ? "FREE"
              : formatPrice(order.delivery_charge)}
          </span>
        </div>
        <div className="flex justify-between border-t border-[#e8eee4] pt-2 font-bold">
          <span>Total</span>
          <span className="text-[var(--color-primary)]">
            {formatPrice(order.total)}
          </span>
        </div>
      </div>
    </div>
  );
}
