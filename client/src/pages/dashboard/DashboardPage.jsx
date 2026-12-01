import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboard } from '../../api';
import {
  ErrorBox,
  Loading,
  PreviewNote,
  ProgressBar,
  StatCard,
} from '../../components/ui';
import { PREVIEW_GOALS, PREVIEW_RECURRING } from '../../constants/previewData';
import {
  formatDate,
  formatLei,
  formatMonthYear,
  formatNumber,
  formatSignedLei,
} from '../../utils/format';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError('');
        const result = await dashboard.get();
        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Nu s-au putut încărca datele de pe dashboard.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorBox message={error} />;
  }

  if (!data) {
    return null;
  }

  const goalsPreview = PREVIEW_GOALS.slice(0, 2);
  const recurringPreview = PREVIEW_RECURRING.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <p className="text-sm text-gray-600">{formatMonthYear()}</p>
        </div>
        <Link
          to="/transactions/new"
          className="bg-black text-white text-sm px-4 py-2 hover:bg-gray-800"
        >
          + Adaugă tranzacție
        </Link>
      </div>

      {data.alerts.length > 0 && (
        <section className="space-y-2">
          {data.alerts.map((a) =>
            a.status === 'exceeded' ? (
              <div
                key={a.budgetId}
                className="border border-red-700 text-red-700 text-sm px-4 py-2"
              >
                <b>Buget depășit:</b> {a.budgetName} - ai cheltuit {formatLei(a.spent)} din{' '}
                {formatLei(a.limitAmount)} ({a.percent}%)
              </div>
            ) : (
              <div
                key={a.budgetId}
                className="border border-gray-500 text-sm px-4 py-2"
              >
                <b>Atenție:</b> {a.budgetName} - ai cheltuit {formatLei(a.spent)} din{' '}
                {formatLei(a.limitAmount)} ({a.percent}%)
              </div>
            )
          )}
        </section>
      )}

      <section className="grid grid-cols-3 gap-4">
        <StatCard label="Sold total" value={formatLei(data.balance)} />
        <StatCard label="Venituri (luna aceasta)" value={formatLei(data.monthIncome)} />
        <StatCard label="Cheltuieli (luna aceasta)" value={formatLei(data.monthExpense)} />
      </section>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <section className="border border-gray-400 p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold">Bugete</h2>
              <Link to="/budgets" className="text-sm underline">
                Vezi toate
              </Link>
            </div>
            {data.budgets.length === 0 ? (
              <p className="text-sm text-gray-600">Nu există bugete definite.</p>
            ) : (
              <div className="space-y-4 text-sm">
                {data.budgets.map((b) => {
                  const categoriesLabel =
                    b.categories && b.categories.length > 1
                      ? `${b.name} (${b.categories.map((c) => c.name).join(' + ')})`
                      : b.name;
                  const exceeded = b.status === 'exceeded';

                  return (
                    <div key={b.id}>
                      <div className="flex justify-between mb-1">
                        <span>{categoriesLabel}</span>
                        <span className={exceeded ? 'text-red-700' : undefined}>
                          {formatNumber(b.spent)} / {formatLei(b.limitAmount)}
                        </span>
                      </div>
                      <ProgressBar percent={b.percent} exceeded={exceeded} />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="border border-gray-400 p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold">Ultimele tranzacții</h2>
              <Link to="/transactions" className="text-sm underline">
                Vezi toate
              </Link>
            </div>
            {data.recentTransactions.length === 0 ? (
              <p className="text-sm text-gray-600">Nu există tranzacții recente.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-600 border-b border-gray-300">
                    <th className="py-2 font-normal">Data</th>
                    <th className="font-normal">Descriere</th>
                    <th className="font-normal">Categorii</th>
                    <th className="font-normal text-right">Sumă</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-gray-200">
                      <td className="py-2">{formatDate(tx.date)}</td>
                      <td>{tx.description}</td>
                      <td>{(tx.categories || []).map((c) => c.name).join(', ')}</td>
                      <td className="text-right">{formatSignedLei(tx.amount, tx.type)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="border border-gray-400 p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold">Goals</h2>
              <Link to="/goals" className="text-sm underline">
                Vezi toate
              </Link>
            </div>
            <PreviewNote className="mb-3" />
            <div className="space-y-4 text-sm">
              {goalsPreview.map((goal) => (
                <div key={goal.id}>
                  <div className="flex justify-between mb-1">
                    <span>{goal.name}</span>
                    <span>
                      {formatNumber(goal.saved)} / {formatLei(goal.target)}
                    </span>
                  </div>
                  <ProgressBar percent={goal.percent} />
                </div>
              ))}
            </div>
          </section>

          <section className="border border-gray-400 p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold">Plăți recurente</h2>
              <Link to="/recurring" className="text-sm underline">
                Vezi toate
              </Link>
            </div>
            <PreviewNote className="mb-3" />
            <ul className="text-sm space-y-2">
              {recurringPreview.map((item, idx) => (
                <li
                  key={item.id}
                  className={`flex justify-between ${
                    idx < recurringPreview.length - 1 ? 'border-b border-gray-200 pb-2' : ''
                  }`.trim()}
                >
                  <span>
                    {item.description}{' '}
                    <span className="text-gray-500">({item.nextDueShort})</span>
                  </span>
                  <span>{formatLei(item.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
