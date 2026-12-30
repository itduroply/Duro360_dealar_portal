import AreaChart from '../../components/Charts/AreaChart.jsx';
import ColumnChart from '../../components/Charts/ColumnChart.jsx';
import LineChart from '../../components/Charts/LineChart.jsx';
import BarList from '../../components/Charts/BarList.jsx';
import StackedBar from '../../components/Charts/StackedBar.jsx';

// Draws a report's `chart` config (see reportDefinitions.js) with the matching chart.
export default function ReportChart({ chart, height = 220 }) {
  switch (chart.type) {
    case 'area':
      return <AreaChart labels={chart.labels} series={chart.series} format={chart.format} height={height} />;
    case 'column':
      return <ColumnChart labels={chart.labels} series={chart.series} format={chart.format} colors={chart.colors} maxBar={chart.maxBar} height={height} animate />;
    case 'line':
      return <LineChart labels={chart.labels} series={chart.series} format={chart.format} height={height} />;
    case 'bars':
      return <BarList rows={chart.rows} format={chart.format} />;
    case 'stacked':
      return (
        <div className="py-6">
          <StackedBar parts={chart.parts} format={chart.format} />
        </div>
      );
    default:
      return null;
  }
}

// Legend entries for charts with 2+ series (single-series charts are named by their title).
export function legendFor(chart) {
  if (chart.series?.length > 1) {
    return chart.series.map((s) => ({ name: s.name, color: s.color, shape: chart.type === 'line' || chart.type === 'area' ? 'line' : 'box' }));
  }
  return [];
}
