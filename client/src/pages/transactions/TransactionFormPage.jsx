import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, categories, transactions } from '../../api';
import {
  Button,
  CategoryCheckboxes,
  ErrorBox,
  Input,
  Loading,
  PreviewNote,
  Select,
} from '../../components/ui';
import { addFrequencyToDate, getTodayISO } from '../../utils/dates';

export default function TransactionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [allCategories, setAllCategories] = useState([]);

  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO);
  const [description, setDescription] = useState('');
  const [categoryIds, setCategoryIds] = useState([]);

  const [customCatName, setCustomCatName] = useState('');
  const [customCatError, setCustomCatError] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState('monthly');
  const [nextDueDate, setNextDueDate] = useState(() =>
    addFrequencyToDate(getTodayISO(), 'monthly')
  );
  const [nextDueTouched, setNextDueTouched] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setLoadError('');
      try {
        const [cats, tx] = await Promise.all([
          categories.getAll(),
          isEdit ? transactions.getById(id) : Promise.resolve(null),
        ]);
        if (!active) return;

        setAllCategories(cats || []);
        if (tx) {
          setType(tx.type || 'expense');
          setAmount(tx.amount !== undefined && tx.amount !== null ? String(tx.amount) : '');
          setDate(tx.date || getTodayISO());
          setDescription(tx.description || '');
          setCategoryIds((tx.categories || []).map((c) => c.id));
          if (tx.recurring) {
            setIsRecurring(true);
            setFrequency(tx.recurring.frequency || 'monthly');
            setNextDueDate(
              tx.recurring.nextDueDate ||
                addFrequencyToDate(tx.date || getTodayISO(), tx.recurring.frequency || 'monthly')
            );
            setNextDueTouched(true);
          } else {
            setIsRecurring(false);
            setFrequency('monthly');
            setNextDueDate(addFrequencyToDate(tx.date || getTodayISO(), 'monthly'));
            setNextDueTouched(false);
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(err.message || 'Nu s-au putut încărca datele tranzacției.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const filteredCategories = allCategories.filter((c) => c.type === type);

  function handleTypeChange(newType) {
    setType(newType);
    const allowedIds = new Set(
      allCategories.filter((c) => c.type === newType).map((c) => c.id)
    );
    setCategoryIds((prev) => prev.filter((cid) => allowedIds.has(cid)));
    setFieldErrors((prev) => ({ ...prev, categoryIds: undefined }));
  }

  function handleDateChange(newDate) {
    setDate(newDate);
    if (!nextDueTouched) {
      setNextDueDate(addFrequencyToDate(newDate, frequency));
    }
  }

  function handleRecurringToggle(checked) {
    setIsRecurring(checked);
    if (checked && !nextDueTouched) {
      setNextDueDate(addFrequencyToDate(date, frequency));
    }
  }

  function handleFrequencyChange(newFreq) {
    setFrequency(newFreq);
    if (!nextDueTouched) {
      setNextDueDate(addFrequencyToDate(date, newFreq));
    }
  }

  async function handleAddCustomCategory() {
    const trimmed = customCatName.trim();
    if (!trimmed) {
      setCustomCatError('Numele categoriei este obligatoriu.');
      return;
    }

    setAddingCategory(true);
    setCustomCatError('');
    try {
      const created = await categories.create({ name: trimmed, type });
      setAllCategories((prev) => [...prev, created]);
      setCategoryIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
      setCustomCatName('');
      setFieldErrors((prev) => ({ ...prev, categoryIds: undefined }));
    } catch (err) {
      if (err instanceof ApiError) {
        setCustomCatError(err.fields?.name || err.message);
      } else {
        setCustomCatError('Nu s-a putut adăuga categoria.');
      }
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});
    setSubmitting(true);

    const payload = {
      type,
      amount: amount ? Number(amount) : 0,
      date,
      description: description.trim(),
      categoryIds,
      recurring: isRecurring
        ? {
            frequency,
            nextDueDate,
          }
        : null,
    };

    try {
      if (isEdit) {
        await transactions.update(id, payload);
      } else {
        await transactions.create(payload);
      }
      navigate('/transactions');
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fields || {});
        setFormError(err.message);
      } else {
        setFormError('Nu s-a putut salva tranzacția.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link to="/transactions" className="text-sm text-gray-600 underline">
          &larr; Înapoi la tranzacții
        </Link>
        <h1 className="text-xl font-semibold mt-2">
          {isEdit ? 'Editează tranzacție' : 'Tranzacție nouă'}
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
          <div>
            <p className="mb-1">Tip</p>
            <div className="flex gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="type"
                  value="expense"
                  checked={type === 'expense'}
                  onChange={() => handleTypeChange('expense')}
                />
                Cheltuială
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="type"
                  value="income"
                  checked={type === 'income'}
                  onChange={() => handleTypeChange('income')}
                />
                Venit
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="tx-amount"
              label="Sumă (lei)"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              error={fieldErrors.amount}
            />
            <Input
              id="tx-date"
              label="Dată"
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              error={fieldErrors.date}
            />
          </div>

          <Input
            id="tx-description"
            label="Descriere"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={fieldErrors.description}
          />

          <div>
            <p className="mb-1">
              Categorii <span className="text-gray-500">(alege una sau mai multe)</span>
            </p>
            <CategoryCheckboxes
              categories={filteredCategories}
              selectedIds={categoryIds}
              onChange={(ids) => {
                setCategoryIds(ids);
                if (fieldErrors.categoryIds) {
                  setFieldErrors((prev) => ({ ...prev, categoryIds: undefined }));
                }
              }}
              error={fieldErrors.categoryIds}
            />
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                placeholder="Categorie nouă (custom)"
                value={customCatName}
                onChange={(e) => {
                  setCustomCatName(e.target.value);
                  if (customCatError) setCustomCatError('');
                }}
                className="flex-1 border border-gray-400 px-3 py-2 focus:outline-none focus:border-black"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleAddCustomCategory}
                disabled={addingCategory}
              >
                Adaugă
              </Button>
            </div>
            {customCatError && (
              <p className="text-xs text-red-700 mt-1">{customCatError}</p>
            )}
          </div>

          <div>
            <Select
              id="tx-profile"
              label={
                <>
                  Profil <span className="text-gray-500">(opțional)</span>
                </>
              }
              disabled
              value=""
              onChange={() => {}}
            >
              <option value="">Fără profil (buget general)</option>
            </Select>
            <PreviewNote className="mt-1" />
          </div>

          <div className="border-t border-gray-300 pt-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => handleRecurringToggle(e.target.checked)}
              />
              Plată recurentă
            </label>
            {isRecurring && (
              <div className="mt-3 grid grid-cols-2 gap-4">
                <Select
                  id="tx-frequency"
                  label="Frecvență"
                  value={frequency}
                  onChange={(e) => handleFrequencyChange(e.target.value)}
                >
                  <option value="daily">Zilnic</option>
                  <option value="weekly">Săptămânal</option>
                  <option value="monthly">Lunar</option>
                  <option value="yearly">Anual</option>
                </Select>
                <Input
                  id="tx-next-due"
                  label="Următoarea scadență"
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => {
                    setNextDueDate(e.target.value);
                    setNextDueTouched(true);
                  }}
                  error={fieldErrors.nextDueDate}
                />
              </div>
            )}
          </div>

          <ErrorBox message={formError} />

          <div className="flex justify-end gap-3 pt-2">
            <Link
              to="/transactions"
              className="border border-gray-400 text-sm px-4 py-2 hover:bg-gray-100"
            >
              Anulează
            </Link>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Se salvează…' : 'Salvează'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
