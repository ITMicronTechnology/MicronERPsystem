=====================================================================
 PROCUREMENT & PRE-SALES TRACKING  (from Procurement.xlsx)
 Backend module — upgrade in place, same micron_erp database.
=====================================================================

The workbook's 8 sheets are template trackers (headers only, no data).
Each becomes a table; rows are FLAT, exactly like the spreadsheet.

New tables (auto-created on startup):
  quotation_tracker, tender_tracker, tender_readings, bid_bonds,
  customer_orders, sales_commissions

SHEET → API MAPPING (/api/tracking/** — SYSTEM_ADMIN, ADMIN,
PROCUREMENT_OFFICER, SALES_OFFICER; full CRUD on every route):

  PROMISE / Key Customer / Email& Post → /api/tracking/quotes
      One entity, three channels: pass "channel": "PROMISE" |
      "KEY_CUSTOMER" | "EMAIL_POST". GET /quotes?channel=... filters.
      Union of all three sheets' columns; channel-specific fields
      simply stay null on the other channels.

  Tenders          → /api/tracking/tenders
  Tender Readings  → /api/tracking/tender-readings
      Optionally link a reading to a tender: {"tender":{"id":5}}.
      GET /tender-readings?tenderId=5 lists one tender's readings
      sorted by unit price (bid-comparison order).
  Bid Bonds        → /api/tracking/bidbonds
      "Age" is computed live (ageDays in the JSON), not stored.
  Purchase Order Summary → /api/tracking/customer-orders
      NOTE: these are POs RECEIVED FROM customers (inbound), tracked
      through delivery — distinct from Phase 3 /api/proc purchase
      orders, which we place WITH suppliers.
  Commission       → /api/tracking/commissions

FIELD NAME NOTES (sheet column → JSON field):
  "Done/Not"→done · "Order Confirmation (YES/NO)"→orderConfirmed ·
  "Commission Yes/Not"→commissionFlag · "Complementry"→complimentary ·
  "Completed YES/NO"→completed  (all booleans)
  "Column 1"/"Column 2" (PROMISE)→promiseColumn1/2 · "PCA 3"→pca3 ·
  "Per bid meeting"→preBidMeeting · "DUE"(Tenders)→due (text) ·
  "DUE"(PO Summary)→dueAmount (money) · "Bond Chargers"→bondCharges ·
  "Bond Acc"→bondAccount · "Beneficary Date"→beneficiaryDate ·
  "Order Recived Date"→orderReceivedDate
  Dates are ISO (yyyy-MM-dd); money is decimal; qty is integer.

All mutating calls land in the Phase 6 audit log under module TRACKING.

QUICK TEST:
[ ] POST /api/tracking/quotes {"channel":"KEY_CUSTOMER","customer":"ABC",
    "item":"Switch 24p","qty":2,"quotedPrice":45000} → row saved
[ ] GET /api/tracking/quotes?channel=KEY_CUSTOMER → the row
[ ] POST /api/tracking/tenders {...} then POST /api/tracking/tender-readings
    with {"tender":{"id":1},"companyName":"Rival Ltd","unitPrice":41000}
[ ] GET /api/tracking/tender-readings?tenderId=1 → sorted by price
[ ] GET /api/audit?module=TRACKING (as sysadmin) → rows for the above
