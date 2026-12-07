/* Messages & notifications — /api/messages (every signed-in user). */

export type MessageKind = 'JOB' | 'UPDATE' | 'MESSAGE';

export interface AppMessage {
  id: number;
  kind: MessageKind;
  module: 'IT' | 'LOGISTICS' | 'PROCUREMENT' | 'ACCOUNTS' | 'GENERAL' | string;
  subject: string;
  body: string | null;
  refNo: string | null;
  link: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
  senderId: number | null;
  senderName: string;
  recipientId: number | null;
  recipientName: string | null;
}

export interface Person {
  id: number; name: string; designation: string; department: string;
  /** Active in the ERP in the last couple of minutes. */
  online: boolean;
  lastSeenAt: string | null;
  /** Unread messages this person sent me. */
  unread: number;
  image: string | null;
  /** Latest message with this person (either direction) — the list is ordered by it. */
  lastMessageAt: string | null;
  lastMessage: string | null;
  lastFromMe: boolean;
}

export const MESSAGES_URL = '/api/messages';

export const KIND_LABEL: Record<string, string> = { JOB: 'New job', UPDATE: 'Update', MESSAGE: 'Message' };
export const MODULE_LABEL: Record<string, string> = {
  IT: 'IT', LOGISTICS: 'Logistics', PROCUREMENT: 'Procurement', ACCOUNTS: 'Accounts', GENERAL: 'General',
  LEAVE: 'Leave', STORE: 'Store',
};

/** "5 min ago" style time for lists. */
export function ago(iso: string | null | undefined): string {
  if (!iso) return '';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString('en-GB');
}

/** Fired after messages are read elsewhere, so the top-bar count refreshes at once. */
export const MESSAGES_CHANGED = 'micron:messages-changed';
export const announceMessagesChanged = () => window.dispatchEvent(new Event(MESSAGES_CHANGED));
