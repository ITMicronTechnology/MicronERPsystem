=====================================================================
 PHASE 7 — COMMERCIAL TRACKING (backend)
 Built from Procurement.xlsx: quotation registers, tenders, bid
 bonds and commissions integrated into the ERP.
=====================================================================

Upgrade in place — replace the micron-backend folder, same micron_erp
database. ddl-auto=update ADDS nullable columns to quotations /
quotation_lines / sales_orders (existing rows untouched) and creates
3 new tables: tenders (+tender_readings), bid_bonds, commissions.

---------------------------------------------------------------------
 SHEET → ERP MAPPING
---------------------------------------------------------------------
 PROMISE ................ sourcing fields on QUOTATION LINES
                          (vendor, brand, model, cost price vs quoted
                          unit price → margin is computed, not stored)
 Key Customer ........... QUOTATION header fields
 Email & Post ........... QUOTATION header fields (received mode /
                          sending method distinguish the channel)
 Purchase Order Summary . SALES ORDER fields (customer PO no, payment
                          term/mode, due date, warranty, delivery
                          advice, delivered by/date)
 Tenders ................ new TENDER module (TND-xxxxx)
 Tender Readings ........ readings (competitor bids) nested on a tender
 Bid Bonds .............. new BID BOND register (BND-xxxxx)
 Commission ............. new COMMISSION register (CMS-xxxxx)

 Deliberately DERIVED, not stored (always live, never stale):
  * "Stock Availability"      -> from live Stock (/api/inv/stock)
  * "Partially delivered QTY" -> from invoices raised on the order
  * "Profit Margin"           -> (unitPrice - costPrice) computed

---------------------------------------------------------------------
 1. QUOTATIONS — new header fields
---------------------------------------------------------------------
 receivedDate, receivedMode (EMAIL/POST/PHONE/...), sendingMethod,
 customerReference, closingDate, salesPerson, contactPerson,
 vatPercent, deliveryTerms, warrantyToCustomer,
 orderConfirmation (YES/NO boolean).
 Per line: vendor, brand, model, costPrice.
 All optional — existing quotation flows keep working unchanged.

---------------------------------------------------------------------
 2. SALES ORDERS — new fields
---------------------------------------------------------------------
 customerPoNo, paymentTerm, paymentMode, dueDate, warrantyTerms,
 deliveryDate (promised), deliveryAdviceNo, deliveredBy,
 deliveredDate (actual). Sent via the same POST/PUT /api/sales/orders.

---------------------------------------------------------------------
 3. TENDERS  (/api/sales/tenders — SALES roles)
---------------------------------------------------------------------
 Full lifecycle: OPEN -> SUBMITTED -> WON / LOST / CLOSED.
 Fields: advertise/closing date+time, client, salesPerson, location,
 referenceNo, itemDescription, qty, tenderDocAmount, bidBondValue,
 sample + sampleCost, authorization, validity, pre-bid meeting +
 participation, dueDate, depositedBy, totalValueWithoutVat/WithVat,
 ifNoReason (why lost), bidBondLetterSent, commission, complementary.
  GET    /api/sales/tenders            list
  POST   /api/sales/tenders            create (TND-xxxxx)
  PUT    /api/sales/tenders/{id}       edit
  PUT    /api/sales/tenders/{id}/status?status=WON[&reason=...]
  DELETE /api/sales/tenders/{id}
  POST   /api/sales/tenders/{id}/readings           add competitor bid
  DELETE /api/sales/tenders/{id}/readings/{rid}
 Readings carry: companyName, itemName, qty, make, model, unitPrice,
 vat, usdRate, sample, bidBond, salesPerson.

---------------------------------------------------------------------
 4. BID BONDS  (/api/sales/bonds)
---------------------------------------------------------------------
 ACTIVE -> RELEASED / EXPIRED / CLAIMED. Fields: bondDate,
 beneficiary, item, bondReference (bank's ref), company, bondType,
 amount, bondCharges, expiryDate, bondAccount, optional tenderId link.
  GET/POST /api/sales/bonds · PUT /{id} · PUT /{id}/status?status=...
  DELETE /{id}

---------------------------------------------------------------------
 5. COMMISSIONS  (/api/sales/commissions)
---------------------------------------------------------------------
 paymentDate null = pending. Fields: commissionDate, poNumber,
 salesPerson, beneficiaryDate, invoiceNo, item, qty, quotedPrice,
 revisedPrice, commissionPerUnit, commissionAmount, paidMethod,
 paymentDate, ref.
  GET/POST /api/sales/commissions · PUT /{id}
  PUT /{id}/pay?paidMethod=...   (stamps paymentDate = today)
  DELETE /{id}

 Summary rollup: GET /api/sales/commercial/summary
 (tender counts by status, active bonds, pending/paid commissions).

 Security: everything lives under /api/sales/** -> SYSTEM_ADMIN,
 ADMIN, SALES_OFFICER, ACCOUNTS_OFFICER (existing rule).

---------------------------------------------------------------------
 QUICK TEST CHECKLIST
---------------------------------------------------------------------
 [ ] Boot: quotations/quotation_lines/sales_orders gain columns;
     tenders, tender_readings, bid_bonds, commissions tables appear.
 [ ] Create a quotation with receivedMode=EMAIL, salesPerson, a line
     with vendor+costPrice -> saved and returned.
 [ ] Create a tender -> TND-00001; add a reading; set status WON.
 [ ] Create a bond -> BND-00001; set status RELEASED.
 [ ] Create a commission -> CMS-00001; PUT /pay -> paymentDate set.
 [ ] GET /api/sales/commercial/summary reflects all of the above.

 NOTE: during the build, two abandoned earlier scaffolds (a flat
 /api/tracking mirror and a duplicate SalesCommission entity) were
 removed — they would have created orphan tables. 212 java files.
