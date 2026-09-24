import ReturnsWorkspace from '../common/ReturnsWorkspace';

/**
 * Logistics > Returns — log what came back off the van and watch it through
 * the bench. Logistics can add return items and follow the pending / in
 * progress / completed stages, but the repair itself belongs to IT, so there
 * are no repair, edit or delete controls (the server enforces this too).
 */
export default function LogisticsReturnsPage() {
  return (
    <ReturnsWorkspace source="LOGISTICS" canRepair={false} canEdit={false} canAssign={false} title="Returns" />
  );
}
