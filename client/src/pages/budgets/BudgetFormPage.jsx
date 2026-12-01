import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, budgets, categories } from '../../api';
import {
  Button,
  CategoryCheckboxes,
  ErrorBox,
  Input,
  Loading,
  Select,
} from '../../components/ui';
import {
  getCurrentMonthRange,
  getCurrentWeekRange,
} from '../../utils/dates';

const PERIOD_OPTIONS = [
  { value: 'monthly', label: 'Lunar' },
  { value: 'weekly', label: 'Săptămânal' },
  { value: 'custom', label: 'Personalizat' },
];

function detectPeriod(startDate, endDate) {
  const month = getCurrentMonthRange();
  if (startDate === month.from && endDate === month.to) {
    return 'monthly';
  }
  const week = getCurrentWeekRange();
  if (startDate === week.from && endDate === week.to) {
    return 'weekly';
  }
  return 'custom';
}

export default function BudgetFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [limitAmount, setLimitAmount] = useState('');
  const [categoryIds, setCategoryIds] = useState([]);
  const [period, setPeriod] = useState('monthly');
  const [startDate, setStartDate] = useState(() => getCurrentMonthRange().from);
  const [endDate, setEndDate] = useState(() => getCurrentMonthRange().to);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const expenseCategories = useMemo(
    () => allCategories.filter((c) => c.type === 'expense'),
    [allCategories]
  );

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError('');
      setFieldErrors({});
      setFormError('');

      try {
        if (isEdit) {
          const [cats, budget] = await Promise.all([
            categories.getAll(),
            budgets.getById(id),
          ]);
          if (!active) return;

          setAllCategories(Array.isArray(cats) ? cats : []);
          setName(budget.name || '');
          setLimitAmount(
            budget.limitAmount != null ? String(budget.limitAmount) : ''
          );
          const ids = Array.isArray(budget.categories)
            ? budget.categories.map((c) => c.id)
            : budget.categoryIds || [];
          setCategoryIds(ids);
          setStartDate(budget.startDate || '');
          setEndDate(budget.endDate || '');
          setPeriod(detectPeriod(budget.startDate, budget.endDate));
        } else {
          const cats = await categories.getAll();
          if (!active) return;

          const monthRange = getCurrentMonthRange();
          setAllCategories(Array.isArray(cats) ? cats : []);
          setName('');
          setLimitAmount('');
          setCategoryIds([]);
          setPeriod('monthly');
          setStartDate(monthRange.from);
          setEndDate(monthRange.to);
        }
      } catch (err) {
        if (!active) return;
        setLoadError(err?.message || 'Nu s-au putut încărca datele bugetului.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  function clearFieldError(field) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handlePeriodChange(e) {
    const nextPeriod = e.target.value;
    setPeriod(nextPeriod);
    if (nextPeriod === 'monthly') {
      const range = getCurrentMonthRange();
      setStartDate(range.from);
      setEndDate(range.to);
    } else if (nextPeriod === 'weekly') {
      const range = getCurrentWeekRange();
      setStartDate(range.from);
      setEndDate(range.to);
    }
    clearFieldError('startDate');
    clearFieldError('endDate');
  }

  function handleStartDateChange(e) {
    setStartDate(e.target.value);
    setPeriod('custom');
    clearFieldError('startDate');
    clearFieldError('endDate');
  }

  function handleEndDateChange(e) {
    setEndDate(e.target.value);
    setPeriod('custom');
    clearFieldError('endDate');
  }

  function handleCategoriesChange(nextIds) {
    setCategoryIds(nextIds);
    clearFieldError('categoryIds');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldErrors({});
    setFormError('');
    setSubmitting(true);

    const payload = {
      name: name.trim(),
      limitAmount: Number(limitAmount),
      categoryIds,
      startDate,
      endDate,
    };

    try {
      if (isEdit) {
        await budgets.update(id, payload);
      } else {
        await budgets.create(payload);
      }
      navigate('/budgets');
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fields || {});
        setFormError(err.message || 'Nu s-a putut salva bugetul.');
      } else {
        setFormError('A apărut o eroare neașteptată.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link to="/budgets" className="text-sm text-gray-600 underline">
          &larr; Înapoi la bugete
        </Link>
        <h1 className="text-xl font-semibold mt-2">
          {isEdit ? 'Editează buget' : 'Buget nou'}
        </h1>
      </div>

      {loading ? (
        <Loading />
      ) : loadError ? (
        <ErrorBox message={loadError} />
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="border border-gray-400 p-6 space-y-5 text-sm"
        >
          <div className="grid grid-cols-2 gap-4">
            <Input
              id="budget-name"
              label="Nume buget"
              labelClassName="block mb-1"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError('name');
              }}
              error={fieldErrors.name}
            />
            <Input
              id="budget-limit"
              label="Limită (lei)"
              labelClassName="block mb-1"
              type="number"
              min="1"
              step="any"
              value={limitAmount}
              onChange={(e) => {
                setLimitAmount(e.target.value);
                clearFieldError('limitAmount');
              }}
              error={fieldErrors.limitAmount}
            />
          </div>

          <div>
            <p className="mb-1">
              Categorii incluse{' '}
              <span className="text-gray-500">(una sau un grup)</span>
            </p>
            <CategoryCheckboxes
              categories={expenseCategories}
              selectedIds={categoryIds}
              onChange={handleCategoriesChange}
              error={fieldErrors.categoryIds}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Select
              id="budget-period"
              label="Perioadă"
              labelClassName="block mb-1"
              value={period}
              onChange={handlePeriodChange}
              options={PERIOD_OPTIONS}
            />
            <Input
              id="budget-start-date"
              label="De la"
              labelClassName="block mb-1"
              type="date"
              value={startDate}
              onChange={handleStartDateChange}
              error={fieldErrors.startDate}
            />
            <Input
              id="budget-end-date"
              label="Până la"
              labelClassName="block mb-1"
              type="date"
              value={endDate}
              onChange={handleEndDateChange}
              error={fieldErrors.endDate}
            />
          </div>

          <ErrorBox message={formError} />

          <div className="flex justify-end gap-3 pt-2">
            <Link
              to="/budgets"
              className="border border-gray-400 px-4 py-2 hover:bg-gray-100"
            >
              Anulează
            </Link>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Se salvează…' : 'Salvează buget'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
