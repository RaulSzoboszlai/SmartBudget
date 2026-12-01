import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categories, transactions } from '../../api';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  Input,
  Loading,
  Select,
} from '../../components/ui';
import { getCurrentMonthRange } from '../../utils/dates';
import {
  formatDate,
  formatFrequency,
  formatLei,
  formatSignedLei,
} from '../../utils/format';

function createDefaultFilters() {
  const { from, to } = getCurrentMonthRange();
  return {
    search: '',
    from,
    to,
    type: '',
    categoryId: '',
    minAmount: '',
    maxAmount: '',
  };
}

export default function TransactionsPage() {
  const [filters, setFilters] = useState(createDefaultFilters);
  const [appliedFilters, setAppliedFilters] = useState(createDefaultFilters);
  const [categoryList, setCategoryList] = useState([]);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ count: 0, totalIncome: 0, totalExpense: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTransactions = useCallback(async (queryFilters) => {
    setLoading(true);
    setError('');
    try {
      const data = await transactions.getAll(queryFilters);
      setItems(data.items || []);
      setSummary(data.summary || { count: 0, totalIncome: 0, totalExpense: 0 });
    } catch (err) {
      setError(err.message || 'Nu s-au putut încărca tranzacțiile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      const initial = createDefaultFilters();
      try {
        const cats = await categories.getAll();
        if (active) {
          setCategoryList(cats || []);
        }
      } catch {
        // Categories dropdown can remain with "Toate" if loading fails
      }
      if (active) {
        await loadTransactions(initial);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [loadTransactions]);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function handleApply(e) {
    e.preventDefault();
    setAppliedFilters(filters);
    loadTransactions(filters);
  }

  function handleReset() {
    const defaults = createDefaultFilters();
    setFilters(defaults);
    setAppliedFilters(defaults);
    loadTransactions(defaults);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await transactions.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadTransactions(appliedFilters);
    } catch (err) {
      setDeleteTarget(null);
      setError(err.message || 'Nu s-a putut șterge tranzacția.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Tranzacții</h1>
        <Link
          to="/transactions/new"
          className="bg-black text-white text-sm px-4 py-2 hover:bg-gray-800"
        >
          + Adaugă tranzacție
        </Link>
      </div>

      <form onSubmit={handleApply} className="border border-gray-400 p-4">
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div className="col-span-2">
            <Input
              id="filter-search"
              label="Caută după descriere"
              labelClassName="block text-gray-600 mb-1"
              type="text"
              placeholder="ex: Kaufland"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>
          <Input
            id="filter-from"
            label="De la"
            labelClassName="block text-gray-600 mb-1"
            type="date"
            value={filters.from}
            onChange={(e) => updateFilter('from', e.target.value)}
          />
          <Input
            id="filter-to"
            label="Până la"
            labelClassName="block text-gray-600 mb-1"
            type="date"
            value={filters.to}
            onChange={(e) => updateFilter('to', e.target.value)}
          />
          <Select
            id="filter-type"
            label="Tip"
            labelClassName="block text-gray-600 mb-1"
            value={filters.type}
            onChange={(e) => updateFilter('type', e.target.value)}
          >
            <option value="">Toate</option>
            <option value="income">Venit</option>
            <option value="expense">Cheltuială</option>
          </Select>
          <Select
            id="filter-category"
            label="Categorie"
            labelClassName="block text-gray-600 mb-1"
            value={filters.categoryId}
            onChange={(e) => updateFilter('categoryId', e.target.value)}
          >
            <option value="">Toate</option>
            {categoryList.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>
          <Input
            id="filter-min-amount"
            label="Sumă minimă (lei)"
            labelClassName="block text-gray-600 mb-1"
            type="number"
            placeholder="0"
            value={filters.minAmount}
            onChange={(e) => updateFilter('minAmount', e.target.value)}
          />
          <Input
            id="filter-max-amount"
            label="Sumă maximă (lei)"
            labelClassName="block text-gray-600 mb-1"
            type="number"
            placeholder="10000"
            value={filters.maxAmount}
            onChange={(e) => updateFilter('maxAmount', e.target.value)}
          />
        </div>
        <div className="flex gap-3 mt-4">
          <Button type="submit" variant="primary">
            Aplică
          </Button>
          <Button type="button" variant="secondary" onClick={handleReset}>
            Resetează
          </Button>
        </div>
      </form>

      <ErrorBox message={error} />

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState
          message="Nu există tranzacții pentru filtrele selectate."
          action={
            <Link
              to="/transactions/new"
              className="inline-block bg-black text-white text-sm px-4 py-2 hover:bg-gray-800"
            >
              + Adaugă tranzacție
            </Link>
          }
        />
      ) : (
        <>
          <section className="border border-gray-400">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600 border-b border-gray-400">
                  <th className="p-3 font-normal">Dată</th>
                  <th className="font-normal">Descriere</th>
                  <th className="font-normal">Categorii</th>
                  <th className="font-normal">Tip</th>
                  <th className="font-normal text-right">Sumă</th>
                  <th className="font-normal text-right p-3">Acțiuni</th>
                </tr>
              </thead>
              <tbody>
                {items.map((tx, idx) => (
                  <tr
                    key={tx.id}
                    className={idx < items.length - 1 ? 'border-b border-gray-200' : ''}
                  >
                    <td className="p-3">{formatDate(tx.date)}</td>
                    <td>
                      {tx.description || '-'}
                      {tx.recurring && (
                        <span className="text-gray-500 ml-1">
                          (recurent, {formatFrequency(tx.recurring.frequency)})
                        </span>
                      )}
                    </td>
                    <td>{(tx.categories || []).map((c) => c.name).join(', ')}</td>
                    <td>{tx.type === 'income' ? 'Venit' : 'Cheltuială'}</td>
                    <td className="text-right">{formatSignedLei(tx.amount, tx.type)}</td>
                    <td className="text-right p-3">
                      <Link to={`/transactions/${tx.id}/edit`} className="underline">
                        Editează
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tx)}
                        className="underline ml-3"
                      >
                        Șterge
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <p className="text-sm text-gray-600">
            {summary.count} tranzacții · Venituri: {formatLei(summary.totalIncome)} · Cheltuieli:{' '}
            {formatLei(summary.totalExpense)}
          </p>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        message="Tranzacția va fi ștearsă definitiv, iar bugetele se recalculează."
        loading={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
