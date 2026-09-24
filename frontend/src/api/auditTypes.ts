/* ===== User activity (audit trail) — GET /api/admin/audit =====
 *
 * Two kinds of row: logins written by the auth service, and every
 * state-changing request written by the audit filter. Admin and System Admin
 * see everyone; the IT Admin console passes ?department=IT so that role only
 * ever sees its own department's users.
 */

export type AuditAction = 'LOGIN' | 'LOGIN_FAILED' | 'CREATE' | 'UPDATE' | 'DELETE';

export interface AuditLog {
  id: number;
  username: string;
  roleName: string | null;
  department: string | null;
  fullName: string | null;
  action: AuditAction;
  module: string | null;
  httpMethod: string | null;
  path: string | null;
  statusCode: number | null;
  details: string | null;
  ipAddress: string | null;
  at: string;
}

/** KPI tiles + the trail itself, newest first and already filtered. */
export interface AuditSummaryResponse {
  totalLogins: number;
  loginsToday: number;
  failedLoginsThisMonth: number;
  changesThisMonth: number;
  entries: AuditLog[];
}

/** Green for a good login, red for a refused one, neutral for edits. */
export const auditBadge = (a: AuditAction) =>
  a === 'LOGIN' ? 'badge b-COMPLETED'
    : a === 'LOGIN_FAILED' ? 'badge b-red'
      : 'badge b-IN_PROGRESS';

export const actionLabel = (a: AuditAction) =>
  a === 'LOGIN_FAILED' ? 'Login failed' : a.charAt(0) + a.slice(1).toLowerCase();

/** 2xx is fine, anything else is worth showing in red. */
export const statusColor = (code: number | null) =>
  code == null ? 'var(--muted)' : code < 300 ? 'var(--green)' : 'var(--red)';
