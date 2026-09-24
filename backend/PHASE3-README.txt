=====================================================================
 PHASE 3 — PROCUREMENT  (backend only)
 Purchase Orders  →  Goods Received Notes  →  auto-received stock
=====================================================================

WHAT CHANGED (upgrade in place — replace the whole micron-backend folder,
same micron_erp database, all existing data preserved)

New tables (auto-created on startup):
  purchase_orders, purchase_order_lines
  goods_received_notes, grn_lines

No existing tables changed. Nothing to migrate.

=====================================================================
 THE FLOW
=====================================================================
1. Create a PO (DRAFT) for a supplier with one or more item lines
   (qty + unit cost). Server computes subTotal, then
   grandTotal = subTotal - discount + tax.
2. Send it (DRAFT → SENT). A SENT po is locked from editing.
3. Receive goods with a GRN against the PO. Each GRN line references a
   PO line and the quantity actually received (partial allowed). On post:
     • stock is received through the Phase 2 engine — one IN stock
       transaction per line — so inventory, balances, the audit trail and
       Item.quantity all update exactly as a manual IN would;
     • any serials you supply on a line are registered as SERIAL_NUMBERS
       (IN_STOCK, in the receiving warehouse);
     • the PO line's receivedQty is increased;
     • the PO rolls to PARTIAL (some outstanding) or RECEIVED (all met).
4. Repeat GRNs until the PO is RECEIVED.

Because receipts go through InventoryService.record (the same method the
Inventory module uses), procurement never touches stock tables directly —
one source of truth, decision #5 respected.

=====================================================================
 RULES / GUARDS
=====================================================================
• Cannot receive against a DRAFT (send it first) or a CANCELLED PO.
• A GRN line cannot receive more than the line's outstanding quantity.
• If you pass serials for a line, their count must equal that line's
  received qty (one serial per unit).
• Editing a PO is blocked once it has any receipts (PARTIAL) or is
  RECEIVED/CANCELLED — create a new PO for extra items.
• A PO with receipts cannot be cancelled; only DRAFT/CANCELLED POs delete.
• Posted GRNs cannot be deleted (stock already moved) — correct mistakes
  with a stock ADJUSTMENT in the Inventory module.

=====================================================================
 ENDPOINTS  (/api/proc/** — roles: SYSTEM_ADMIN, ADMIN, PROCUREMENT_OFFICER)
=====================================================================
  GET  /api/proc/overview               PO counts by status + recent POs
  GET  /api/proc/pos                    list all POs (newest first)
  GET  /api/proc/pos/{id}               one PO with its lines
  POST /api/proc/pos                    create DRAFT PO
       body: { supplierId, warehouseId?, orderDate?, expectedDate?,
               remarks?, discount?, tax?,
               lines:[{ itemId, quantity, unitCost }] }
  PUT  /api/proc/pos/{id}               edit (DRAFT only)
  PUT  /api/proc/pos/{id}/send          DRAFT → SENT
  PUT  /api/proc/pos/{id}/cancel        cancel (only if no receipts)
  DELETE /api/proc/pos/{id}             delete (DRAFT or CANCELLED only)

  GET  /api/proc/grns[?poId=]           list GRNs (all / for one PO)
  GET  /api/proc/grns/{id}              one GRN with its lines
  POST /api/proc/grns                   create + post a GRN (receives stock)
       body: { purchaseOrderId, warehouseId?, receivedDate?, supplierRef?,
               remarks?,
               lines:[{ poLineId, receivedQty, serials? }] }
       — omit "lines" to auto-receive ALL outstanding quantities.
       — serials: comma / semicolon / newline separated (optional).

=====================================================================
 QUICK TEST CHECKLIST  (use an admin or procurement token)
=====================================================================
[ ] Ensure a supplier, a warehouse and an item exist (Phases 1–2).
[ ] POST /api/proc/pos with 1 line qty 10 → returns PO-00001, status DRAFT,
    grandTotal computed.
[ ] POST /api/proc/grns for that PO before sending → rejected (send first).
[ ] PUT /api/proc/pos/1/send → status SENT.
[ ] POST /api/proc/grns receiving qty 4 (with 4 serials) → GRN-00001;
    GET /api/inv/stock/item/{id} shows +4; 4 serials IN_STOCK;
    /api/inv/transactions shows an IN referencing GRN-00001; PO now PARTIAL.
[ ] POST /api/proc/grns receiving qty 7 → rejected (exceeds outstanding 6).
[ ] POST /api/proc/grns with no lines → auto-receives remaining 6;
    PO becomes RECEIVED.
[ ] Try PUT .../cancel on it → rejected (already received).
