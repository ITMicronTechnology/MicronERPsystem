import QuotationPage, { QChannelCfg } from './QuotationPage';
const cfg: QChannelCfg = {
  channel: 'EMAIL_POST', apiBase: '/api/sales/quotations', usesChannelParam: true,
  section: 'Email & Post', addLabel: 'New Quotation', dateMode: 'received',
  showReceivedMode: true, showContactNo: true, showClosingTime: true, showSendingMethod: true,
  showValidity: true, showCommission: true, showComplementary: true,
};
export default function EmailPostPage() { return <QuotationPage cfg={cfg} />; }
