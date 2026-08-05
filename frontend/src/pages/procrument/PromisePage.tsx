import QuotationPage, { QChannelCfg } from './QuotationPage';
const cfg: QChannelCfg = {
  channel: 'PROMISE', apiBase: '/api/proc/promises', section: 'Promise', addLabel: 'New Promise',
  dateMode: 'enter', showClosingTime: true, showPromiseWorkflow: true, showValidity: true, showUploadedBy: true,
};
export default function PromisePage() { return <QuotationPage cfg={cfg} />; }
