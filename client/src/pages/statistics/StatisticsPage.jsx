import { useEffect, useRef, useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { stats } from '../../api';
import { Button, ErrorBox, Loading, StatCard } from '../../components/ui';
import {
  getCurrentMonthRange,
  getCurrentYearRange,
  getLast3MonthsRange,
} from '../../utils/dates';
import { formatDateShort, formatLei, formatSignedLei } from '../../utils/format';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const PRESETS = [
  { id: 'month', label: 'Luna aceasta', getRange: getCurrentMonthRange },
  { id: '3months', label: 'Ultimele 3 luni', getRange: getLast3MonthsRange },
  { id: 'year', label: 'Anul acesta', getRange: getCurrentYearRange },
  { id: 'custom', label: 'Personalizat', getRange: null },
];

const CATEGORY_SHADES = [
  '#000000',
  '#374151',
  '#4b5563',
  '#6b7280',
  '#9ca3af',
  '#d1d5db',
];

export default function StatisticsPage() {
  const [initialRange] = useState(() => getCurrentMonthRange());
  const [preset, setPreset] = useState('month');
  const [from, setFrom] = useState(initialRange.from);
  const [to, setTo] = useState(initialRange.to);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const requestIdRef = useRef(0);

  async function fetchStats(range) {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const result = await stats.get(range);
      if (requestId === requestIdRef.current) {
        setData(result);
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(err.message || 'Nu s-au putut încărca statisticile.');
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    let active = true;
    stats
      .get(initialRange)
      .then((result) => {
        if (active) {
          setData(result);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Nu s-au putut încărca statisticile.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      requestIdRef.current += 1;
    };
  }, [initialRange]);

  function handlePresetClick(p) {
    setPreset(p.id);
    if (p.getRange) {
      const range = p.getRange();
      setFrom(range.from);
      setTo(range.to);
      fetchStats(range);
    }
  }

  function handleFromChange(e) {
    setPreset('custom');
    setFrom(e.target.value);
  }

  function handleToChange(e) {
    setPreset('custom');
    setTo(e.target.value);
  }

  function handleApply() {
    if (!from || !to || from > to) {
      setError('Data de început trebuie să fie înainte de data de sfârșit.');
      return;
    }
    fetchStats({ from, to });
  }

  async function handleExport() {
    if (!from || !to || from > to) {
      setError('Data de început trebuie să fie înainte de data de sfârșit.');
      return;
    }
    try {
      setExporting(true);
      setError('');
      await stats.exportCsv({ from, to });
    } catch (err) {
      setError(err.message || 'Eroare la exportul CSV.');
    } finally {
      setExporting(false);
    }
  }

  const categoryChartData = data
    ? {
        labels: data.byCategory.map((c) => c.name),
        datasets: [
          {
            label: 'Cheltuieli',
            data: data.byCategory.map((c) => c.total),
            backgroundColor: data.byCategory.map(
              (_, i) => CATEGORY_SHADES[i % CATEGORY_SHADES.length]
            ),
          },
        ],
      }
    : null;

  const categoryChartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const item = data?.byCategory[ctx.dataIndex];
            return item
              ? `${formatLei(item.total)} (${item.percent}%)`
              : formatLei(ctx.parsed.x);
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: '#e5e7eb' },
        ticks: { color: '#4b5563' },
      },
      y: {
        grid: { display: false },
        ticks: { color: '#000000' },
      },
    },
  };

  const dailyChartData = data
    ? {
        labels: data.byDay.map((d) => formatDateShort(d.date)),
        datasets: [
          {
            label: 'Cheltuieli',
            data: data.byDay.map((d) => d.expense),
            backgroundColor: '#000000',
          },
          {
            label: 'Venituri',
            data: data.byDay.map((d) => d.income),
            backgroundColor: '#d1d5db',
          },
        ],
      }
    : null;

  const dailyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${formatLei(ctx.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#4b5563' },
      },
      y: {
        beginAtZero: true,
        grid: { color: '#e5e7eb' },
        ticks: { color: '#4b5563' },
      },
    },
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Statistici</h1>
        <Button
          variant="primary"
          disabled={loading || exporting || !data || data.summary.count === 0}
          onClick={handleExport}
        >
          Export CSV
        </Button>
      </div>

      <section className="border border-gray-400 p-4 text-sm">
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <p className="text-gray-600 mb-1">Interval</p>
            <div className="flex">
              {PRESETS.map((p, idx) => {
                const isActive = preset === p.id;
                const stateClasses = isActive
                  ? 'border border-black bg-black text-white px-3 py-2'
                  : 'border border-gray-400 px-3 py-2 hover:bg-gray-100';
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePresetClick(p)}
                    className={`${stateClasses} ${idx > 0 ? 'border-l-0' : ''}`.trim()}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="stats-from" className="block text-gray-600 mb-1">
              De la
            </label>
            <input
              id="stats-from"
              type="date"
              value={from}
              onChange={handleFromChange}
              className="border border-gray-400 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="stats-to" className="block text-gray-600 mb-1">
              Până la
            </label>
            <input
              id="stats-to"
              type="date"
              value={to}
              onChange={handleToChange}
              className="border border-gray-400 px-3 py-2"
            />
          </div>

          <Button variant="secondary" onClick={handleApply}>
            Aplică
          </Button>
        </div>

        <ErrorBox message={error} className="mt-3" />

        {!loading && data && data.summary.count === 0 && (
          <p className="text-gray-600 border border-gray-400 px-3 py-2 mt-3">
            Nu există tranzacții în intervalul ales.
          </p>
        )}
      </section>

      {loading ? (
        <Loading />
      ) : (
        data && (
          <>
            <section className="grid grid-cols-4 gap-4">
              <StatCard
                label="Venituri"
                value={formatLei(data.summary.income)}
                valueClassName="text-xl"
              />
              <StatCard
                label="Cheltuieli"
                value={formatLei(data.summary.expense)}
                valueClassName="text-xl"
              />
              <StatCard
                label="Diferență"
                value={formatSignedLei(data.summary.difference)}
                valueClassName="text-xl"
              />
              <StatCard
                label="Nr. tranzacții"
                value={String(data.summary.count)}
                valueClassName="text-xl"
              />
            </section>

            <div className="grid grid-cols-2 gap-6">
              <section className="border border-gray-400 p-4">
                <h2 className="font-semibold mb-4">Cheltuieli pe categorii</h2>
                <div className="h-64">
                  <Bar data={categoryChartData} options={categoryChartOptions} />
                </div>
                <p className="text-xs text-gray-500 mt-4">
                  O tranzacție cu mai multe categorii e numărată în fiecare categorie.
                </p>
              </section>

              <section className="border border-gray-400 p-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="font-semibold">Venituri și cheltuieli pe zile</h2>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1">
                      <span className="inline-block w-3 h-3 bg-black" />
                      Cheltuieli
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block w-3 h-3 bg-gray-300" />
                      Venituri
                    </span>
                  </div>
                </div>
                <div className="h-64">
                  <Bar data={dailyChartData} options={dailyChartOptions} />
                </div>
              </section>
            </div>
          </>
        )
      )}
    </div>
  );
}
