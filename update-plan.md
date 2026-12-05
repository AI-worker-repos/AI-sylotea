# Sylotea E-commerce Platform: Refined Requirements


## 1. Concept

A single-brand marketplace. Customers see one unified platform. Internally, every product is owned by an individual store manager who acts as an **affiliate seller** and pays the platform an agreed percentage of each completed sale. Ownership, tags and seller identity are never exposed to customers.

## 2. User Roles

| Role | Who | Created by |
|---|---|---|
| **Admin** | A group of platform owners and the dev/review team (multiple accounts) | Another admin (the first is seeded) |
| **Manager** | An individual store owner/affiliate | **Admin only**, with full details and credentials |
| **Staff** | Employees of one manager's store | That **manager** |
| **Customer** | Registered buyer | Self-signup |
| **Guest** | Auto-created buyer at checkout | System, from email/phone |

Roles and permissions are stored as data, so lower platform tiers (Support, Auditor) can be added later.

## 3. Manager Onboarding and Commission Agreements

1. The admin creates the manager account and assigns the **store type** (Online / Offline / Online+Offline).
2. The admin sends a **commission offer per channel**:
   - Online-only store: one online rate
   - Offline-only store: one offline rate
   - Online+Offline store: **two separate rates**, each offered and accepted independently
3. The manager **accepts or rejects** each offer. A channel's agreement is effective only after acceptance.
4. **A manager cannot publish products or sell on a channel until that channel's offer is accepted.**
5. Either side can propose a **new rate** for a channel later. It takes effect only when both agree, using the same offer/accept flow.

**Rate versioning**
- Stored as dated versions: `manager_id, channel, rate_%, offered_by, offered_at, accepted_at, effective_from, status (offered / accepted / rejected / superseded)`.
- Each sub-order **stores a snapshot of its channel's rate** when placed. A rate change never alters earlier orders. New orders use the new rate.
- Old agreement versions are never edited or deleted.

**Commission calculation**
- Counted on **completed orders only**, online and offline.
- Base = item sale amount **net of discounts**. **Delivery charges are excluded.**
- Platform share = base × snapshot rate. Manager net = base − platform share.
- A refund reverses the platform share proportionally.

## 4. Permission Matrix

| Capability | Admin | Manager | Staff |
|---|---|---|---|
| Create/edit/deactivate managers | ✅ | ❌ | ❌ |
| Set commission offers (per channel) | ✅ | Accept/reject, propose changes | ❌ |
| Create/manage staff and their permissions | ✅ | ✅ (own store) | ❌ |
| Create/edit categories | ✅ (only role) | Request only | ❌ |
| Approve/reject category requests | ✅ | ❌ | ❌ |
| Create product | ✅ | ✅ (draft, then submit) | ❌ |
| **Approve/reject first-time publish** | ✅ | ❌ | ❌ |
| **Approve/reject any edit to a product** | ✅ | ❌ | ❌ |
| **Withdraw own pending edit** | n/a | ✅ | ❌ |
| Edit any product directly (logged) | ✅ | ❌ (via approval flow) | ❌ |
| Update stock | ✅ | ✅ (direct) | Request, **needs manager approval** |
| Suggest product edits | n/a | n/a | ✅ (goes to manager first) |
| Approve staff stock requests and suggestions | n/a | ✅ | ❌ |
| Set store delivery charge | ❌ | ✅ (own store) | ❌ |
| Make offline sales | n/a | ✅ | ✅ |
| View/manage online orders | ✅ (all) | ✅ (own products only) | Only if manager grants |
| View customer contact details | ✅ | ✅ | Only with the online-order grant |
| Handle returns/refunds | Views logs | ✅ (own orders) | ❌ |
| Resolve disputes | ✅ (final) | Participates | ❌ |
| Analytics | ✅ (platform-wide) | ✅ (own store) | ❌ never |
| Audit logs | ✅ (only role) | ❌ | ❌ |

## 5. Approval Workflows

| Workflow | Requester | Approver | Notes |
|---|---|---|---|
| New category | Manager | Admin | Live only after approval |
| **First-time product publish** | Manager | Admin | Approve as-is, approve with own edits, or reject (with reason) |
| **Any edit to a product** (price, name, description, images, category, tags, etc.) | Manager | Admin | Product is **taken offline on submission** until decided or withdrawn |
| Staff product suggestion | Staff | Manager | If accepted, it becomes the manager's edit request to the admin |
| **Stock update** | Staff | Manager | **Never needs admin approval** |
| Commission rate (per channel) | Either party | The other party | Mutual agreement |

- **Stock is the only product change exempt from admin approval.** Offline sales deduct stock automatically (a system effect, no approval).
- Admin can approve an edit as-is, approve with their own changes, or reject with a reason.
- Every request keeps status (pending / approved / rejected / withdrawn), requester, reviewer, timestamps and reason.

**Product states**

| State | Customer-visible | Sellable (online and offline POS) | Trigger |
|---|---|---|---|
| Draft | No | No | Manager creating the product |
| Pending publish | No | No | Submitted for first publish |
| Rejected (first publish) | No | No | Admin rejects first publish |
| **Live** | Yes | Yes | Admin approves publish or an edit, or the manager withdraws a pending edit |
| **Edit pending** | **No** | **No** | Manager submits an edit. Product is pulled immediately |
| **Suspended** | **No** | **No** | Admin **rejects** an edit request |

**Edit rules**
- Submitting any edit moves the product from Live to **Edit pending**, hidden from the site and from POS.
- **Approved:** the product returns to **Live** with the new version.
- **Withdrawn by the manager:** the edit request is closed as *withdrawn*, the proposed changes are discarded, and the product returns to **Live** with its **last approved version**. This never publishes unreviewed content. A withdrawal is only possible while the state is Edit pending and before the admin has decided.
- **Rejected:** the product moves to **Suspended**. It returns to Live only after the manager submits a **new edit request** and the admin approves it. The manager sees the rejection reason. Withdrawal does not apply to Suspended products.
- Only one open edit request per product at a time.
- Suspended or pending products are removed from carts or flagged unavailable at checkout. Orders already placed are unaffected.
- Stock can still be updated while a product is hidden.

## 6. Store Type and Dashboard Tabs

**Admin:** Platform analytics (per-store and per-channel breakdown, platform profit), Managers and agreements, Categories and requests, **Product approvals** (new and edits, with the review queue indicator below), All products, All orders, Returns and disputes, Customers, Audit logs, Settings.

**Review queue indicator (admin):** shows the number of pending first-publish and edit requests, the age of the oldest one, and how many products are currently hidden because of pending edits. Requests can be sorted by waiting time, since every pending edit costs the manager sales.

**Manager:**
- Always: Store analytics, Products (with state, pending/suspended status and a Withdraw action on pending edits), Stock and approvals queue, Staff and permissions, Category requests, Commission agreements, Delivery charge, Returns/refunds
- Online or Both: Online orders
- Offline or Both: Offline sales and history

**Staff:** Offline sales (POS), Stock update requests, Product update suggestions, and Online orders (only if granted). **No analytics.** Staff access is capped by the store type.

## 7. Product Ownership and Visibility

- Each product has internal `owner_manager_id` and tags (store ID, store type).
- These are hidden from every customer-facing UI, API response, URL and invoice.
- Managers can only query and modify their own products, **enforced server-side**.
- Sales are calculated separately per store and feed each manager's analytics.

## 8. Orders and Delivery

- **Online:** a manager sees only sub-orders containing their products.
- **Mixed carts** split into **sub-orders per store**. Each is fulfilled, reported and commissioned separately, while the customer sees one order.
- **Delivery charge:** set manually by each manager, **one charge per store per order**. Checkout shows the sum. Changes apply to **new orders only**. It is excluded from commission.
- **Offline:** created by a manager or staff member, tagged `channel = offline` and the **attempter** (staff username or manager ID).
- Revenue and commission count only when the order reaches **Completed**.

## 9. Returns, Refunds, Disputes

1. The customer requests a return/refund through the platform, not to a named seller.
2. The request is routed internally to the owning manager, who approves or rejects it and processes the refund.
3. Admins keep a full log of every request and decision.
4. If the customer or manager disputes the outcome, an **admin resolves it, and the decision is final**.
5. Approved refunds adjust completed-sales analytics and reverse the platform share.

## 10. Customers and Checkout

| Case | Behaviour |
|---|---|
| Registered customer | Own profile, order history, tracking |
| Signed in at checkout | Contact details pre-filled and locked. Only **delivery address** and **message** are editable |
| Not signed in | Fills email/phone. The system **auto-creates a guest user** keyed on that identity, and later orders with the same identity attach to it |

## 11. Analytics (Completed Orders Only)

- **Manager:** gross sales, platform share paid, net earnings (each split by online/offline), top products. All per own store.
- **Admin:** platform revenue (commission) by store and channel, gross sales, effective rate per store and channel, refunds, pending approvals, suspended products.
- Historical figures always use each order's snapshotted rate.

## 12. Audit Logging (Admin Only)

An append-only log of every **create, update, delete**, plus approvals, rejections, withdrawals, suspensions, rate offers/acceptances, refunds, dispute decisions and admin product edits:

| Field | Purpose |
|---|---|
| `id`, `timestamp` (UTC) | When |
| `actor_id`, `actor_role`, `actor_username` | Who |
| `action`, `entity_type`, `entity_id` | What |
| `old_values`, `new_values` (JSON) | Diff |
| `ip_address`, `user_agent` | Origin |
| `status` | Success / failed / denied |

Implement via middleware or DB triggers so no code path can bypass it. No updates or deletes on the log table are allowed.

## 13. Locked decisions (5 Dec 2026)

These override earlier wording where they differ.

1. **Online fulfillment.** Each manager ships their own parcel and collects that parcel's COD. The manager owes the platform its commission. The app records the split and the debt. It does not move money.
2. **Offline fulfillment.** The manager or their staff takes the cash at the counter. The same commission debt applies once the sale is delivered.
3. **Delivery prices.** Each manager sets a charge for each existing zone (Sylhet City, Sylhet Division, Dhaka, Chattogram, rest of Bangladesh). Checkout adds one zone charge per manager in the cart. A manager may set a free-delivery threshold on their own merchandise subtotal; the default is no free delivery.
4. **Completed.** A sub-order is completed when its status becomes `delivered`. `payment_status` does not gate commission. Offline sales are delivered at recording time, so they accrue immediately.
5. **Edit visibility.** Submitting an edit hides the product from the shop and from the counter. Rejection moves it to Suspended. It returns to Live only after a later edit is approved.
6. **Database.** This Next app's database can be rebuilt. Change `001_schema.sql`, `002_catalog_seed.sql`, and `003_demo_orders.sql` in place. Do not add ALTER files.
7. **Commission base.** There is no discount engine. Base = sum of `unit_price × qty` on that sub-order. Delivery is excluded. A later discount must reduce this base before the rate is applied.
8. **Ownership.** A product stores `owner_store_id` only. Store type lives on the store. Seller id, store id, and store type never appear in customer HTML, JSON, URLs, or invoices.
9. **Customer identity (Run 4).** The guest key is the phone number. The same phone attaches later orders. Email is contact data, not the key.
10. **Audit.** Use cases write the log. Database triggers reject UPDATE and DELETE on the log table. Triggers cannot see the actor, IP, or a denied request, so they are not the writer.
11. **Permissions.** Roles and permission keys are seeded rows, checked by one `can()` helper. There is no screen for inventing roles. A staff member's online-order grant is a per-user flag added with orders.
12. **Parent order.** The customer has one order reference. It is delivered when every sub-order is delivered or cancelled and at least one is delivered. Commission accrues per delivered sub-order. Tracking may say "Shipment 1 of 2" and must not name the store. The customer invoice shows one summed delivery line.

## 14. Run sequence

| Run | Slice | Storefront effect |
|---|---|---|
| 1 | Admin, manager, staff, stores, product owner, audit log | None. Shop still uses today's zone delivery |
| 2 | Commission agreements and the product state machine | Hidden products leave the shop, cart, and counter |

| 3 | Sub-orders, per-manager zone prices, commission snapshot, offline attempter | Checkout sums one zone charge per store; one order, several shipments |
| 4 | Customer accounts, guest phone identity, returns, refunds, disputes | Checkout account behavior and a return request |
| 5 | Analytics, review queue, remaining audit coverage, commission settlement flag | Admin and manager dashboards |

**Run 2 status (5 Dec 2026):** implemented in code (commission_rate_versions, publish_state lifecycle, thin admin APIs + manager UI). Re-run `001_schema.sql` → `002_catalog_seed.sql` → optional `003_demo_orders.sql` on the scratch DB.

**Run 3 status (5 Dec 2026):** implemented in code (order_shipments, store_delivery_rates, commission snapshots, offline attempter, manager delivery/orders UI, delivery-quote API). Re-run `001_schema.sql` → `002_catalog_seed.sql` → optional `003_demo_orders.sql` on the scratch DB.

**Run 4 status (5 Dec 2026):** implemented in code (customers + guest phone attach, customer_session, account UI, return_requests, refund reversals, disputes, admin/manager returns + customers directory). Re-run `001_schema.sql` → `002_catalog_seed.sql` → optional `003_demo_orders.sql` on the scratch DB. Prefer `CUSTOMER_SESSION_SECRET`.

**Run 5 status (5 Dec 2026):** implemented in code (completed-shipment analytics, review-queue indicator, audit viewer, commission settlement flag). Re-run `001_schema.sql` → `002_catalog_seed.sql` → optional `003_demo_orders.sql` on the scratch DB.

## 15. Run 1 boundary

Run 1 builds sign-in, stores, and ownership. It does not build agreements, product states, sub-orders, manager delivery prices, customer accounts, returns, or analytics. Managers can see their products and create their staff. They cannot publish, sell, or change delivery yet. The seeded house store owns the catalog so the shop stays up.

**Status (5 Dec 2026):** implemented in code. Re-run `001_schema.sql` → `002_catalog_seed.sql` → optional `003_demo_orders.sql` on the scratch DB, then `/admin/setup` for the first Admin.
