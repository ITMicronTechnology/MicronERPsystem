=====================================================================
 PHASE 4 — SALES  (backend only)
 Quotations → Sales Orders → Invoices → Payments
 (invoicing deducts stock + auto-creates a warranty per serial)
=====================================================================

Upgrade in place — replace the whole micron-backend folder, same
micron_erp database, existing data preserved. No existing tables changed.

New tables (auto-created on startup):
  quotations, quotation_lines
  sales_orders, sales_order_lines
  invoices, invoice_lines
  payments
  warranties

=====================================================================
 THE FLOW
=====================================================================
1. QUOTATION — a priced offer to a client (lines: item, qty, unit price;
   server computes subTotal, grandTotal = subTotal − discount + tax).
   Status: DRAFT → SENT → ACCEPTED / REJECTED / EXPIRED.
2. CONVERT — an accepted quotation becomes a CONFIRMED sales order
   (POST /quotations/{id}/convert, optional warehouseId). The quotation
   is marked CONVERTED and linked to the new order.
   (You can also create a sales order directly without a quotation.)
3. INVOICE — raise an invoice against a sales order (partial allowed).
   On posting, FOR EACH LINE:
     • stock is DEDUCTED through InventoryService (txnType OUT — the same
       engine used everywhere), which blocks the sale if stock is short;
     • any serials you list are marked SOLD and detached from the warehouse;
     • a WARRANTY is auto-created per serial: start = invoice date,
       end = start + item warranty (years*12 + months), linked to the
       client, item, invoice and serial. Warranty no WR-xxxxx.
   The order's invoiced quantities update; status rolls PARTIAL / INVOICED.
4. PAYMENT — record receipts against an invoice. Balance due = grandTotal −
   amountPaid; status moves UNPAID → PARTIAL → PAID. Overpayment is blocked.

=====================================================================
 RULES / GUARDS
=====================================================================
• Invoicing more than a line's outstanding qty is rejected.
• If serials are given for a line, their count must equal the invoiced qty.
• Stock shortfall raises an error from the inventory engine (nothing is
  committed — the whole invoice is one transaction).
• A converted quotation can't be edited or deleted.
• An order with invoices can't be edited, cancelled or deleted.
• Posted invoices can't be deleted (stock already issued) — correct with a
  stock ADJUSTMENT / return.
• Payments can't exceed the balance due; can't pay a cancelled invoice.

=====================================================================
 ENDPOINTS  (/api/sales/** — roles: SYSTEM_ADMIN, ADMIN, SALES_OFFICER,
             ACCOUNTS_OFFICER)
=====================================================================
  GET  /api/sales/overview            KPIs + recent invoices

  Quotations
    GET  /quotations · GET /quotations/{id}
    POST /quotations                  { clientId, quoteDate?, validUntil?,
                                        remarks?, discount?, tax?,
                                        lines:[{itemId,quantity,unitPrice}] }
    PUT  /quotations/{id}
    PUT  /quotations/{id}/status      { "status":"SENT|ACCEPTED|REJECTED|EXPIRED" }
    POST /quotations/{id}/convert     { "warehouseId": <optional> } → sales order
    DELETE /quotations/{id}

  Sales orders
    GET  /orders · GET /orders/{id}
    POST /orders                      { clientId, warehouseId?, orderDate?,
                                        remarks?, discount?, tax?,
                                        lines:[{itemId,quantity,unitPrice}] }
    PUT  /orders/{id} · PUT /orders/{id}/cancel · DELETE /orders/{id}

  Invoices
    GET  /invoices · GET /invoices/{id}
    GET  /invoices/{id}/payments
    POST /invoices                    { salesOrderId, warehouseId?,
                                        invoiceDate?, dueDate?, remarks?,
                                        lines:[{soLineId,quantity,serials?}] }
                                      (omit lines = invoice all outstanding)

  Payments
    GET  /payments
    POST /payments                    { invoiceId, paymentDate?, amount,
                                        method?, reference?, remarks? }

  Warranties
    GET  /warranties[?q=serial-or-no]

=====================================================================
 QUICK TEST CHECKLIST
=====================================================================
[ ] Ensure a client, warehouse, and an item WITH stock + a warranty period
    exist (receive stock via Phase 2/3 first).
[ ] POST /quotations (1 line, qty 3) → QUO-00001 DRAFT, totals computed.
[ ] PUT /quotations/1/status {"status":"ACCEPTED"} then
    POST /quotations/1/convert {"warehouseId":<id>} → SO-00001 CONFIRMED.
[ ] POST /invoices { salesOrderId, lines:[{soLineId, quantity:2,
    serials:"SN-A,SN-B"}] } → INV-00001; stock −2; SN-A/SN-B now SOLD;
    GET /warranties shows 2 ACTIVE warranties with end dates; order PARTIAL.
[ ] POST /invoices with no lines → invoices the last 1; order INVOICED.
[ ] POST /payments { invoiceId, amount: <half> } → invoice PARTIAL.
[ ] POST /payments remaining → invoice PAID; overpay attempt → rejected.
[ ] Check /api/inv/transactions → OUT rows referencing the invoice no.
