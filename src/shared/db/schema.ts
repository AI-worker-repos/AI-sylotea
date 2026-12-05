import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  datetime,
  mysqlEnum,
  json,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

/* ─── categories ─────────────────────────────────────────────────── */
export const categories = mysqlTable(
  "categories",
  {
    id: int("id").autoincrement().primaryKey(),
    slug: varchar("slug", { length: 100 }).notNull().unique(),
    label: varchar("label", { length: 100 }).notNull(),
    emoji: varchar("emoji", { length: 10 }).notNull().default(""),
    description: text("description"),
    image_url: varchar("image_url", { length: 500 }).notNull().default(""),
    /** path returned by img.sylotea.com/upload.php — null for legacy images */
    image_path: varchar("image_path", { length: 500 }),
    sort_order: int("sort_order").notNull().default(0),
    is_active: boolean("is_active").notNull().default(true),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    index("idx_categories_active").on(t.is_active),
    index("idx_categories_sort").on(t.sort_order),
  ],
);

export type Category = typeof categories.$inferSelect;

/* ─── stores ─────────────────────────────────────────────────────── */
export const STORE_TYPES = ["online", "offline", "both"] as const;
export type StoreType = (typeof STORE_TYPES)[number];

export const stores = mysqlTable(
  "stores",
  {
    id: int("id").autoincrement().primaryKey(),
    /** Internal name. Never shown on the storefront. */
    name: varchar("name", { length: 100 }).notNull(),
    store_type: mysqlEnum("store_type", ["online", "offline", "both"]).notNull(),
    /** The manager account for this store. Null until one is assigned. */
    manager_user_id: int("manager_user_id"),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [uniqueIndex("uq_stores_manager").on(t.manager_user_id)],
);

export type Store = typeof stores.$inferSelect;

/* ─── products ───────────────────────────────────────────────────── */
export const PUBLISH_STATES = [
  "draft",
  "pending_publish",
  "rejected_publish",
  "live",
  "edit_pending",
  "suspended",
] as const;
export type PublishState = (typeof PUBLISH_STATES)[number];

export const products = mysqlTable(
  "products",
  {
    id: int("id").autoincrement().primaryKey(),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    name: varchar("name", { length: 200 }).notNull(),
    description: text("description"),
    category_slug: varchar("category_slug", { length: 100 }).notNull(),
    /** Full URL (img.sylotea.com) or legacy relative path (/img/…) */
    image_url: varchar("image_url", { length: 500 }).notNull(),
    /** path returned by img.sylotea.com/upload.php — null for legacy images */
    image_path: varchar("image_path", { length: 500 }),
    /** Compat mirror of publish_state === 'live'. Writers keep both in sync. */
    is_active: boolean("is_active").notNull().default(true),
    is_featured: boolean("is_featured").notNull().default(false),
    sort_order: int("sort_order").notNull().default(0),
    /** Internal owner. Omitted from every storefront query. */
    owner_store_id: int("owner_store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "restrict" }),
    publish_state: mysqlEnum("publish_state", [
      "draft",
      "pending_publish",
      "rejected_publish",
      "live",
      "edit_pending",
      "suspended",
    ])
      .notNull()
      .default("draft"),
    /** Last admin-approved product+variants payload for withdraw restore. */
    last_approved_snapshot: json("last_approved_snapshot").$type<Record<
      string,
      unknown
    > | null>(),
    rejection_reason: text("rejection_reason"),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    index("idx_products_category").on(t.category_slug),
    index("idx_products_active").on(t.is_active),
    index("idx_products_featured").on(t.is_featured),
    index("idx_products_owner_store").on(t.owner_store_id),
    index("idx_products_publish_state").on(t.publish_state),
  ],
);

export type Product = typeof products.$inferSelect;

/* ─── product_variants ───────────────────────────────────────────── */
export const product_variants = mysqlTable(
  "product_variants",
  {
    id: int("id").autoincrement().primaryKey(),
    product_id: int("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    label: varchar("label", { length: 50 }).notNull(),
    price: int("price").notNull(),
    sort_order: int("sort_order").notNull().default(0),
    /** false = out of stock regardless of qty */
    is_available: boolean("is_available").notNull().default(true),
    /** null = uncounted (always in stock, no deduction); 0 = out of stock counted */
    stock_qty: int("stock_qty"),
  },
  (t) => [
    uniqueIndex("uq_variant_product_label").on(t.product_id, t.label),
    index("idx_variants_product_id").on(t.product_id),
  ],
);

export type ProductVariant = typeof product_variants.$inferSelect;

/* ─── customers (guest / registered) ─────────────────────────────── */
export const customers = mysqlTable(
  "customers",
  {
    id: int("id").autoincrement().primaryKey(),
    /** Normalised BD mobile 01XXXXXXXXX — guest identity key. */
    phone: varchar("phone", { length: 20 }).notNull().unique(),
    email: varchar("email", { length: 200 }),
    name: varchar("name", { length: 100 }).notNull(),
    /** Null while guest; set on register. */
    password_hash: varchar("password_hash", { length: 255 }),
    is_guest: boolean("is_guest").notNull().default(true),
    /** Reserved for OTP — unused in Run 4. */
    phone_verified_at: datetime("phone_verified_at"),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [index("idx_customers_email").on(t.email)],
);

export type Customer = typeof customers.$inferSelect;

/* ─── orders ─────────────────────────────────────────────────────── */
export const orders = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    order_ref: varchar("order_ref", { length: 20 }).notNull().unique(),
    customer_id: int("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    customer_name: varchar("customer_name", { length: 100 }).notNull(),
    customer_phone: varchar("customer_phone", { length: 20 }).notNull(),
    customer_email: varchar("customer_email", { length: 200 }).notNull(),
    division: varchar("division", { length: 100 }).notNull(),
    district: varchar("district", { length: 100 }).notNull(),
    upazila: varchar("upazila", { length: 100 }).notNull(),
    customer_address: text("customer_address").notNull(),
    order_note: text("order_note"),
    subtotal: int("subtotal").notNull(),
    delivery_charge: int("delivery_charge").notNull(),
    total: int("total").notNull(),
    status: mysqlEnum("status", [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ])
      .notNull()
      .default("pending"),
    receipt_id: varchar("receipt_id", { length: 200 }),
    /** Private file id for the auto-generated COD invoice PDF */
    invoice_id: varchar("invoice_id", { length: 200 }),
    /** unpaid = COD not yet collected; paid = admin confirmed receipt */
    payment_status: mysqlEnum("payment_status", ["unpaid", "paid"])
      .notNull()
      .default("unpaid"),
    /** Set when admin marks the order as paid */
    paid_at: datetime("paid_at"),
    /** Short human note about how payment was collected (cash, bKash…) */
    payment_note: varchar("payment_note", { length: 200 }),
    admin_note: text("admin_note"),
    /** online = website COD; offline = in-store sale recorded by admin */
    sale_channel: mysqlEnum("sale_channel", ["online", "offline"])
      .notNull()
      .default("online"),
    /** Admin user who recorded an offline sale (null for online checkout) */
    recorded_by: int("recorded_by"),
    /** Admin user who last updated order status */
    status_updated_by: int("status_updated_by"),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    index("idx_orders_status").on(t.status),
    index("idx_orders_created_at").on(t.created_at),
    index("idx_orders_customer_phone").on(t.customer_phone),
    index("idx_orders_sale_channel").on(t.sale_channel),
    index("idx_orders_customer_id").on(t.customer_id),
  ],
);

export type Order = typeof orders.$inferSelect;
export type OrderStatus = Order["status"];
export type SaleChannel = Order["sale_channel"];
export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];
export const SALE_CHANNELS: SaleChannel[] = ["online", "offline"];

/* ─── order_shipments (sub-orders per store) ─────────────────────── */
export const order_shipments = mysqlTable(
  "order_shipments",
  {
    id: int("id").autoincrement().primaryKey(),
    order_id: int("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** Internal owner. Never shown on customer surfaces. */
    store_id: int("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "restrict" }),
    /** 1-based index for customer "Shipment N of M". */
    shipment_index: int("shipment_index").notNull(),
    status: mysqlEnum("status", [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ])
      .notNull()
      .default("pending"),
    subtotal: int("subtotal").notNull(),
    delivery_charge: int("delivery_charge").notNull().default(0),
    commission_rate_bps_snapshot: int("commission_rate_bps_snapshot").notNull().default(0),
    commission_base: int("commission_base").notNull().default(0),
    platform_share: int("platform_share").notNull().default(0),
    manager_net: int("manager_net").notNull().default(0),
    sale_channel: mysqlEnum("sale_channel", ["online", "offline"])
      .notNull()
      .default("online"),
    attempted_by: int("attempted_by"),
    status_updated_by: int("status_updated_by"),
    /** NULL = unsettled platform commission debt (Run 5). */
    commission_settled_at: datetime("commission_settled_at"),
    commission_settled_by: int("commission_settled_by"),
    settlement_note: varchar("settlement_note", { length: 500 }),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("uq_order_shipment_index").on(t.order_id, t.shipment_index),
    index("idx_shipments_order").on(t.order_id),
    index("idx_shipments_store_status").on(t.store_id, t.status),
    index("idx_shipments_settlement").on(t.status, t.commission_settled_at),
  ],
);

export type OrderShipment = typeof order_shipments.$inferSelect;

/* ─── order_lines ────────────────────────────────────────────────── */
export const order_lines = mysqlTable(
  "order_lines",
  {
    id: int("id").autoincrement().primaryKey(),
    order_id: int("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    shipment_id: int("shipment_id")
      .notNull()
      .references(() => order_shipments.id, { onDelete: "cascade" }),
    product_id: int("product_id").notNull(),
    product_name: varchar("product_name", { length: 200 }).notNull(),
    variant_label: varchar("variant_label", { length: 50 }).notNull(),
    unit_price: int("unit_price").notNull(),
    qty: int("qty").notNull(),
  },
  (t) => [index("idx_order_lines_shipment").on(t.shipment_id)],
);

export type OrderLine = typeof order_lines.$inferSelect;

/* ─── return_requests ────────────────────────────────────────────── */
export const RETURN_STATUSES = [
  "requested",
  "manager_approved",
  "manager_rejected",
  "refunded",
  "disputed",
  "admin_resolved",
] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

export const RETURN_REASONS = [
  "damaged",
  "wrong_item",
  "not_received",
  "other",
] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];

export const return_requests = mysqlTable(
  "return_requests",
  {
    id: int("id").autoincrement().primaryKey(),
    order_id: int("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    shipment_id: int("shipment_id")
      .notNull()
      .references(() => order_shipments.id, { onDelete: "cascade" }),
    customer_id: int("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    status: mysqlEnum("status", [
      "requested",
      "manager_approved",
      "manager_rejected",
      "refunded",
      "disputed",
      "admin_resolved",
    ])
      .notNull()
      .default("requested"),
    reason: varchar("reason", { length: 40 }).notNull(),
    customer_note: text("customer_note"),
    requested_amount_bdt: int("requested_amount_bdt").notNull(),
    approved_amount_bdt: int("approved_amount_bdt"),
    platform_share_reversed: int("platform_share_reversed").notNull().default(0),
    manager_net_reversed: int("manager_net_reversed").notNull().default(0),
    refunded_at: datetime("refunded_at"),
    decided_by: int("decided_by"),
    decided_at: datetime("decided_at"),
    decision_note: text("decision_note"),
    dispute_opened_by: mysqlEnum("dispute_opened_by", [
      "customer",
      "manager",
      "admin",
    ]),
    dispute_note: text("dispute_note"),
    admin_resolution_note: text("admin_resolution_note"),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    index("idx_returns_shipment").on(t.shipment_id),
    index("idx_returns_customer_status").on(t.customer_id, t.status),
    index("idx_returns_status").on(t.status),
    index("idx_returns_order").on(t.order_id),
  ],
);

export type ReturnRequest = typeof return_requests.$inferSelect;

/* ─── store_delivery_rates ───────────────────────────────────────── */
export const DELIVERY_ZONES = [
  "sylhet-city",
  "sylhet-division",
  "dhaka",
  "chittagong",
  "standard",
] as const;
export type DbDeliveryZone = (typeof DELIVERY_ZONES)[number];

export const store_delivery_rates = mysqlTable(
  "store_delivery_rates",
  {
    id: int("id").autoincrement().primaryKey(),
    store_id: int("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "restrict" }),
    zone: mysqlEnum("zone", [
      "sylhet-city",
      "sylhet-division",
      "dhaka",
      "chittagong",
      "standard",
    ]).notNull(),
    charge_bdt: int("charge_bdt").notNull().default(0),
    /** 0 = no free delivery; applies to this store's merchandise subtotal only. */
    free_delivery_threshold_bdt: int("free_delivery_threshold_bdt").notNull().default(0),
  },
  (t) => [uniqueIndex("uq_store_zone").on(t.store_id, t.zone)],
);

export type StoreDeliveryRate = typeof store_delivery_rates.$inferSelect;

/* ─── admin_users ────────────────────────────────────────────────── */
export const ADMIN_ROLES = ["admin", "manager", "staff"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const admin_users = mysqlTable(
  "admin_users",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    username: varchar("username", { length: 50 }).notNull().unique(),
    password_hash: varchar("password_hash", { length: 255 }).notNull(),
    role: mysqlEnum("role", ["admin", "manager", "staff"]).notNull().default("staff"),
    /** Null for platform admins. Required for managers and staff. */
    store_id: int("store_id").references(() => stores.id, { onDelete: "restrict" }),
    is_active: boolean("is_active").notNull().default(true),
    /** Staff per-user grant for online shipment visibility (locked §13.11). */
    can_manage_online_orders: boolean("can_manage_online_orders").notNull().default(false),
    created_by: int("created_by"),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updated_at: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    index("idx_admin_users_role").on(t.role),
    index("idx_admin_users_active").on(t.is_active),
    index("idx_admin_users_store").on(t.store_id),
  ],
);

export type AdminUser = typeof admin_users.$inferSelect;

/* ─── catalog_change_requests ────────────────────────────────────── */
export const CHANGE_REQUEST_ENTITIES = ["product", "category", "stock"] as const;
export type ChangeRequestEntity = (typeof CHANGE_REQUEST_ENTITIES)[number];
export const CHANGE_REQUEST_ACTIONS = ["create", "update", "delete"] as const;
export type ChangeRequestAction = (typeof CHANGE_REQUEST_ACTIONS)[number];
export const CHANGE_REQUEST_KINDS = [
  "legacy",
  "category_create",
  "category_update",
  "product_publish",
  "product_edit",
  "staff_product_suggestion",
  "staff_stock_update",
] as const;
export type ChangeRequestKind = (typeof CHANGE_REQUEST_KINDS)[number];
export const CHANGE_REQUEST_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "withdrawn",
] as const;
export type ChangeRequestStatus = (typeof CHANGE_REQUEST_STATUSES)[number];

export const catalog_change_requests = mysqlTable(
  "catalog_change_requests",
  {
    id: int("id").autoincrement().primaryKey(),
    entity: mysqlEnum("entity", ["product", "category", "stock"]).notNull(),
    action: mysqlEnum("action", ["create", "update", "delete"]).notNull(),
    kind: mysqlEnum("kind", [
      "legacy",
      "category_create",
      "category_update",
      "product_publish",
      "product_edit",
      "staff_product_suggestion",
      "staff_stock_update",
    ])
      .notNull()
      .default("legacy"),
    /** Null for create requests */
    target_id: int("target_id"),
    payload: text("payload").notNull(),
    /** Admin approve-with-edits payload; applied instead of payload when set. */
    approved_payload: text("approved_payload"),
    /** Staff suggestion that promoted this manager edit. */
    parent_request_id: int("parent_request_id"),
    status: mysqlEnum("status", ["pending", "approved", "rejected", "withdrawn"])
      .notNull()
      .default("pending"),
    requested_by: int("requested_by")
      .notNull()
      .references(() => admin_users.id),
    reviewed_by: int("reviewed_by"),
    review_note: text("review_note"),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    reviewed_at: datetime("reviewed_at"),
  },
  (t) => [
    index("idx_ccr_status").on(t.status),
    index("idx_ccr_entity_status").on(t.entity, t.status),
    index("idx_ccr_kind_status").on(t.kind, t.status),
    index("idx_ccr_requested_by").on(t.requested_by),
    index("idx_ccr_target").on(t.entity, t.target_id, t.status),
  ],
);

export type CatalogChangeRequest = typeof catalog_change_requests.$inferSelect;

/* ─── commission_rate_versions ───────────────────────────────────── */
export const COMMISSION_CHANNELS = ["online", "offline"] as const;
export type CommissionChannel = (typeof COMMISSION_CHANNELS)[number];
export const COMMISSION_STATUSES = [
  "offered",
  "accepted",
  "rejected",
  "superseded",
] as const;
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export const commission_rate_versions = mysqlTable(
  "commission_rate_versions",
  {
    id: int("id").autoincrement().primaryKey(),
    store_id: int("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "restrict" }),
    channel: mysqlEnum("channel", ["online", "offline"]).notNull(),
    /** Basis points; 1500 = 15.00%. */
    rate_bps: int("rate_bps").notNull(),
    offered_by: int("offered_by")
      .notNull()
      .references(() => admin_users.id),
    offered_at: datetime("offered_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    responded_at: datetime("responded_at"),
    effective_from: datetime("effective_from"),
    status: mysqlEnum("status", ["offered", "accepted", "rejected", "superseded"])
      .notNull()
      .default("offered"),
    note: text("note"),
  },
  (t) => [
    index("idx_crv_store_channel_status").on(t.store_id, t.channel, t.status),
    index("idx_crv_status").on(t.status),
  ],
);

export type CommissionRateVersion = typeof commission_rate_versions.$inferSelect;

/* ─── role_permissions ───────────────────────────────────────────── */
export const role_permissions = mysqlTable(
  "role_permissions",
  {
    id: int("id").autoincrement().primaryKey(),
    role: mysqlEnum("role", ["admin", "manager", "staff"]).notNull(),
    permission: varchar("permission", { length: 64 }).notNull(),
  },
  (t) => [uniqueIndex("uq_role_permission").on(t.role, t.permission)],
);

export type RolePermission = typeof role_permissions.$inferSelect;

/* ─── audit_log (append-only) ────────────────────────────────────── */
export const AUDIT_STATUSES = ["success", "failed", "denied"] as const;
export type AuditStatus = (typeof AUDIT_STATUSES)[number];

export const audit_log = mysqlTable(
  "audit_log",
  {
    id: int("id").autoincrement().primaryKey(),
    created_at: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    actor_id: int("actor_id"),
    actor_role: varchar("actor_role", { length: 32 }).notNull(),
    actor_username: varchar("actor_username", { length: 50 }).notNull(),
    action: varchar("action", { length: 64 }).notNull(),
    entity_type: varchar("entity_type", { length: 64 }).notNull(),
    entity_id: varchar("entity_id", { length: 64 }),
    old_values: json("old_values").$type<Record<string, unknown> | null>(),
    new_values: json("new_values").$type<Record<string, unknown> | null>(),
    ip_address: varchar("ip_address", { length: 64 }),
    user_agent: varchar("user_agent", { length: 255 }),
    status: mysqlEnum("status", ["success", "failed", "denied"]).notNull(),
  },
  (t) => [
    index("idx_audit_created").on(t.created_at),
    index("idx_audit_entity").on(t.entity_type, t.entity_id),
    index("idx_audit_actor").on(t.actor_id),
  ],
);

export type AuditLogRow = typeof audit_log.$inferSelect;
