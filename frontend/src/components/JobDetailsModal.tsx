import { ReactNode, useEffect, useState } from 'react';
import DetailsModal, { DetailRow } from './DetailsModal';
import { get } from '../api/client';
import { JobDetail } from '../api/types';
import { csvDateTime } from '../lib/csv';

/**
 * "See the whole job as a pop-up."
 *
 * Opened by double-clicking a row in the Admin and IT Admin job registers, so
 * a completed or pending job can be read in full without leaving the list or
 * opening the edit form.
 *
 * The job card the register already holds covers the customer and the product;
 * what the officer actually DID lives on the technical response, which the
 * list endpoints do not carry — so the pop-up fetches /api/jobs/{id} on open
 * and shows the work below the job details. That is also where a completed
 * job's diagnosis, parts and QC result come from.
 *
 * The two registers carry slightly different rows — the admin one adds a
 * priority and an emergency flag — so this takes the union as optional fields
 * and simply leaves out whatever a given page does not have.
 */

export interface JobDetailsRow {
  id: number;
  jobNo: string;
  customerName?: string | null;
  company?: string | null;
  contactPerson?: string | null;
  contactNo?: string | null;
  reportedIssue?: string | null;
  productType?: string | null;
  productName?: string | null;
  serial?: string | null;
  quantity?: number | null;
  serials?: string[];
  invoice?: string | null;
  supportType?: string | null;
  status: string;
  createdAt: string;
  hoursOpen?: number;
  urgency?: string;
  assignedToName?: string | null;
  priority?: string | null;
  emergency?: boolean;
}

const dash = (v: string | null | undefined) => (v && v.trim() ? v : '—');

const statusLabel = (s: string) => s.replace(/_/g, ' ').toLowerCase();

const yesNo = (v: boolean | null | undefined) =>
  v === null || v === undefined ? '—' : v ? 'Yes' : 'No';

export default function JobDetailsModal({
  job, onClose, footer,
}: {
  job: JobDetailsRow;
  onClose: () => void;
  /** Page-specific actions — Edit / Delete — so this stays read-only itself. */
  footer?: ReactNode;
}) {
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    get<JobDetail>(`/api/jobs/${job.id}`)
      .then(d => { if (!cancelled) setDetail(d); })
      .catch(e => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [job.id]);

  const rows: DetailRow[] = [
    {
      label: 'Waiting',
      value: job.status === 'COMPLETED'
        ? 'Closed'
        : job.hoursOpen === undefined ? '—' : `${job.hoursOpen}h open`,
    },
    { label: 'Assigned to', value: dash(job.assignedToName) },
    { label: 'Opened', value: csvDateTime(job.createdAt) || '—' },

    { label: 'Customer', value: dash(job.customerName) },
    { label: 'Company', value: dash(job.company) },
    { label: 'Contact person', value: dash(job.contactPerson) },
    {
      label: 'Contact no',
      value: job.contactNo
        ? <a className="mono" href={`tel:${job.contactNo}`}>{job.contactNo}</a>
        : '—',
    },

    { label: 'Product type', value: dash(job.productType) },
    { label: 'Product', value: dash(job.productName) },
    { label: 'Quantity', value: job.quantity == null ? '—' : String(job.quantity) },
    {
      label: job.serials && job.serials.length > 1 ? `Serials (${job.serials.length})` : 'Serial',
      value: job.serials && job.serials.length > 0
        ? (
          <span className="mono">
            {job.serials.map((sn, i) => <div key={`${sn}-${i}`}>{sn}</div>)}
          </span>
        )
        : <span className="mono">{dash(job.serial)}</span>,
      full: !!(job.serials && job.serials.length > 1),
    },
    { label: 'Invoice', value: <span className="mono">{dash(job.invoice)}</span> },
    { label: 'Support type', value: dash(job.supportType) },
  ];

  if (job.priority !== undefined) {
    rows.splice(2, 0, {
      label: 'Level',
      value: (
        <span className={`pill pill-${job.priority ?? 'MEDIUM'}`}>
          {(job.priority ?? 'MEDIUM').toLowerCase()}
        </span>
      ),
    });
  }

  rows.push({ label: 'Reported issue', value: dash(job.reportedIssue), full: true });

  const r = detail?.response ?? null;
  const done = job.status === 'COMPLETED';

  return (
    <DetailsModal
      title={job.jobNo}
      subtitle={[job.customerName, job.company].filter(Boolean).join(' · ') || undefined}
      rows={rows}
      footer={footer}
      className={`job-modal s-${job.status}`}
      onClose={onClose}
    >
      <div className="job-work">
        <div className="job-section">
          <span>{done ? 'Completion details' : 'Work so far'}</span>
        </div>

        {error && <div className="error">{error}</div>}
        {loading && <div className="muted" style={{ fontSize: 12.5 }}>Loading…</div>}

        {!loading && !error && !r && (
          <div className="muted" style={{ fontSize: 12.5 }}>
            No technical response recorded yet — the officer has not started this job.
          </div>
        )}

        {!loading && !error && r && (
          <>
            {r.draft && (
              <div className="muted" style={{ fontSize: 11.5, marginBottom: 8 }}>
                Saved as a draft — the officer has not submitted this yet.
              </div>
            )}
            {/* Same dm-* markup DetailsModal uses for its own rows, so the
                work section reads identically to the job details above. */}
            <div className="dm-grid">
              <div className="dm-row full">
                <span className="dm-k">Problem found</span>
                <span className="dm-v">{dash(r.problemFound)}</span>
              </div>
              <div className="dm-row full">
                <span className="dm-k">Given solution</span>
                <span className="dm-v">{dash(r.givenSolution)}</span>
              </div>
              <div className="dm-row">
                <span className="dm-k">Parts used</span>
                <span className="dm-v">{dash(r.updatedParts)}</span>
              </div>
              <div className="dm-row">
                <span className="dm-k">Part serial numbers</span>
                <span className="dm-v mono">{dash(r.serialNumbers)}</span>
              </div>
              <div className="dm-row">
                <span className="dm-k">Invoice</span>
                <span className="dm-v mono">{dash(r.invoice)}</span>
              </div>
              <div className="dm-row">
                <span className="dm-k">Testing</span>
                <span className="dm-v">{dash(r.testing)}</span>
              </div>
              <div className="dm-row">
                <span className="dm-k">QC pass</span>
                <span className="dm-v">{yesNo(r.qcPass)}</span>
              </div>
              <div className="dm-row">
                <span className="dm-k">Job completed</span>
                <span className="dm-v">{yesNo(r.jobCompleted)}</span>
              </div>
              <div className="dm-row">
                <span className="dm-k">{done ? 'Completed on' : 'Last updated'}</span>
                <span className="dm-v">{csvDateTime(r.updatedAt) || '—'}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </DetailsModal>
  );
}
