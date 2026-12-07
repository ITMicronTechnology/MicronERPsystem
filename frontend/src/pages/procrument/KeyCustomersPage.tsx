<<<<<<< HEAD
import { useSearchParams } from 'react-router-dom';
import QuotationPage, { QChannelCfg } from './QuotationPage';
import KeyCustomerList from './KeyCustomerList';

/**
 * Key Customers. Two views:
 *  - Key customers — customers marked KEY on the customer register, add from
 *                    existing customers or register a new one, details with
 *                    their quotations (KeyCustomerList).
 *  - Quotations    — key customer quotations on the shared editor; the customer
 *                    dropdown lists key customers only.
 */
const cfg: QChannelCfg = {
  channel: 'KEY_CUSTOMER', apiBase: '/api/sales/quotations', usesChannelParam: true,
  section: 'Key Customers', addLabel: 'New Quotation', dateMode: 'received', showContactPerson: true,
  showValidity: true, showAddCustomer: true, showViewDetails: true, hideHeading: true, keyCustomersOnly: true,
};

export default function KeyCustomersPage() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'quotations' ? 'quotations' : 'customers';
  const show = (v: 'customers' | 'quotations') => setParams(v === 'customers' ? {} : { view: v }, { replace: true });

  return (
    <>
      <div className="seg-filter kc-switch" role="tablist" aria-label="Key Customers view">
        <button type="button" role="tab" aria-selected={view === 'customers'} className={view === 'customers' ? 'on' : ''} onClick={() => show('customers')}>
          Key customers
        </button>
        <button type="button" role="tab" aria-selected={view === 'quotations'} className={view === 'quotations' ? 'on' : ''} onClick={() => show('quotations')}>
          Quotations
        </button>
      </div>
      {view === 'customers' ? <KeyCustomerList /> : <QuotationPage cfg={cfg} />}
    </>
  );
}
=======
import QuotationPage, { QChannelCfg } from './QuotationPage';
const cfg: QChannelCfg = {
  channel: 'KEY_CUSTOMER', apiBase: '/api/sales/quotations', usesChannelParam: true,
  section: 'Key Customers', addLabel: 'Add Key Customer', dateMode: 'received', showContactPerson: true,
};
export default function KeyCustomersPage() { return <QuotationPage cfg={cfg} />; }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
