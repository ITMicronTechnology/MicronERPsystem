import ReturnsWorkspace from '../common/ReturnsWorkspace';

/**
 * IT Admin > Returns & Repairs — the same register as the IT desk, plus the
 * power to assign each returned unit to an IT department technician.
 */
export default function ItAdminReturnsPage() {
  return <ReturnsWorkspace source="IT_ADMIN" canRepair canEdit canAssign title="Returns & Repairs" />;
}
