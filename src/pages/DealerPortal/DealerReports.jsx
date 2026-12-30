import { useMemo, useState } from 'react';
import ModulePage, { TabBar } from '../../components/ModulePage/ModulePage.jsx';
import EmptyState from '../../components/ModulePage/EmptyState.jsx';
import { ORDINAL_BLUE, SERIES_COLORS } from '../../components/Charts/chartTheme.js';
import { TABLE, TABLE_HEAD, TABLE_ROW, TD, TD_PRIMARY, TH } from '../../components/common/tableStyles.js';
import { NAV_ICONS } from '../../components/Sidebar/navIcons.jsx';
import ReportChart, { legendFor } from '../Reports/ReportChart.jsx';
import { AGEING_BUCKETS } from '../../data/sample/dealerSample.js';
import { downloadCsv } from '../../utils/csv.js';
import { formatCount, formatLacs, formatLakh, formatRupeeWhole, monthLabel } from '../../utils/format.js';
import { useDealerPortal } from './useDealerPortal.js';

const [BLUE, ORANGE] = SERIES_COLORS;
const RANGES = { '3 Months': 3, '6 Months': 6 };
const sum = (list) => list.reduce((s, v) => s + v, 0);
const share = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '—');

// Report definitions for one Dealer, built from that Dealer's own data. Each
// `build` returns:
//   hero   { label, value, unit }: the one figure the report is about
//   stats  the supporting figures, listed under it
//   chart  drawn by ReportChart
//   table  { columns, rows, total }: the same figures in rows; rows go to the CSV
function dealerReports(sample) {
  const { monthly, account } = sample;
  const last = (list, n) => list.slice(-n);
  return [
    {
      name: 'Purchases by Month',
      icon: 'orders',
      about: 'Order value placed with Duroply each month.',
      monthly: true,
      build: (n) => {
        const labels = last(monthly.months, n).map(monthLabel);
        const values = last(monthly.purchases, n);
        const counts = last(monthly.orderCount, n);
        const best = values.indexOf(Math.max(...values));
        return {
          hero: { label: 'Order value', value: formatRupeeWhole(sum(values)), unit: 'Lakh' },
          stats: [
            { label: 'Orders', value: formatCount(sum(counts)) },
            { label: 'Average per month', value: formatLakh(sum(values) / n) },
            { label: 'Highest month', value: labels[best], note: formatLakh(values[best]) },
          ],
          chart: { type: 'area', title: 'Order value by month', subtitle: '₹ in Lakh', labels, series: [{ name: 'Order value', color: BLUE, values }], format: formatLakh },
          table: {
            columns: ['Month', 'Orders', 'Order Value (₹ Lakh)'],
            rows: labels.map((m, i) => [m, counts[i], formatLacs(values[i])]),
            total: ['Total', formatCount(sum(counts)), formatLacs(sum(values))],
          },
        };
      },
    },
    {
      name: 'Invoiced vs Paid',
      icon: 'payments',
      about: 'Invoice value raised and payments made each month.',
      monthly: true,
      build: (n) => {
        const labels = last(monthly.months, n).map(monthLabel);
        const invoiced = last(monthly.invoiced, n);
        const paid = last(monthly.paid, n);
        return {
          hero: { label: 'Paid against invoiced', value: share(sum(paid), sum(invoiced)) },
          stats: [
            { label: 'Invoiced', value: formatLakh(sum(invoiced)) },
            { label: 'Paid', value: formatLakh(sum(paid)) },
            { label: 'Invoiced less paid', value: formatLakh(sum(invoiced) - sum(paid)) },
          ],
          chart: {
            type: 'area',
            title: 'Invoiced and paid by month',
            subtitle: '₹ in Lakh',
            labels,
            series: [
              { name: 'Invoiced', color: BLUE, values: invoiced },
              { name: 'Paid', color: ORANGE, values: paid },
            ],
            format: formatLakh,
          },
          table: {
            columns: ['Month', 'Invoiced (₹ Lakh)', 'Paid (₹ Lakh)'],
            rows: labels.map((m, i) => [m, formatLacs(invoiced[i]), formatLacs(paid[i])]),
            total: ['Total', formatLacs(sum(invoiced)), formatLacs(sum(paid))],
          },
        };
      },
    },
    {
      name: 'Outstanding Ageing',
      icon: 'outstanding',
      about: 'Current outstanding split by debtors ageing buckets.',
      build: () => {
        const { outstanding, overdue, buckets } = account;
        return {
          hero: { label: 'Outstanding', value: formatRupeeWhole(outstanding), unit: 'Lakh' },
          stats: [
            { label: 'Overdue', value: formatLakh(overdue), note: `${share(overdue, outstanding)} of outstanding` },
            { label: 'Over 90 days', value: formatLakh(buckets['90+']), note: `${share(buckets['90+'], outstanding)} of outstanding` },
          ],
          chart: {
            type: 'column',
            title: 'Outstanding by age',
            subtitle: 'By age of document, ₹ in Lakh',
            labels: AGEING_BUCKETS.map((b) => `${b} Days`),
            series: [{ name: 'Outstanding', color: BLUE, values: AGEING_BUCKETS.map((b) => buckets[b]) }],
            colors: ORDINAL_BLUE, // older debt = darker
            maxBar: 44,
            format: formatLakh,
          },
          table: {
            columns: ['Age (Days)', 'Share', 'Outstanding (₹ Lakh)'],
            rows: AGEING_BUCKETS.map((b) => [b, share(buckets[b], outstanding), formatLacs(buckets[b])]),
            total: ['Total', outstanding ? '100%' : '—', formatLacs(outstanding)],
          },
        };
      },
    },
  ];
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
      <path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M3.5 14.5v1a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The report's figures in one line above the chart: the main figure first and
// larger, then the supporting ones, split by thin rules.
function Headline({ hero, stats, period, icon: Icon }) {
  return (
    <div className="grid grid-cols-1 gap-5 border-b border-gray-100 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] lg:items-center">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 [&_svg]:h-7 [&_svg]:w-7">
          <Icon />
        </span>
        <div className="min-w-0">
          <p className="text-theme-sm font-medium text-gray-600">{hero.label}</p>
          <p className="mt-1 flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-4xl font-semibold leading-none tracking-tight text-gray-900">{hero.value}</span>
            {hero.unit && <span className="text-theme-sm text-gray-500">{hero.unit}</span>}
          </p>
          <p className="mt-1.5 text-theme-xs text-gray-500">{period}</p>
        </div>
      </div>
      <dl className={`grid grid-cols-1 gap-y-3 sm:gap-y-0 ${stats.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        {stats.map((s) => (
          <div key={s.label} className="flex items-baseline justify-between gap-3 sm:block sm:self-stretch sm:border-l sm:border-gray-200 sm:px-4">
            <dt className="text-theme-xs font-medium text-gray-500">{s.label}</dt>
            <dd className="text-right sm:mt-1 sm:text-left">
              <span className="block whitespace-nowrap text-lg font-semibold text-gray-800">{s.value}</span>
              {s.note && <span className="block text-theme-xs text-gray-500">{s.note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ChartArea({ chart }) {
  const legend = legendFor(chart);
  return (
    <div className="flex min-w-0 flex-col p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-gray-800">{chart.title}</h3>
          <p className="mt-0.5 text-theme-xs text-gray-500">{chart.subtitle}</p>
        </div>
        {legend.length > 0 && (
          <ul className="flex flex-wrap gap-4">
            {legend.map((l) => (
              <li key={l.name} className="flex items-center gap-2 text-theme-xs font-medium text-gray-600">
                <span className="h-0.5 w-4 rounded-full" style={{ background: l.color }} aria-hidden="true" />
                {l.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      <ReportChart chart={chart} />
    </div>
  );
}

function DetailTable({ table }) {
  const align = (i) => (i > 0 ? 'text-right tabular-nums' : '');
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <h3 className="px-5 py-4 text-base font-semibold text-gray-800 sm:px-6">Details</h3>
      <div className="custom-scrollbar overflow-x-auto border-t border-gray-100">
        <table className={TABLE}>
          <thead className={TABLE_HEAD}>
            <tr>
              {table.columns.map((c, i) => (
                <th key={c} className={`${TH} ${align(i)}`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row[0]} className={TABLE_ROW}>
                {row.map((cell, i) => (
                  <td key={table.columns[i]} className={`${TD} ${i === 0 ? TD_PRIMARY : align(i)}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-200 bg-gray-50">
              {table.total.map((cell, i) => (
                <td key={table.columns[i]} className={`${TD} ${align(i)}`}>
                  <span className="font-semibold text-gray-800">{cell}</span>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

// Dealer reports: one tab per report, then its figures above the chart,
// and the same figures in a table.
export default function DealerReports() {
  const { dealer, sample } = useDealerPortal();
  const reports = useMemo(() => dealerReports(sample), [sample]);
  const [activeName, setActiveName] = useState(reports[0].name);
  const [range, setRange] = useState('6 Months');
  const hasData = Boolean(sample.account);

  const report = reports.find((r) => r.name === activeName);
  const view = useMemo(() => (hasData ? report.build(RANGES[range]) : null), [hasData, report, range]);
  const icons = Object.fromEntries(reports.map((r) => [r.name, NAV_ICONS[r.icon]]));

  return (
    <ModulePage title="Reports">
      <TabBar tabs={reports.map((r) => r.name)} active={activeName} onChange={setActiveName} icons={icons} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-theme-sm text-gray-500">{report.about}</p>
        <div className="flex items-center gap-2">
          {report.monthly && <TabBar tabs={Object.keys(RANGES)} active={range} onChange={setRange} />}
          <button
            type="button"
            disabled={!view}
            onClick={() => downloadCsv(`${report.name} ${dealer.code}`, view.table)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-theme-sm font-medium text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <DownloadIcon />
            Download CSV
          </button>
        </div>
      </div>

      {view ? (
        <>
          <section
            key={activeName}
            className="animate-fade-in-up overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-sm"
          >
            <Headline icon={icons[activeName]} hero={view.hero} stats={view.stats} period={report.monthly ? `Last ${range.toLowerCase()}` : 'As of now'} />
            <ChartArea chart={view.chart} />
          </section>
          <DetailTable table={view.table} />
        </>
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white">
          <EmptyState icon="reports" title="No data yet" hint="This report will fill in once your account data is connected." />
        </div>
      )}
    </ModulePage>
  );
}
