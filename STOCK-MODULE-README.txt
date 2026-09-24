=======================================================================
 MICRON ERP - Stock module / backend synchronization
=======================================================================

WHAT THIS CHANGE DOES

The Stock page frontend was already built to the new spec (9 fixed
categories, auto item code, 12-digit office serial, sticker sizes with
live Code 128 preview and print). The backend had not caught up: it was
missing the endpoints the form calls and the columns it saves into, so
adding stock either lost data silently or failed outright.

This change brings the backend in line with the frontend, and fixes the
build errors that were stopping `npm run build` from completing.

No CSS, theme, layout or responsive rule was modified.


-----------------------------------------------------------------------
 1. WHAT WAS BROKEN (and is now fixed)
-----------------------------------------------------------------------

a) Two endpoints the Add Stock form calls did not exist:

     GET /api/inv/items/next-code?category=&brand=   -> { itemCode }
     GET /api/inv/items/next-office-serial           -> { officeSerialNo }

   Without them the form fell back to generating values in the browser,
   so two people adding stock at the same time could be handed the same
   item code or asset number.

b) Five fields the form sends had nowhere to be stored. Nothing about
   the asset sticker was persisted at all:

     officeSerialNo, barcodeFormat, stickerSizeKey,
     stickerWidthMm, stickerHeightMm

c) Payload shape mismatch. The Stock page sends the category and brand
   as the text picked in the dropdown; the DTO only accepted numeric
   categoryId / brandId. Category and brand were dropped on every save.

d) A guaranteed failure on submit. `sourceType` arrives as an empty
   string when the user does not pick one, and an empty string cannot be
   deserialized into the SourceType enum - the whole request failed.

e) Only "Main Store" existed as a warehouse. The spec needs Maharagama,
   Seeduwa and Head Office.

f) 15 pre-existing TypeScript errors broke `npm run build` (details in
   section 5).


-----------------------------------------------------------------------
 2. ITEM CODE  -  <CATEGORY>-<BRAND>-<SEQ>
-----------------------------------------------------------------------

   Example:  LAP-DEL-0001   (Laptop / Dell / first of that pair)

   Category prefixes (identical to CATEGORY_PREFIX in StockPage.tsx, so
   the code previewed while typing is the code actually issued):

     Laptop ............... LAP        TV ...................... TVS
     Desktop .............. DSK        Computer Accessories .... CAC
     Monitor .............. MON        Printer Accessories ..... PAC
     Printer .............. PRN        CCTV .................... CCT
                                       Other ................... OTH

   Brand segment: first three alphanumerics, upper-cased and padded with
   X; "GEN" when no brand is given.

   The sequence continues from the highest code already issued under the
   same prefix, then re-checks uniqueness before returning - so two
   simultaneous saves cannot collide.

   Items created from the admin Inventory page with no category still
   get the original flat ITM-#### code, so nothing existing changes.


-----------------------------------------------------------------------
 3. OFFICE SERIAL NUMBER  (internal asset number)
-----------------------------------------------------------------------

   12 digits:  YYMMDD + 6-digit daily sequence   ->  260730000123
   Displayed grouped as 260730-000123; the dashes are cosmetic and are
   never part of the encoded barcode value.

   Digits-only is deliberate: Code 128 encodes digit *pairs* in Set C, so
   an all-numeric payload needs about half the bars of the same length in
   letters. That is the difference between scanning and not scanning on a
   20x10mm label.

   This is NOT the manufacturer serial. The manufacturer serial stays in
   item.serial; the office serial is the internal asset number printed on
   the sticker.

   Uniqueness: unique index on item.office_serial_no, plus a probe in the
   generator. On save the backend accepts the value the form generated if
   it is still free, and otherwise issues a fresh one - so a stale browser
   tab can never overwrite another item's asset number.

   Write-once: updating an item cannot reassign an office serial that has
   already been issued (stickers may already be printed with it). An
   attempt returns a clear error. Items that have no serial yet - older
   records - can still be given one.


-----------------------------------------------------------------------
 4. CATEGORY / BRAND STAY IN SYNC WITH THE ADMIN PAGES
-----------------------------------------------------------------------

   The DTO now accepts BOTH shapes:

     categoryId / brandId / typeId   (admin Inventory page, unchanged)
     category / brand / productType  (Stock page dropdown text)

   Ids win when both are present. Text is resolved to a real catalog row,
   created the first time a category or brand is used. That keeps
   categoryRef / brandRef populated, so everything added from the Stock
   page still shows up correctly in the admin inventory pages, filters
   and reports - the two modules stay synchronized, as required.

   Adding a future category needs one entry in ITEM_CATEGORIES plus one
   prefix in CATEGORY_PREFIX on each side. Nothing else.

   sourceType is now parsed leniently: "SUPPLIER", "supplier",
   "Third Party" and "third-party" all work, and blank leaves the
   existing value alone instead of failing the request.


-----------------------------------------------------------------------
 5. FRONTEND BUILD FIXES  (pre-existing, not introduced here)
-----------------------------------------------------------------------

   `npm run build` runs `tsc -b && vite build`, so any type error blocked
   the production build entirely. 15 errors were present:

   - App.tsx x3 ....... unused @ts-expect-error directives above the CSS
                        imports. Vite's client types already declare CSS
                        modules, so the directives were dead. Removed.
                        No CSS touched.

   - AdminClientsPage x6  nullable values fed straight into input value=
                        (company, mobile, email, city, address,
                        clientType). Now `?? ''`, the same pattern used
                        everywhere else in the codebase.

   - Field span x6 .... written as `span2` / `span3` but the Field
                        component takes `span={2}` / `span={3}`. The prop
                        was being ignored at runtime, so those Remarks and
                        Description textareas were not spanning as their
                        author intended. Corrected to `span={2}` /
                        `span={3}`, which emits the span2 / span3 classes
                        ALREADY DEFINED in the existing stylesheet - no CSS
                        file was modified.
                        (Affected: PosPage, QuotationPage, TendersPage x2,
                        GoodsPage, RequestsPage.)

                        Note: SubCard has a genuine boolean `span2` prop -
                        those two usages in QuotationPage are correct and
                        were left alone.

   Verified: `npx tsc --noEmit` reports 0 errors, and a real production
   build completes (266 modules transformed).


-----------------------------------------------------------------------
 6. FILES CHANGED
-----------------------------------------------------------------------

   BACKEND
     entity/Item.java ................. + officeSerialNo (unique),
                                        barcodeFormat, stickerSizeKey,
                                        stickerWidthMm, stickerHeightMm
     dto/ItemUpsertRequest.java ....... accepts both payload shapes +
                                        sticker fields; sourceType is now
                                        String (parsed leniently)
     repository/ItemRepository.java ... existsByOfficeSerialNo,
                                        findByOfficeSerialNo,
                                        maxOfficeSerialForDay,
                                        maxItemCodeForPrefix
     service/InventoryService.java .... nextItemCode(category, brand),
                                        nextOfficeSerial(),
                                        itemCodePrefix(), category/brand
                                        text resolution, sticker
                                        persistence, write-once office
                                        serial, lenient sourceType
     controller/InventoryController.java  + /items/next-code,
                                        + /items/next-office-serial
     config/DataSeeder.java ........... ensureWarehouse() + Maharagama,
                                        Seeduwa, Head Office

   FRONTEND (build fixes only - no CSS, theme or layout changes)
     App.tsx, pages/admin/AdminClientsPage.tsx,
     pages/commercial/PosPage.tsx, pages/commercial/QuotationPage.tsx,
     pages/commercial/TendersPage.tsx, pages/store/GoodsPage.tsx,
     pages/store/RequestsPage.tsx

   The Stock page itself (pages/store/StockPage.tsx) was already correct
   and needed no changes - it typechecks clean.


-----------------------------------------------------------------------
 7. HOW TO RUN
-----------------------------------------------------------------------

   BACKEND
     Start the app. ddl-auto=update adds the five new item columns and
     the seeder creates the three warehouses on boot. Nothing manual is
     required. micron-erp-stock-module-schema.sql is reference only.

     Do NOT add hibernate.dialect to application.properties.

   FRONTEND
     npm install          (jsbarcode is already in package.json)
     npm run dev          (or: npm run build)

   Log in as the store keeper or as an admin, open Store > Stock, and use
   "+ Add Stock":
     1. Pick a category - the item code fills in automatically.
     2. Fill in the item details and pick a warehouse.
     3. Press Generate for the office serial number.
     4. Pick a sticker size (or Custom, with your own width x height).
        The preview updates as you type.
     5. Print Barcode, then Add Stock to save.


-----------------------------------------------------------------------
 8. VERIFICATION PERFORMED
-----------------------------------------------------------------------

   - Frontend: `tsc --noEmit` = 0 errors; real vite production build
     completes (266 modules, dist/ produced).
   - Backend: all 163 Java files brace/paren balanced with a string- and
     comment-aware parser; every DTO accessor, repository method, entity
     setter and controller-to-service call confirmed to resolve.
   - Every API path the store frontend calls confirmed to exist in a
     backend controller.

   Not possible in this environment: `mvn compile` (no javac/JDK, and
   Maven Central is not reachable). Run it once on your machine as the
   final confirmation.
