=====================================================================
 PHASE 2 — CATALOG & INVENTORY  (backend only)
 categories · brands · types · items upgrade · warehouses · stock ·
 serial numbers · stock transactions (auto-controlled inventory)
=====================================================================

WHAT CHANGED (upgrade in place - replace the whole micron-backend folder,
same micron_erp database, existing data preserved)

New tables (auto-created on startup):
  product_categories, brands, product_types
  warehouses, stock, serial_numbers, stock_transactions

Upgraded table:
  item -> new columns: item_code (unique), category_id, brand_id,
          product_type_id, cost_price, selling_price, reorder_level, status.
          Legacy text columns (category, brand, productType) are KEPT and
          auto-synced from the linked catalog names, so the employee
          Product page keeps working unchanged.

FIRST-RUN (automatic - just start the app):
  [seeder] created warehouse Main Store
  [seeder] migrated opening stock for N item(s) into Main Store
  - Every existing item gets an ITM-xxxx code.
  - Every legacy item quantity becomes a proper Stock row in Main Store,
    written as an OPENING transaction (clean audit trail from day one).
    This migration runs only once (while stock_transactions is empty).

=====================================================================
 HOW INVENTORY CONTROL WORKS (decision #5)
=====================================================================
Stock is NEVER edited directly. The only way quantities change:

  POST /api/inv/transactions   { itemId, warehouseId, txnType, quantity,
                                 reference?, remarks?, serials?[{serialNo,imei}],
                                 warrantyStartDate?, warrantyEndDate? }
    txnType IN         adds stock (Phase 3 GRNs will call this)
    txnType OUT        removes stock; blocked if it would go negative
    txnType ADJUSTMENT signed +/- correction after a physical count

  POST /api/inv/transfer       { itemId, fromWarehouseId, toWarehouseId,
                                 quantity, remarks?, serialNos?[] }
    Creates a TRANSFER_OUT + TRANSFER_IN pair and moves listed serials.

Every transaction stores the resulting balance (balanceAfter) and who did
it. Item.quantity is kept in sync automatically = total across warehouses.

Serial discipline (decision #4):
  - On IN you may attach serials -> each becomes a SERIAL_NUMBERS row
    (IN_STOCK, in that warehouse, with optional IMEI + warranty dates).
  - On OUT listed serials are validated as IN_STOCK, then marked OUT.
  - Statuses: IN_STOCK, OUT, SOLD, IN_SERVICE, RETURNED, SCRAPPED
    (SOLD/IN_SERVICE will be set by the Sales and Service phases).

The employee Product page "add item" flow now also goes through stock
control: the entered quantity is received as an IN transaction into
Main Store and the serial (if entered) is registered automatically.

=====================================================================
 ENDPOINTS  (/api/inv/** - roles: SYSTEM_ADMIN, ADMIN,
             PROCUREMENT_OFFICER, LOGISTICS_OFFICER)
=====================================================================
  GET  /api/inv/overview            counts + low-stock + recent txns
  /api/inv/categories               GET POST · PUT/{id} · DELETE/{id}
  /api/inv/brands                   GET POST · PUT/{id} · DELETE/{id}
  /api/inv/types                    GET POST · PUT/{id} · DELETE/{id}
  /api/inv/warehouses               GET POST · PUT/{id} · DELETE/{id}
  /api/inv/items                    GET POST · PUT/{id} · DELETE/{id}
       (create/update by catalog ids; itemCode auto ITM-xxxx;
        new items start at 0 stock - receive via a transaction)
  GET  /api/inv/stock               all items with per-warehouse breakdown
  GET  /api/inv/stock/item/{id}     one item's stock position
  GET  /api/inv/stock/low           items at/below their reorder level
  GET  /api/inv/transactions[?itemId=]   audit trail (latest 50 / per item)
  POST /api/inv/transactions        record IN / OUT / ADJUSTMENT
  POST /api/inv/transfer            warehouse-to-warehouse move
  GET  /api/inv/serials?q=&itemId=&status=
  PUT  /api/inv/serials/{id}        update imei/status/warranty/reference

=====================================================================
 QUICK TEST CHECKLIST
=====================================================================
[ ] Start app: Main Store created; opening stock migrated (if items existed)
[ ] POST a category, brand, type; create an item linked to them
[ ] POST /api/inv/transactions IN qty 5 with 2 serials -> stock=5, serials IN_STOCK
[ ] POST OUT qty 6 -> rejected "Insufficient stock"
[ ] POST OUT qty 2 listing 1 serial -> stock=3, that serial = OUT
[ ] Create a second warehouse; POST /transfer qty 1 -> balances move,
    TRANSFER_OUT/IN pair appears in /transactions
[ ] Set reorderLevel=5 on the item -> it appears in /stock/low
[ ] Employee Product page: add an item with qty -> IN txn appears in trail
