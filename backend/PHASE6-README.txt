=====================================================================
 PHASE 6 — RETURNS / AUDIT LOG / REPORTING  (backend only)
 The final module.
=====================================================================

Upgrade in place — replace the whole micron-backend folder, same
micron_erp database. Existing data preserved; no existing tables changed.

New tables (auto-created on startup):
  returns, return_lines, audit_logs

=====================================================================
 1. RETURNS
=====================================================================
A return note moves stock through the SAME InventoryService engine as
every other module. Two types:

  SALES_RETURN    – a customer returns goods (optionally against an
                    invoice). On posting, stock comes back IN to the
                    chosen warehouse and the listed serials become
                    RETURNED (or SCRAPPED if the line is marked no-restock).
  PURCHASE_RETURN – goods sent back to a supplier. On posting, stock
                    goes OUT of the warehouse; serials become RETURNED.

Lifecycle: DRAFT (editable) → POSTED (stock moved, locked) / CANCELLED.
Per line you can pass serials (count must equal the quantity) and a
`restock` flag (sales returns only): restock=true puts stock back and
marks serials RETURNED; restock=false scraps them (no stock added).

Guards:
  * a posted return can't be edited, cancelled or deleted (raise an
    opposite return to correct);
  * serial count must match line quantity;
  * a warehouse is required before posting.

Endpoints (/api/returns/** — SYSTEM_ADMIN, ADMIN, SALES_OFFICER,
           LOGISTICS_OFFICER, PROCUREMENT_OFFICER):
  GET    /api/returns/summary        counts + posted values by type
  GET    /api/returns                list
  GET    /api/returns/{id}
  POST   /api/returns                ReturnRequest { type, clientId?,
                                     supplierId?, invoiceId?, warehouseId,
                                     returnDate?, reason?, remarks?,
                                     lines:[{itemId,quantity,unitPrice?,
                                     serials?,restock?}] }
  PUT    /api/returns/{id}            edit (DRAFT only)
  PUT    /api/returns/{id}/post       move stock + lock
  PUT    /api/returns/{id}/cancel     (DRAFT only)
  DELETE /api/returns/{id}            (non-posted only)

=====================================================================
 2. AUDIT LOG
=====================================================================
Every mutating API call (POST/PUT/PATCH/DELETE under /api, except auth)
is recorded automatically by an HTTP interceptor that runs AFTER the
response — so it can never affect a business transaction. Each row keeps
the actor (from the JWT), the module (derived from the path), the action
(CREATE/UPDATE/DELETE), the method + path, and the HTTP status. Failed
calls (4xx/5xx) are not recorded. The Returns service also writes richer
explicit events ("return posted", etc.).

  * the audit write runs in its own transaction and is fully wrapped —
    an audit failure never breaks the underlying operation.

Endpoint (/api/audit/** — SYSTEM_ADMIN only):
  GET /api/audit?actor=&module=&action=&page=0&size=50
      → { content:[…], page, size, totalElements, totalPages, last }

=====================================================================
 3. REPORTING  (read-only)
=====================================================================
Aggregations across every module. Nothing is modified.

Endpoints (/api/reports/** — SYSTEM_ADMIN, ADMIN):
  GET /api/reports/dashboard   one-shot executive rollup: invoiced +
                               receivable, stock units + value at cost +
                               low-stock count, open POs, open tickets,
                               open warranty claims, posted returns +
                               sales-return value.
  GET /api/reports/sales       total invoiced / received / receivable,
                               invoice counts, a 12-month invoiced-vs-
                               received series, and the top-10 items by
                               quantity sold (with revenue).
  GET /api/reports/inventory   stock valuation at cost and at selling
                               price, per-item valuation (desc by cost
                               value), and the low-stock list.

=====================================================================
 QUICK TEST CHECKLIST
=====================================================================
[ ] Start backend — returns / return_lines / audit_logs tables appear.
[ ] Reports: GET /api/reports/dashboard and /sales and /inventory return
    figures consistent with your sales + stock so far.
[ ] Sales return: POST /api/returns { type:"SALES_RETURN", warehouseId,
    invoiceId, lines:[{itemId, quantity:1, serials:"SN-A"}] } → RET-00001
    DRAFT. PUT /api/returns/1/post → stock +1 (check /api/inv/stock);
    serial SN-A now RETURNED (check /api/inv/serials); posted, locked.
[ ] Purchase return: POST { type:"PURCHASE_RETURN", supplierId,
    warehouseId, lines:[{itemId, quantity:1}] } → post → stock -1.
[ ] Try to edit/cancel a posted return → rejected.
[ ] Audit: as SYSTEM_ADMIN, GET /api/audit → rows for every POST/PUT you
    just made (module, action, path, actor); filter with ?module=RETURNS
    or ?action=POST.

=====================================================================
 NOTES
=====================================================================
* Returns reverse stock through InventoryService, so negative stock is
  impossible and every movement lands in the inventory audit trail too.
* The audit interceptor uses only spring-webmvc (already present) and is
  registered without @EnableWebMvc, so Boot's MVC autoconfiguration is
  untouched.
* This is the final backend phase — the ERP now spans foundation,
  inventory, procurement, sales, service and returns, with cross-module
  auditing and reporting. The Phase 6 FRONTEND remains.
