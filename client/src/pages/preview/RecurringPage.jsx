import { Button, Input, PreviewNote, Select } from '../../components/ui';
import { PREVIEW_RECURRING } from '../../constants/previewData';
import { formatLei } from '../../utils/format';

const FREQUENCY_OPTIONS = [
  { value: 'Zilnic', label: 'Zilnic' },
  { value: 'Săptămânal', label: 'Săptămânal' },
  { value: 'Lunar', label: 'Lunar' },
  { value: 'Anual', label: 'Anual' },
];

export default function RecurringPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Plăți recurente</h1>
          <p className="text-sm text-gray-600">
            Tranzacția se generează automat la data scadentă
          </p>
          <PreviewNote className="mt-1" />
        </div>
        <Button variant="primary" disabled>
          + Plată recurentă
        </Button>
      </div>

      <section className="border border-gray-400 p-6 text-sm">
        <h2 className="font-semibold mb-1">Editează plată recurentă</h2>
        <p className="text-gray-600 mb-4">Chirie</p>
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Input
              id="recurring-amount"
              label="Sumă (lei)"
              labelClassName="block mb-1"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue="900"
              disabled
            />
            <Select
              id="recurring-frequency"
              label="Frecvență"
              labelClassName="block mb-1"
              defaultValue="Lunar"
              options={FREQUENCY_OPTIONS}
              disabled
            />
            <Input
              id="recurring-due"
              label="Următoarea scadență"
              labelClassName="block mb-1"
              type="date"
              defaultValue="2026-11-15"
              disabled
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" disabled>
              Anulează
            </Button>
            <Button variant="primary" type="submit" disabled>
              Salvează
            </Button>
          </div>
        </form>
      </section>

      <section className="border border-gray-400">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-600 border-b border-gray-400">
              <th className="p-3 font-normal">Descriere</th>
              <th className="font-normal">Categorii</th>
              <th className="font-normal">Frecvență</th>
              <th className="font-normal">Următoarea scadență</th>
              <th className="font-normal text-right">Sumă</th>
              <th className="font-normal">Stare</th>
              <th className="font-normal text-right p-3">Acțiuni</th>
            </tr>
          </thead>
          <tbody>
            {PREVIEW_RECURRING.map((item, index) => {
              const mutedClass = item.isActive ? '' : 'text-gray-500';
              return (
                <tr
                  key={item.id}
                  className={
                    index < PREVIEW_RECURRING.length - 1
                      ? 'border-b border-gray-200'
                      : undefined
                  }
                >
                  <td className={`p-3 ${mutedClass}`.trim()}>
                    {item.description}
                  </td>
                  <td className={mutedClass || undefined}>{item.categories}</td>
                  <td className={mutedClass || undefined}>{item.frequency}</td>
                  <td className={mutedClass || undefined}>
                    {item.nextDueDate}
                  </td>
                  <td className={`text-right ${mutedClass}`.trim()}>
                    {formatLei(item.amount)}
                  </td>
                  <td className={mutedClass || undefined}>
                    {item.isActive ? 'Activă' : 'În pauză'}
                  </td>
                  <td className="text-right p-3">
                    <Button variant="link" disabled>
                      Editează
                    </Button>
                    <Button variant="link" disabled className="ml-3">
                      {item.isActive ? 'Pauză' : 'Reia'}
                    </Button>
                    <Button variant="link" disabled className="ml-3">
                      Șterge
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
