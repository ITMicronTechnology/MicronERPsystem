<<<<<<< HEAD
import { useState } from 'react';
import QuotationPage, { QChannelCfg } from './QuotationPage';
import TendersPage from './TendersPage';

/**
 * Email & Post covers both kinds of enquiry that arrive by mail: quotations and
 * tenders. The tab keeps them in one place — the Tender tab renders the same
 * tender register as /procurement/tenders, so nothing is duplicated.
 */
=======
import QuotationPage, { QChannelCfg } from './QuotationPage';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
const cfg: QChannelCfg = {
  channel: 'EMAIL_POST', apiBase: '/api/sales/quotations', usesChannelParam: true,
  section: 'Email & Post', addLabel: 'New Quotation', dateMode: 'received',
  showReceivedMode: true, showContactNo: true, showClosingTime: true, showSendingMethod: true,
  showValidity: true, showCommission: true, showComplementary: true,
<<<<<<< HEAD
  showAddCustomer: true, showViewDetails: true, hideHeading: true,
};

type View = 'QUOTATION' | 'TENDER';

export default function EmailPostPage() {
  const [view, setView] = useState<View>('QUOTATION');
  return (
    <>
      <div className="tabs" style={{ marginBottom: 16 }}>
        <button className={`tab${view === 'QUOTATION' ? ' active' : ''}`} onClick={() => setView('QUOTATION')}>Quotation</button>
        <button className={`tab${view === 'TENDER' ? ' active' : ''}`} onClick={() => setView('TENDER')}>Tender</button>
      </div>
      {view === 'QUOTATION' ? <QuotationPage cfg={cfg} /> : <TendersPage />}
    </>
  );
}
=======
};
export default function EmailPostPage() { return <QuotationPage cfg={cfg} />; }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
