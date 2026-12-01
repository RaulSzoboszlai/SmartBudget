import { Button, Input, PreviewNote, ProgressBar } from '../../components/ui';
import { PREVIEW_GOALS } from '../../constants/previewData';
import { formatLei, formatNumber } from '../../utils/format';

export default function GoalsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Obiective de economisire</h1>
          <p className="text-sm text-gray-600">
            Setezi o țintă și adaugi sume pe parcurs
          </p>
          <PreviewNote className="mt-1" />
        </div>
        <Button variant="primary" disabled>
          + Goal nou
        </Button>
      </div>

      <section className="border border-gray-400 p-6 text-sm">
        <h2 className="font-semibold mb-4">Goal nou</h2>
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Input
              id="goal-name"
              label="Nume"
              labelClassName="block mb-1"
              type="text"
              disabled
            />
            <Input
              id="goal-target"
              label="Sumă țintă (lei)"
              labelClassName="block mb-1"
              type="number"
              min="1"
              disabled
            />
            <Input
              id="goal-deadline"
              label={
                <>
                  Termen <span className="text-gray-500">(opțional)</span>
                </>
              }
              labelClassName="block mb-1"
              type="date"
              disabled
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" disabled>
              Anulează
            </Button>
            <Button variant="primary" type="submit" disabled>
              Salvează goal
            </Button>
          </div>
        </form>
      </section>

      <section className="border border-gray-400 p-6 text-sm">
        <h2 className="font-semibold mb-1">Adaugă sumă la goal</h2>
        <p className="text-gray-600 mb-4">Laptop nou</p>
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Input
              id="goal-sum"
              label="Sumă de adăugat (lei)"
              labelClassName="block mb-1"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue="200"
              disabled
            />
            <Input
              id="goal-sum-date"
              label="Dată"
              labelClassName="block mb-1"
              type="date"
              defaultValue="2026-11-11"
              disabled
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" disabled>
              Anulează
            </Button>
            <Button variant="primary" type="submit" disabled>
              Adaugă
            </Button>
          </div>
        </form>
      </section>

      <section className="border border-gray-400">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-600 border-b border-gray-400">
              <th className="p-3 font-normal">Goal</th>
              <th className="font-normal">Termen</th>
              <th className="font-normal w-72">Progres</th>
              <th className="font-normal">Stare</th>
              <th className="font-normal text-right p-3">Acțiuni</th>
            </tr>
          </thead>
          <tbody>
            {PREVIEW_GOALS.map((goal, index) => (
              <tr
                key={goal.id}
                className={
                  index < PREVIEW_GOALS.length - 1
                    ? 'border-b border-gray-200'
                    : undefined
                }
              >
                <td className="p-3">{goal.name}</td>
                <td>{goal.deadline}</td>
                <td>
                  <div className="flex justify-between text-xs mb-1">
                    <span>
                      {formatNumber(goal.saved)} / {formatLei(goal.target)}
                    </span>
                    <span>{goal.percent}%</span>
                  </div>
                  <ProgressBar percent={goal.percent} />
                </td>
                <td
                  className={
                    goal.status === 'Atins' ? 'font-semibold' : 'text-gray-600'
                  }
                >
                  {goal.status}
                </td>
                <td className="text-right p-3">
                  <Button variant="link" disabled>
                    Adaugă sumă
                  </Button>
                  <Button variant="link" disabled className="ml-3">
                    Editează
                  </Button>
                  <Button variant="link" disabled className="ml-3">
                    Șterge
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
