=====================================================================
 PHASE 5 — SERVICE & WARRANTY  (backend only)
 Unified service tickets + legacy migration + warranty claims
=====================================================================

Upgrade in place — replace the whole micron-backend folder, same
micron_erp database. Existing data is preserved and the legacy
support_job / cm_intake tables are LEFT INTACT (not dropped).

New tables (auto-created on startup):
  service_requests, service_tickets, service_reports,
  service_parts_used, service_job_movements, warranty_claims

=====================================================================
 THE UNIFIED MODEL
=====================================================================
Both the old repair jobs (support_job) and the Customer Management
intake pipeline (cm_intake) are replaced by ONE model:

  SERVICE REQUEST  – who/what came in (client or walk-in contact,
                     product, reported issue, CM condition checks).
                     A request can hold ONE or MORE tickets.
    └─ SERVICE TICKET   – the actual work item, with a unified status
                          pipeline, priority, assignee, diagnosis /
                          work summary and labour + parts charges.
         ├─ SERVICE REPORT       – technician write-ups + QC flags.
         ├─ SERVICE PART USED     – parts consumed; stock items deduct
                                    from inventory (OUT) and roll into
                                    the ticket's parts charge.
         └─ SERVICE JOB MOVEMENT  – append-only audit trail of every
                                    status change (from → to, note, who).

Unified ticket status pipeline (replaces JobStatus AND IntakeStage):
  OPEN → DIAGNOSIS → IN_PROGRESS → ON_HOLD → READY → DELIVERED
       → CLOSED / CANCELLED

=====================================================================
 ONE-TIME LEGACY MIGRATION  (runs automatically in DataSeeder)
=====================================================================
On startup the seeder copies legacy jobs onto the new model:

  support_job → service_request (source MIGRATED_JOB) + service_ticket
      status: PENDING→OPEN, IN_PROGRESS→IN_PROGRESS, COMPLETED→CLOSED
      assignee, acceptedAt and completedAt(→closedAt) are preserved.

  cm_intake   → service_request (source MIGRATED_CM) + service_ticket
      stage:  INTAKE→OPEN, DIAGNOSIS→DIAGNOSIS, REPAIR→IN_PROGRESS,
              READY→READY, DELIVERED→DELIVERED
      condition checks + accessory checkboxes are carried over.

  * legacyRef on each new request stores the original jobNo.
  * IDEMPOTENT: a legacy record is skipped when its jobNo already
    exists as a legacyRef, so restarts never create duplicates and
    jobs added later are picked up on the next boot.
  * original createdAt timestamps are preserved.
  * the legacy tables are NOT modified or dropped.

=====================================================================
 WARRANTY CLAIMS  (draw on the Phase 4 auto-created warranties)
=====================================================================
A claim is raised against a WARRANTY created back in Phase 4 (when an
invoice was posted per serial). Look the warranty up by id or number.

  Claim status: SUBMITTED → UNDER_REVIEW → APPROVED / REJECTED → RESOLVED

  On APPROVED with spawnTicket=true, a FREE service request + ticket
  is created automatically (source WARRANTY_CLAIM, type WARRANTY,
  HIGH priority), pre-filled from the warranty (client, item, serial,
  invoice). Claim and ticket are cross-linked both ways.

=====================================================================
 ENDPOINTS  (/api/service/** — roles: SYSTEM_ADMIN, ADMIN, IT_OFFICER)
=====================================================================
  GET  /api/service/overview                KPIs + recent tickets

  Requests
    GET  /requests · GET /requests/{id}
    GET  /requests/{id}/tickets
    POST /requests            ServiceRequestReq (below); set createTicket
                              =true to open the first ticket immediately
    POST /requests/{id}/tickets   { assignToId?, priority? }

  Tickets
    GET  /tickets · GET /tickets/{id}
    GET  /tickets/{id}/reports · GET /tickets/{id}/movements
    PUT  /tickets/{id}            TicketUpdateReq { diagnosis, workSummary,
                                   labourCharge, priority, assignToId }
    PUT  /tickets/{id}/accept     { employeeId? }  (technician takes it)
    PUT  /tickets/{id}/status     { status, note } (validated + logged)
    POST /tickets/{id}/reports    ServiceReportReq { problemFound,
                                   workPerformed, partsRequired,
                                   qcDiagnostics, qcInspection, technician }
    POST /tickets/{id}/parts      PartUsedReq { itemId?, warehouseId?,
                                   description?, quantity, unitPrice?,
                                   serials? }
                                   – with itemId + warehouseId the part is
                                     issued from stock (OUT); without itemId
                                     it's a free-text/labour line.

  Warranty claims
    GET  /claims · GET /claims/{id}
    POST /claims                  WarrantyClaimReq { warrantyId? OR
                                   warrantyNo?, claimDate?, issueDescription }
    PUT  /claims/{id}/resolve      ClaimResolveReq { status, resolutionNotes?,
                                   spawnTicket?, assignToId? }

=====================================================================
 QUICK TEST CHECKLIST
=====================================================================
[ ] Start backend. Console shows the Phase 5 migration line IF you had
    any legacy support_job / cm_intake rows (e.g.
    "[seeder] Phase 5 service migration: N support job(s) and M CM intake(s)").
[ ] GET /api/service/tickets → migrated jobs appear as tickets with the
    mapped statuses; GET /requests shows source MIGRATED_JOB / MIGRATED_CM
    and legacyRef = original jobNo.
[ ] Restart → migration line does NOT reappear (idempotent, no dupes).
[ ] POST /requests { contactName, reportedIssue, createTicket:true } →
    SR-xxxxx + TKT-xxxxx (status OPEN, a movement row logged).
[ ] PUT /tickets/{id}/accept {employeeId} → assignee set, status IN_PROGRESS.
[ ] POST /tickets/{id}/parts { itemId, warehouseId, quantity:1 } → stock
    drops by 1 (check /api/inv/transactions for an OUT vs the ticket no),
    ticket partsCharge increases.
[ ] PUT /tickets/{id}/status {status:"READY", note:"QC passed"} → movement
    logged; then "DELIVERED" sets closedAt.
[ ] Warranty claim: take a WR-xxxxx from Phase 4 (GET /api/sales/warranties),
    POST /claims { warrantyNo:"WR-00001", issueDescription:"..." } → WC-xxxxx.
[ ] PUT /claims/{id}/resolve { status:"APPROVED", spawnTicket:true } →
    a free WARRANTY ticket (HIGH) appears, linked to the claim.

=====================================================================
 NOTES
=====================================================================
* Parts issue stock through the SAME InventoryService engine used by
  procurement and sales, so stock can never go negative and every
  movement is auditable.
* Closing/cancelling guards: a CLOSED or DELIVERED ticket can't change
  status again.
* This is the last major backend phase. Phase 6 (Returns / audit log /
  reporting) and the Phase 5 FRONTEND remain.
