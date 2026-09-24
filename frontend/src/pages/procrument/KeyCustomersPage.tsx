import QuotationPage, { QChannelCfg } from './QuotationPage';

/**
 * Key customer quotations. Everything this screen needs — the MT/MTH entity
 * dropdown and auto "Our Reference" on the Quotation Letter card, the inline
 * "Add customer" form and the read-only "View details" panel — is configuration
 * on the shared editor, so nothing is duplicated here.
 */
const cfg: QChannelCfg = {
  channel: 'KEY_CUSTOMER', apiBase: '/api/sales/quotations', usesChannelParam: true,
  section: 'Key Customers', addLabel: 'Add Key Customer', dateMode: 'received', showContactPerson: true,
  showValidity: true, showAddCustomer: true, showViewDetails: true,
};
export default function KeyCustomersPage() { return <QuotationPage cfg={cfg} />; }
