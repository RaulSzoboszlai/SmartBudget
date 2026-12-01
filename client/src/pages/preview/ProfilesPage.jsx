import {
  Button,
  Input,
  PreviewNote,
  ProgressBar,
  StatCard,
} from '../../components/ui';
import { PREVIEW_PROFILES } from '../../constants/previewData';
import { formatLei, formatNumber } from '../../utils/format';

export default function ProfilesPage() {
  const selectedProfile =
    PREVIEW_PROFILES.find((profile) => profile.selected) || PREVIEW_PROFILES[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Profiluri de cheltuieli</h1>
          <p className="text-sm text-gray-600">
            Cheltuielile dintr-un profil nu apar în statisticile și bugetele
            generale
          </p>
          <PreviewNote className="mt-1" />
        </div>
        <Button variant="primary" disabled>
          + Profil nou
        </Button>
      </div>

      <section className="border border-gray-400 p-6 text-sm">
        <h2 className="font-semibold mb-4">Profil nou</h2>
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="grid grid-cols-4 gap-4">
            <Input
              id="profile-name"
              label="Nume"
              labelClassName="block mb-1"
              type="text"
              disabled
            />
            <Input
              id="profile-budget"
              label="Buget total (lei)"
              labelClassName="block mb-1"
              type="number"
              min="1"
              disabled
            />
            <Input
              id="profile-start"
              label={
                <>
                  De la <span className="text-gray-500">(opțional)</span>
                </>
              }
              labelClassName="block mb-1"
              type="date"
              disabled
            />
            <Input
              id="profile-end"
              label={
                <>
                  Până la <span className="text-gray-500">(opțional)</span>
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
              Salvează profil
            </Button>
          </div>
        </form>
      </section>

      <section className="border border-gray-400">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-600 border-b border-gray-400">
              <th className="p-3 font-normal">Profil</th>
              <th className="font-normal">Perioadă</th>
              <th className="font-normal w-64">Cheltuit din buget</th>
              <th className="font-normal text-right p-3">Acțiuni</th>
            </tr>
          </thead>
          <tbody>
            {PREVIEW_PROFILES.map((profile, index) => {
              const rowClasses = [
                index < PREVIEW_PROFILES.length - 1
                  ? 'border-b border-gray-200'
                  : '',
                profile.selected ? 'bg-gray-100' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <tr key={profile.id} className={rowClasses || undefined}>
                  <td
                    className={`p-3 ${profile.selected ? 'font-semibold' : ''}`.trim()}
                  >
                    {profile.name}
                  </td>
                  <td>{profile.period}</td>
                  <td>
                    <div className="flex justify-between text-xs mb-1">
                      <span>
                        {formatNumber(profile.spent)} /{' '}
                        {formatLei(profile.budget)}
                      </span>
                      <span>{profile.percent}%</span>
                    </div>
                    <ProgressBar
                      percent={profile.percent}
                      trackClass={
                        profile.selected ? 'bg-gray-300' : 'bg-gray-200'
                      }
                    />
                  </td>
                  <td className="text-right p-3">
                    <Button variant="link" disabled>
                      Vezi
                    </Button>
                    <Button variant="link" disabled className="ml-3">
                      Editează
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

      {selectedProfile && (
        <section className="border border-gray-400 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">
              {selectedProfile.name}{' '}
              <span className="text-gray-500 font-normal">
                (profil selectat)
              </span>
            </h2>
            <Button variant="secondary" disabled className="px-3">
              + Tranzacție în profil
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-4 text-sm">
            <StatCard
              label="Buget profil"
              value={formatLei(selectedProfile.budget)}
              valueClassName="text-lg"
            />
            <StatCard
              label="Cheltuit"
              value={formatLei(selectedProfile.spent)}
              valueClassName="text-lg"
            />
            <StatCard
              label="Rămas"
              value={formatLei(selectedProfile.remaining)}
              valueClassName="text-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold mb-3">
                Cheltuieli pe categorii
              </h3>
              <div className="space-y-3 text-sm">
                {selectedProfile.categories.map((category) => (
                  <div key={category.name}>
                    <div className="flex justify-between mb-1">
                      <span>{category.name}</span>
                      <span>{formatLei(category.spent)}</span>
                    </div>
                    <ProgressBar
                      percent={category.percent}
                      heightClass="h-3"
                      fillClass={category.colorClass}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-3">
                Tranzacții din profil
              </h3>
              <table className="w-full text-sm">
                <tbody>
                  {selectedProfile.transactions.map((tx, index) => (
                    <tr
                      key={`${tx.date}-${tx.description}`}
                      className={
                        index < selectedProfile.transactions.length - 1
                          ? 'border-b border-gray-200'
                          : undefined
                      }
                    >
                      <td className="py-2">{tx.date}</td>
                      <td>{tx.description}</td>
                      <td className="text-right">- {formatLei(tx.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
