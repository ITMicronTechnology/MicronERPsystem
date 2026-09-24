# Customer orders — the five extra fields

The requirement (`frontend/src/pages/admin/Admin new.txt`, *Customer
Management*) is that a customer order carries:

> Order no · quotation no · expected delivery date · warranty · assigned job
> (IT / Logistics / Procurement)

All five are now **real database columns**. An earlier draft of this build
packed the last four into the order's `notes` column as a `[TAG: value]` block,
because no columns existed; that workaround has been removed — values in
`notes` could not be filtered, sorted or reported on, and a hand-edit of the
notes field could break a tag.

## Where each field lives

`customer_order` / `CustomerOrder`
(`backend/src/main/java/com/micron/backend/entity/CustomerOrder.java`):

| Column                   | Type                  | Notes                                                  |
|--------------------------|-----------------------|--------------------------------------------------------|
| `order_no`               | `VARCHAR(255)` unique | auto `ORD-00001`                                       |
| `quotation_no`           | `VARCHAR(255)`        | indexed — the procurement quotation the order came from |
| `expected_delivery_date` | `DATE`                | indexed — date promised to the customer                 |
| `warranty`               | `VARCHAR(255)`        | warranty on the order as a whole, e.g. "12 months"      |
| `assigned_job`           | `VARCHAR(40)`         | indexed — `AssignedJob`: `IT` / `LOGISTICS` / `PROCUREMENT`, nullable |
| `order_date`             | `DATE`                |                                                         |
| `status`                 | `VARCHAR(40)`         | NEW / CONFIRMED / PROCESSING / DELIVERED / CANCELLED    |
| `delivery_status`        | `VARCHAR(40)`         | PENDING / DISPATCHED / DELIVERED / RETURNED             |
| `assigned_to`            | `BIGINT` → `employee` | the *person* handling it, separate from `assigned_job`   |
| `notes`                  | `VARCHAR(1000)`       | the officer's own free text, nothing else                |

`customer_order_line` / `CustomerOrderLine` carries `product_name`, `quantity`,
`remarks` and its own `warranty VARCHAR(255)`, so warranty can be given per
product as well as per order.

`assigned_job` is the enum `AssignedJob`
(`.../entity/AssignedJob.java` — `IT`, `LOGISTICS`, `PROCUREMENT`), persisted
as its name via `@Enumerated(EnumType.STRING)`.

## Backend wiring

`CustomerOrderRequest` (`.../dto/CustomerOrderRequest.java`) accepts
`quotationNo`, `expectedDeliveryDate`, `warranty` and `assignedJob`, plus
`warranty` on each `LineReq`. `AdminCustomerService.applyOrder()` writes them.
The order is serialised as the entity, so they come back on every read with no
extra endpoint.

Because they are columns, the Customer Management screen can filter and sort on
them and they export to CSV as first-class values.

## Frontend wiring

`frontend/src/api/customerExtras.ts` is the single adapter:

- `parseOrderMeta(order)` reads the real fields. For a database that has not yet
  run the migration — or a row saved by the earlier draft — it falls back to
  parsing the legacy `[QUOTATION: …]` / `[EXPECTED DELIVERY: …]` /
  `[WARRANTY: …]` / `[ASSIGNED JOB: …]` tags out of `notes`, so no existing row
  loses its values.
- `plainNotes(notes)` strips any legacy tag lines for display.
- `orderMetaFields(m)` returns `{ quotationNo, expectedDeliveryDate, warranty,
  assignedJob }` for the request body.
- `buildOrderNotes(m)` now returns just the officer's text.

Used by `CustomerOrdersPage` (form, table, CSV) and `CustomerProfilePage`
(order history, top items, warranty column). Nothing else reads `notes`.

## Migration

`micron-erp-update.sql` section 7 adds the four order columns, the line-level
`warranty`, and indexes on `quotation_no`, `expected_delivery_date` and
`assigned_job`. All five are nullable with no default, so existing orders simply
show them blank — there is nothing to back-fill. `micron-erp-full-schema.sql`
already contains them for a clean install; both were checked to produce an
identical column set.

---

## Still outstanding: recording why a return was rejected

`ProductReturnRequest` (`.../dto/ProductReturnRequest.java`) has no field for a
rejection reason. `returnReason` is the *customer's* reason for sending the unit
back and is `nullable = false`, so `CustomerReturnsPage` asks for a reason when
an admin rejects a return and appends it as `[REJECTED: <reason>]`, leaving the
customer's original wording intact.

Doing this properly needs a `status_remarks` column on `product_return` — or
better, `decision_reason` + `decided_by` + `decided_at`, matching the way the
repair workflow already records `completed_by_name` and `repair_completed_at`.
This was not in the requirement files, so it has been left as-is rather than
added speculatively.
