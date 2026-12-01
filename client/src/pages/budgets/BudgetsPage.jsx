import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { budgets } from '../../api';
import {
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  Loading,
  ProgressBar,
} from '../../components/ui';
import { formatDateRange, formatLei, formatNumber } from '../../utils/format';

function renderStatusCell(status) {
  if (status === 'exceeded') {
    return <td className="text-red-700">Depășit</td>;
  }
  if (status === 'warning') {
    return <td className="font-semibold">Atenție</td>;
  }
  return <td className="text-gray-600">În limită</td>;
}

export default function BudgetsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    budgets
      .getAll()
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Nu s-au putut încărca bugetele.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await budgets.remove(deleteTarget.id);
      setDeleteTarget(null);
      const data = await budgets.getAll();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Nu s-a putut șterge bugetul.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Bugete</h1>
          <p className="text-sm text-gray-600">
            Avertisment la 80% din limită, alertă la 100%
          </p>
        </div>
        <Link
          to="/budgets/new"
          className="bg-black text-white text-sm px-4 py-2 hover:bg-gray-800"
        >
          + Buget nou
        </Link>
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Loading />
      ) : items.length === 0 && !error ? (
        <EmptyState
          message="Nu ai niciun buget definit încă."
          action={
            <Link
              to="/budgets/new"
              className="inline-block bg-black text-white text-sm px-4 py-2 hover:bg-gray-800"
            >
              + Buget nou
            </Link>
          }
        />
      ) : items.length > 0 ? (
        <section className="border border-gray-400">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600 border-b border-gray-400">
                <th className="p-3 font-normal">Buget</th>
                <th className="font-normal">Categorii</th>
                <th className="font-normal">Perioadă</th>
                <th className="font-normal w-64 pr-4">Progres</th>
                <th className="font-normal">Stare</th>
                <th className="font-normal text-right p-3">Acțiuni</th>
              </tr>
            </thead>
            <tbody>
              {items.map((b, idx) => {
                const isLast = idx === items.length - 1;
                return (
                  <tr
                    key={b.id}
                    className={isLast ? '' : 'border-b border-gray-200'}
                  >
                    <td className="p-3">{b.name}</td>
                    <td>{(b.categories || []).map((c) => c.name).join(', ')}</td>
                    <td>{formatDateRange(b.startDate, b.endDate)}</td>
                    <td className="pr-4">
                      <div className="flex justify-between text-xs mb-1">
                        <span>
                          {formatNumber(b.spent)} / {formatLei(b.limitAmount)}
                        </span>
                        <span>{b.percent}%</span>
                      </div>
                      <ProgressBar
                        percent={b.percent}
                        exceeded={b.status === 'exceeded'}
                      />
                    </td>
                    {renderStatusCell(b.status)}
                    <td className="text-right p-3">
                      <Link to={`/budgets/${b.id}/edit`} className="underline">
                        Editează
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(b)}
                        className="underline ml-3"
                      >
                        Șterge
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        message="Bugetul va fi șters definitiv. Tranzacțiile rămân neschimbate."
        loading={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
