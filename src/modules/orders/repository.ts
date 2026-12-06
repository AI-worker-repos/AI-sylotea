/**
 * Orders repository — order writes, reads, status, payment, dashboard stats.
 */
import { db } from "@/shared/db/client";
import {
  orders,
  order_lines,
  order_shipments,
  product_variants,
} from "@/shared/db/schema";
import type {
  OrderStatus,
  SaleChannel,
  OrderShipment,
} from "@/shared/db/schema";
import {
  eq,
  and,
  or,
  asc,
  desc,
  sql,
  ne,
  like,
  count,
  sum,
  inArray,
} from "drizzle-orm";
import {
  bdPhoneLast10,
  phonesMatch,
  sqlPhoneMatchesLast10,
} from "@/modules/customers/phone";
import { customerFacingOrderStatus } from "@/modules/orders/parent-status";

/* ─── Insert a new order (shipments + lines + stock) in a transaction ── */
export interface InsertShipmentInput {
  storeId: number;
  shipmentIndex: number;
  status?: OrderStatus;
  subtotal: number;
  deliveryCharge: number;
  commissionRateBps: number;
  commissionBase: number;
  platformShare: number;
  managerNet: number;
  saleChannel?: SaleChannel;
  attemptedBy?: number | null;
  lines: Array<{
    productId: number;
    productName: string;
    variantLabel: string;
    unitPrice: number;
    qty: number;
  }>;
}

export interface InsertOrderInput {
  orderRef: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  division: string;
  district: string;
  upazila: string;
  customerAddress: string;
  orderNote?: string;
  subtotal: number;
  deliveryCharge: number;
  total: number;
  saleChannel?: SaleChannel;
  status?: OrderStatus;
  paymentStatus?: "unpaid" | "paid";
  paidAt?: Date | null;
  paymentNote?: string | null;
  /** Admin user id who recorded an offline sale */
  recordedBy?: number | null;
  /** Guest/registered customer id (Run 4) */
  customerId?: number | null;
  shipments: InsertShipmentInput[];
}

export async function insertOrder(input: InsertOrderInput): Promise<void> {
  const saleChannel = input.saleChannel ?? "online";
  const status = input.status ?? "pending";
  const paymentStatus = input.paymentStatus ?? "unpaid";

  if (!input.shipments.length) {
    throw new Error("Order requires at least one shipment.");
  }

  await db.transaction(async (tx) => {
    const [result] = await tx.insert(orders).values({
      order_ref: input.orderRef,
      customer_id: input.customerId ?? null,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      customer_email: input.customerEmail,
      division: input.division,
      district: input.district,
      upazila: input.upazila,
      customer_address: input.customerAddress,
      order_note: input.orderNote ?? null,
      subtotal: input.subtotal,
      delivery_charge: input.deliveryCharge,
      total: input.total,
      status,
      payment_status: paymentStatus,
      paid_at: input.paidAt ?? null,
      payment_note: input.paymentNote ?? null,
      sale_channel: saleChannel,
      recorded_by: input.recordedBy ?? null,
    });

    const orderId = (result as { insertId: number }).insertId;

    for (const shipment of input.shipments) {
      const [shipResult] = await tx.insert(order_shipments).values({
        order_id: orderId,
        store_id: shipment.storeId,
        shipment_index: shipment.shipmentIndex,
        status: shipment.status ?? status,
        subtotal: shipment.subtotal,
        delivery_charge: shipment.deliveryCharge,
        commission_rate_bps_snapshot: shipment.commissionRateBps,
        commission_base: shipment.commissionBase,
        platform_share: shipment.platformShare,
        manager_net: shipment.managerNet,
        sale_channel: shipment.saleChannel ?? saleChannel,
        attempted_by: shipment.attemptedBy ?? null,
      });
      const shipmentId = (shipResult as { insertId: number }).insertId;

      if (shipment.lines.length > 0) {
        await tx.insert(order_lines).values(
          shipment.lines.map((l) => ({
            order_id: orderId,
            shipment_id: shipmentId,
            product_id: l.productId,
            product_name: l.productName,
            variant_label: l.variantLabel,
            unit_price: l.unitPrice,
            qty: l.qty,
          })),
        );
      }

      for (const line of shipment.lines) {
        const [variant] = await tx
          .select({ id: product_variants.id, stock_qty: product_variants.stock_qty })
          .from(product_variants)
          .where(
            and(
              eq(product_variants.product_id, line.productId),
              eq(product_variants.label, line.variantLabel),
            ),
          )
          .limit(1);

        if (variant && variant.stock_qty !== null) {
          const newQty = Math.max(0, variant.stock_qty - line.qty);
          const updateData: Record<string, unknown> = { stock_qty: newQty };
          if (newQty === 0) updateData.is_available = false;
          await tx
            .update(product_variants)
            .set(updateData)
            .where(eq(product_variants.id, variant.id));
        }
      }
    }
  });
}

export async function listShipmentsForOrder(orderId: number): Promise<OrderShipment[]> {
  return db
    .select()
    .from(order_shipments)
    .where(eq(order_shipments.order_id, orderId))
    .orderBy(asc(order_shipments.shipment_index));
}

export async function getShipmentById(id: number): Promise<OrderShipment | null> {
  const [row] = await db
    .select()
    .from(order_shipments)
    .where(eq(order_shipments.id, id))
    .limit(1);
  return row ?? null;
}

export async function listShipmentsForStore(
  storeId: number,
  opts?: { limit?: number },
): Promise<OrderShipment[]> {
  return db
    .select()
    .from(order_shipments)
    .where(eq(order_shipments.store_id, storeId))
    .orderBy(desc(order_shipments.created_at))
    .limit(opts?.limit ?? 100);
}

export type ShipmentListRow = OrderShipment & {
  order_ref: string;
  customer_name: string;
  customer_phone: string;
  district: string;
  shipment_count: number;
};

/** Store-scoped shipment list with parent order fields (manager/staff online). */
export async function listShipmentsWithOrderForStore(
  storeId: number,
  opts?: { status?: OrderStatus; limit?: number; offset?: number },
): Promise<ShipmentListRow[]> {
  const conditions = [eq(order_shipments.store_id, storeId)];
  if (opts?.status) conditions.push(eq(order_shipments.status, opts.status));

  const rows = await db
    .select({
      shipment: order_shipments,
      order_ref: orders.order_ref,
      customer_name: orders.customer_name,
      customer_phone: orders.customer_phone,
      district: orders.district,
    })
    .from(order_shipments)
    .innerJoin(orders, eq(order_shipments.order_id, orders.id))
    .where(and(...conditions))
    .orderBy(desc(order_shipments.created_at))
    .limit(opts?.limit ?? 50)
    .offset(opts?.offset ?? 0);

  if (rows.length === 0) return [];

  const orderIds = [...new Set(rows.map((r) => r.shipment.order_id))];
  const countRows = await db
    .select({
      order_id: order_shipments.order_id,
      total: count(),
    })
    .from(order_shipments)
    .where(inArray(order_shipments.order_id, orderIds))
    .groupBy(order_shipments.order_id);
  const countMap = new Map(countRows.map((r) => [r.order_id, r.total]));

  return rows.map((r) => ({
    ...r.shipment,
    order_ref: r.order_ref,
    customer_name: r.customer_name,
    customer_phone: r.customer_phone,
    district: r.district,
    shipment_count: countMap.get(r.shipment.order_id) ?? 1,
  }));
}

export async function getOrderRefById(orderId: number): Promise<string | null> {
  const [row] = await db
    .select({ order_ref: orders.order_ref })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  return row?.order_ref ?? null;
}

export async function updateShipmentStatusRow(
  shipmentId: number,
  status: OrderStatus,
  statusUpdatedBy?: number | null,
): Promise<boolean> {
  const [result] = await db
    .update(order_shipments)
    .set({
      status,
      status_updated_by: statusUpdatedBy ?? null,
      updated_at: new Date(),
    })
    .where(eq(order_shipments.id, shipmentId));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export async function setParentOrderStatus(
  orderId: number,
  status: OrderStatus,
  statusUpdatedBy?: number | null,
): Promise<boolean> {
  const updateValues: Record<string, unknown> = {
    status,
    updated_at: new Date(),
  };
  if (statusUpdatedBy !== undefined) {
    updateValues.status_updated_by = statusUpdatedBy;
  }
  const [result] = await db
    .update(orders)
    .set(updateValues)
    .where(eq(orders.id, orderId));
  return (result as { affectedRows: number }).affectedRows > 0;
}

/* ─── Get order by ref (admin — full details) ────────────────────── */
export async function getOrderByRef(ref: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.order_ref, ref))
    .limit(1);

  if (!order) return null;

  const [lines, shipments] = await Promise.all([
    db.select().from(order_lines).where(eq(order_lines.order_id, order.id)),
    listShipmentsForOrder(order.id),
  ]);

  return { ...order, lines, shipments };
}

/* ─── Get order for customer tracking (ref + phone double-verify) ── */
export async function getOrderByRefAndPhone(ref: string, phone: string) {
  const last10 = bdPhoneLast10(phone);
  if (!last10) return null;

  // Look up by ref first (unique), then verify phone via last-10 BD match so
  // +880 / 880 / 01 / bare-1 forms all resolve against legacy denormalised rows.
  const [order] = await db
    .select({
      order_ref: orders.order_ref,
      status: orders.status,
      district: orders.district,
      division: orders.division,
      upazila: orders.upazila,
      created_at: orders.created_at,
      id: orders.id,
      customer_phone: orders.customer_phone,
    })
    .from(orders)
    .where(eq(orders.order_ref, ref))
    .limit(1);

  if (!order || !phonesMatch(order.customer_phone, phone)) return null;

  const [lines, shipments] = await Promise.all([
    db
      .select({
        product_name: order_lines.product_name,
        variant_label: order_lines.variant_label,
        qty: order_lines.qty,
        shipment_id: order_lines.shipment_id,
      })
      .from(order_lines)
      .where(eq(order_lines.order_id, order.id)),
    listShipmentsForOrder(order.id),
  ]);

  // Customer-safe shipment view — indexes + status only (no store ids).
  const publicShipments = shipments.map((s) => ({
    shipmentIndex: s.shipment_index,
    status: s.status,
  }));

  const { customer_phone: _phone, ...safe } = order;
  return {
    ...safe,
    status: customerFacingOrderStatus(
      order.status,
      shipments.map((s) => s.status),
    ),
    lines,
    shipmentCount: shipments.length,
    shipments: publicShipments,
  };
}

/* ─── Update order status (and optionally admin note) ───────────── */
export async function updateOrderStatus(
  ref: string,
  status: OrderStatus,
  adminNote?: string,
  statusUpdatedBy?: number | null,
): Promise<boolean> {
  // Fetch current status before update (for cancel stock restoration)
  const currentOrder = await getOrderByRef(ref);
  if (!currentOrder) return false;

  const updateValues: Record<string, unknown> = { status };
  if (adminNote !== undefined) updateValues.admin_note = adminNote;
  if (statusUpdatedBy !== undefined) updateValues.status_updated_by = statusUpdatedBy;

  const [result] = await db
    .update(orders)
    .set(updateValues)
    .where(eq(orders.order_ref, ref));

  const updated = (result as { affectedRows: number }).affectedRows > 0;

  // Restore stock when an order is cancelled (and was not already cancelled)
  if (updated && status === "cancelled" && currentOrder.status !== "cancelled") {
    for (const line of currentOrder.lines) {
      const [variant] = await db
        .select({ id: product_variants.id, stock_qty: product_variants.stock_qty })
        .from(product_variants)
        .where(
          and(
            eq(product_variants.product_id, line.product_id),
            eq(product_variants.label, line.variant_label),
          ),
        )
        .limit(1);

      if (variant && variant.stock_qty !== null) {
        const restoredQty = variant.stock_qty + line.qty;
        await db
          .update(product_variants)
          .set({
            stock_qty: restoredQty,
            is_available: restoredQty > 0 ? true : undefined,
          })
          .where(eq(product_variants.id, variant.id));
      }
    }
  }

  return updated;
}

/* ─── Save receipt_id from img.sylotea.com ───────────────────────── */
export async function saveOrderReceiptId(
  ref: string,
  receiptId: string,
): Promise<boolean> {
  const [result] = await db
    .update(orders)
    .set({ receipt_id: receiptId })
    .where(eq(orders.order_ref, ref));

  return (result as { affectedRows: number }).affectedRows > 0;
}

/* ─── Save invoice_id (auto-generated PDF) ───────────────────────── */
export async function saveOrderInvoiceId(
  ref: string,
  invoiceId: string,
): Promise<boolean> {
  const [result] = await db
    .update(orders)
    .set({ invoice_id: invoiceId })
    .where(eq(orders.order_ref, ref));

  return (result as { affectedRows: number }).affectedRows > 0;
}

/* ─── Mark order paid + save payment details ─────────────────────── */
export async function markOrderPaid(
  ref: string,
  receiptId: string,
  paymentNote?: string,
): Promise<boolean> {
  const [result] = await db
    .update(orders)
    .set({
      receipt_id: receiptId,
      payment_status: "paid",
      paid_at: new Date(),
      payment_note: paymentNote ?? null,
    })
    .where(eq(orders.order_ref, ref));

  return (result as { affectedRows: number }).affectedRows > 0;
}

/* ─── Unpaid order count (for admin dashboard) ───────────────────── */
/** Unpaid COD count — online channel only (offline sales are recorded as paid). */
export async function getUnpaidOrderCount(): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(orders)
    .where(
      and(eq(orders.payment_status, "unpaid"), eq(orders.sale_channel, "online")),
    );
  return row?.total ?? 0;
}

/* ─── List orders with optional status/payment filter + pagination ─ */
export interface ListOrdersOptions {
  status?: OrderStatus;
  paymentStatus?: "unpaid" | "paid";
  /** Defaults to all channels when omitted. */
  saleChannel?: SaleChannel;
  /** Match order_ref, phone, or customer name (partial, case-insensitive). */
  q?: string;
  /** Inclusive start day YYYY-MM-DD (BD wall clock). */
  fromDate?: string;
  /** Inclusive end day YYYY-MM-DD (BD wall clock). */
  toDate?: string;
  page?: number;
  pageSize?: number;
}

/** Customer account: own parent orders only (no store ids). */
export async function listOrdersForCustomer(
  customerId: number,
  opts?: { limit?: number },
) {
  const rows = await db
    .select({
      id: orders.id,
      order_ref: orders.order_ref,
      status: orders.status,
      subtotal: orders.subtotal,
      delivery_charge: orders.delivery_charge,
      total: orders.total,
      created_at: orders.created_at,
    })
    .from(orders)
    .where(eq(orders.customer_id, customerId))
    .orderBy(desc(orders.created_at))
    .limit(opts?.limit ?? 50);

  if (rows.length === 0) return rows;

  const shipmentRows = await db
    .select({
      order_id: order_shipments.order_id,
      status: order_shipments.status,
    })
    .from(order_shipments)
    .where(
      inArray(
        order_shipments.order_id,
        rows.map((r) => r.id),
      ),
    );

  const byOrder = new Map<number, OrderStatus[]>();
  for (const s of shipmentRows) {
    const list = byOrder.get(s.order_id) ?? [];
    list.push(s.status);
    byOrder.set(s.order_id, list);
  }

  return rows.map((r) => ({
    ...r,
    status: customerFacingOrderStatus(r.status, byOrder.get(r.id) ?? []),
  }));
}

export async function getOrderForCustomer(
  customerId: number,
  orderRef: string,
) {
  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(eq(orders.customer_id, customerId), eq(orders.order_ref, orderRef)),
    )
    .limit(1);
  if (!order) return null;
  const [lines, shipments] = await Promise.all([
    db.select().from(order_lines).where(eq(order_lines.order_id, order.id)),
    listShipmentsForOrder(order.id),
  ]);
  return {
    ...order,
    status: customerFacingOrderStatus(
      order.status,
      shipments.map((s) => s.status),
    ),
    lines,
    shipments: shipments.map((s) => ({
      id: s.id,
      shipmentIndex: s.shipment_index,
      status: s.status,
      subtotal: s.subtotal,
      deliveryCharge: s.delivery_charge,
    })),
  };
}

export async function listOrders(opts: ListOrdersOptions = {}) {
  const {
    status,
    paymentStatus,
    saleChannel,
    q,
    fromDate,
    toDate,
    page = 1,
    pageSize = 25,
  } = opts;
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (status) conditions.push(eq(orders.status, status));
  if (paymentStatus) conditions.push(eq(orders.payment_status, paymentStatus));
  if (saleChannel) conditions.push(eq(orders.sale_channel, saleChannel));
  const trimmedQ = q?.trim();
  if (trimmedQ) {
    const pattern = `%${trimmedQ}%`;
    const phoneLast10 = bdPhoneLast10(trimmedQ);
    const phonePredicates = phoneLast10
      ? [
          like(orders.customer_phone, pattern),
          sqlPhoneMatchesLast10(orders.customer_phone, phoneLast10),
        ]
      : [like(orders.customer_phone, pattern)];
    conditions.push(
      or(
        like(orders.order_ref, pattern),
        ...phonePredicates,
        like(orders.customer_name, pattern),
      )!,
    );
  }
  // DATETIME is timezone-naive BD wall clock — compare as SQL strings.
  if (fromDate) {
    conditions.push(sql`${orders.created_at} >= ${`${fromDate} 00:00:00`}`);
  }
  if (toDate) {
    // Inclusive end-of-day via exclusive next-midnight bound
    const [y, m, d] = toDate.split("-").map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1));
    const nextYmd = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
    conditions.push(sql`${orders.created_at} < ${`${nextYmd} 00:00:00`}`);
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: orders.id,
      order_ref: orders.order_ref,
      customer_name: orders.customer_name,
      customer_phone: orders.customer_phone,
      total: orders.total,
      status: orders.status,
      payment_status: orders.payment_status,
      sale_channel: orders.sale_channel,
      invoice_id: orders.invoice_id,
      created_at: orders.created_at,
    })
    .from(orders)
    .where(whereClause)
    .orderBy(desc(orders.created_at))
    .limit(pageSize)
    .offset(offset);

  const [countRow] = await db
    .select({ total: count() })
    .from(orders)
    .where(whereClause);

  return { rows, total: countRow?.total ?? 0 };
}

/* ─── Dashboard stats ─────────────────────────────────────────────── */

/** Business timezone — matches admin date formatting (en-BD / Asia/Dhaka). */
const BD_TZ = "Asia/Dhaka";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Calendar parts for a Date in the given IANA timezone. */
function zonedYmd(
  date: Date,
  timeZone: string,
): { year: number; month: number; day: number; weekday: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: get("weekday"),
  };
}

/**
 * MySQL `datetime` is timezone-naive. BD hosting stores wall-clock Asia/Dhaka
 * via CURRENT_TIMESTAMP. Compare against Dhaka midnights as SQL strings so
 * Node's process TZ (often UTC on cPanel) cannot shift "today".
 */
function startOfBdDaySql(date = new Date()): string {
  const { year, month, day } = zonedYmd(date, BD_TZ);
  return `${year}-${pad2(month)}-${pad2(day)} 00:00:00`;
}

/** Sunday-start week in Asia/Dhaka (same convention as Date#getDay()). */
function startOfBdWeekSql(date = new Date()): string {
  const { year, month, day, weekday } = zonedYmd(date, BD_TZ);
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    weekday,
  );
  // Noon UTC on that Dhaka calendar day — avoids any DST edge (BD has none).
  const noon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  noon.setUTCDate(noon.getUTCDate() - Math.max(0, weekdayIndex));
  return `${noon.getUTCFullYear()}-${pad2(noon.getUTCMonth() + 1)}-${pad2(noon.getUTCDate())} 00:00:00`;
}

function startOfBdMonthSql(date = new Date()): string {
  const { year, month } = zonedYmd(date, BD_TZ);
  return `${year}-${pad2(month)}-01 00:00:00`;
}

/** Compare timezone-naive MySQL DATETIME to a Dhaka wall-clock SQL string. */
function createdAtOnOrAfter(sinceSql: string) {
  return sql`${orders.created_at} >= ${sinceSql}`;
}

async function sumOrderTotalsSince(
  sinceSql: string,
  channel?: SaleChannel,
): Promise<number> {
  const conditions = [
    createdAtOnOrAfter(sinceSql),
    ne(orders.status, "cancelled"),
  ];
  if (channel) conditions.push(eq(orders.sale_channel, channel));
  const [row] = await db
    .select({ total: sum(orders.total) })
    .from(orders)
    .where(and(...conditions));
  return Number(row?.total ?? 0);
}

async function countOrdersSince(sinceSql: string, channel?: SaleChannel) {
  const conditions = [createdAtOnOrAfter(sinceSql)];
  if (channel) conditions.push(eq(orders.sale_channel, channel));
  const [row] = await db
    .select({ total: count() })
    .from(orders)
    .where(and(...conditions));
  return row?.total ?? 0;
}

export async function getOrderStats() {
  const startOfDay = startOfBdDaySql();
  const startOfWeek = startOfBdWeekSql();
  const startOfMonth = startOfBdMonthSql();

  const [
    onlineToday,
    onlineWeek,
    onlineMonth,
    onlineTodayRevenue,
    onlineWeekRevenue,
    onlineMonthRevenue,
    offlineToday,
    offlineWeek,
    offlineMonth,
    offlineTodayRevenue,
    offlineWeekRevenue,
    offlineMonthRevenue,
    combinedToday,
    combinedWeek,
    combinedMonth,
    combinedTodayRevenue,
    combinedWeekRevenue,
    combinedMonthRevenue,
    statusCounts,
    recentOrders,
  ] = await Promise.all([
    countOrdersSince(startOfDay, "online"),
    countOrdersSince(startOfWeek, "online"),
    countOrdersSince(startOfMonth, "online"),
    sumOrderTotalsSince(startOfDay, "online"),
    sumOrderTotalsSince(startOfWeek, "online"),
    sumOrderTotalsSince(startOfMonth, "online"),
    countOrdersSince(startOfDay, "offline"),
    countOrdersSince(startOfWeek, "offline"),
    countOrdersSince(startOfMonth, "offline"),
    sumOrderTotalsSince(startOfDay, "offline"),
    sumOrderTotalsSince(startOfWeek, "offline"),
    sumOrderTotalsSince(startOfMonth, "offline"),
    countOrdersSince(startOfDay),
    countOrdersSince(startOfWeek),
    countOrdersSince(startOfMonth),
    sumOrderTotalsSince(startOfDay),
    sumOrderTotalsSince(startOfWeek),
    sumOrderTotalsSince(startOfMonth),
    db
      .select({ status: orders.status, total: count() })
      .from(orders)
      .where(eq(orders.sale_channel, "online"))
      .groupBy(orders.status),
    db
      .select({
        order_ref: orders.order_ref,
        customer_name: orders.customer_name,
        customer_phone: orders.customer_phone,
        total: orders.total,
        status: orders.status,
        sale_channel: orders.sale_channel,
        created_at: orders.created_at,
      })
      .from(orders)
      .orderBy(desc(orders.created_at))
      .limit(10),
  ]);

  return {
    combined: {
      today: combinedToday,
      week: combinedWeek,
      month: combinedMonth,
      todayRevenue: combinedTodayRevenue,
      weekRevenue: combinedWeekRevenue,
      monthRevenue: combinedMonthRevenue,
    },
    online: {
      today: onlineToday,
      week: onlineWeek,
      month: onlineMonth,
      todayRevenue: onlineTodayRevenue,
      weekRevenue: onlineWeekRevenue,
      monthRevenue: onlineMonthRevenue,
    },
    offline: {
      today: offlineToday,
      week: offlineWeek,
      month: offlineMonth,
      todayRevenue: offlineTodayRevenue,
      weekRevenue: offlineWeekRevenue,
      monthRevenue: offlineMonthRevenue,
    },
    byStatus: statusCounts,
    recent: recentOrders,
  };
}
