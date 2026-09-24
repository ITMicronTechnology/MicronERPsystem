import ReturnsWorkspace from '../common/ReturnsWorkspace';

/**
 * IT > Returns — the IT desk's door onto the shared return register.
 *
 * The desk can log returns (quantity plus a serial list, one row per serial),
 * edit or delete anything still pending, and run the repair: Start Repair,
 * Save as Draft, Complete Repair. Assigning work to technicians is IT Admin's
 * job, so no assign control here.
 */
export default function ReturnsPage() {
  return <ReturnsWorkspace source="IT" canRepair canEdit canAssign={false} title="Returns" />;
}
