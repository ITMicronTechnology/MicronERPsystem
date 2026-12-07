import QuotationPage, { QChannelCfg } from './QuotationPage';
const cfg: QChannelCfg = {
<<<<<<< HEAD
  channel: 'PROMISE', apiBase: '/api/proc/promises', section: 'Promise', addLabel: 'New Promise', hideHeading: true,
=======
  channel: 'PROMISE', apiBase: '/api/proc/promises', section: 'Promise', addLabel: 'New Promise',
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
  dateMode: 'enter', showClosingTime: true, showPromiseWorkflow: true, showValidity: true, showUploadedBy: true,
};
export default function PromisePage() { return <QuotationPage cfg={cfg} />; }
