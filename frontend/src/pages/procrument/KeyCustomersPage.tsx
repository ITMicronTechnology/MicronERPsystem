import QuotationPage, { QChannelCfg } from './QuotationPage';
const cfg: QChannelCfg = {
  channel: 'KEY_CUSTOMER', apiBase: '/api/sales/quotations', usesChannelParam: true,
  section: 'Key Customers', addLabel: 'Add Key Customer', dateMode: 'received', showContactPerson: true,
};
export default function KeyCustomersPage() { return <QuotationPage cfg={cfg} />; }
