import { useEffect, useMemo, useState } from 'react';
import ModulePage from '../../components/ModulePage/ModulePage.jsx';
import Panel from '../../components/ModulePage/Panel.jsx';
import DataTable from '../../components/ModulePage/DataTable.jsx';
import Alert from '../../components/common/Alert.jsx';
import { outstandingApi } from '../../api/outstandingApi.js';
import { AGEING_BUCKETS, buildAccount } from '../../utils/outstanding.js';
import { formatCount, formatDate, formatLakh, formatRupees } from '../../utils/format.js';

const RUPEES_PER_LAC = 100000;
const lacs = (rupees) => rupees / RUPEES_PER_LAC;

const BUCKET_STYLE = { '0–30': 'bg-success-500', '31–60': 'bg-warning-400', '61–90': 'bg-orange-500', '90+': 'bg-error-500' };

function AgeingBuckets({ account, items }) {
  return (
    <Panel title="Debtors Ageing">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {AGEING_BUCKETS.map((b) => (
          <div key={b} className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
            <span className={`mb-3 block h-1 w-10 rounded-full ${BUCKET_STYLE[b]}`} aria-hidden="true" />
            <p className="text-theme-xs font-medium text-gray-500">{b} Days</p>
            <p className="mt-0.5 text-xl font-semibold text-gray-800">
              {formatLakh(lacs(account.buckets[b]))}
            </p>
            <p className="mt-1 text-theme-xs text-gray-400">{formatCount(items.filter((i) => i.bucket === b).length)} items</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

const COLUMNS = [
  { key: 'docType', label: 'Doc Type' },
  { key: 'docNo', label: 'Document No.' },
  { key: 'documentDate', label: 'Document Date', render: (r) => formatDate(r.documentDate) },
  { key: 'dueDate', label: 'Due Date', render: (r) => formatDate(r.dueDate) },
  {
    key: 'daysOverdue',
    label: 'Days Overdue',
    align: 'right',
    render: (r) => (r.daysOverdue > 0 ? <span className="font-medium text-error-600">{r.daysOverdue}</span> : '—'),
  },
  { key: 'bucket', label: 'Age (Days)' },
  { key: 'balance', label: 'Balance Due', align: 'right', render: (r) => formatRupees(r.balance) },
];

// The Dealer's own dues: debtors ageing and each open item, from this
// project's copy of App Launcher's `customer_outstanding`.
export default function DealerOutstanding() {
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    outstandingApi
      .listMine()
      .then((data) => !cancelled && setRows(data))
      .catch((err) => !cancelled && setError(err.message || 'Could not load your outstanding.'))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const { account, items } = useMemo(() => buildAccount(rows), [rows]);

  return (
    <ModulePage
      title="Outstanding"
      live
    >
      {error && <Alert variant="error">{error}</Alert>}
      {account && <AgeingBuckets account={account} items={items} />}
      <DataTable
        title="Open Items"
        rows={items}
        tabs={['All', 'Overdue', ...AGEING_BUCKETS]}
        tabMatch={(r, tab) => (tab === 'Overdue' ? r.daysOverdue > 0 : r.bucket === tab)}
        searchPlaceholder="Search document no."
        searchFields={['docNo']}
        columns={COLUMNS}
        pageSize={10}
        empty={{
          icon: 'outstanding',
          title: isLoading ? 'Loading outstanding…' : 'Nothing outstanding',
          hint: isLoading ? undefined : 'Your open invoices and balances will show here.',
        }}
      />
    </ModulePage>
  );
}
