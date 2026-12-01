import { Button, Input, PreviewNote, Select } from '../../components/ui';
import {
  PREVIEW_ADMIN_CATEGORIES,
  PREVIEW_ADMIN_USERS,
} from '../../constants/previewData';

const CATEGORY_TYPE_OPTIONS = [
  { value: 'Cheltuială', label: 'Cheltuială' },
  { value: 'Venit', label: 'Venit' },
];

export default function AdminPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Panou admin</h1>
        <p className="text-sm text-gray-600">
          Vizibil doar pentru conturile cu rol de admin
        </p>
        <PreviewNote className="mt-1" />
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold">Utilizatori</h2>
        <div className="border border-gray-400">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600 border-b border-gray-400">
                <th className="p-3 font-normal">Email</th>
                <th className="font-normal">Înregistrat</th>
                <th className="font-normal">Verificat</th>
                <th className="font-normal">Stare</th>
                <th className="font-normal text-right p-3">Acțiuni</th>
              </tr>
            </thead>
            <tbody>
              {PREVIEW_ADMIN_USERS.map((user, index) => {
                const mutedClass = user.blocked ? 'text-gray-500' : '';
                return (
                  <tr
                    key={user.id}
                    className={
                      index < PREVIEW_ADMIN_USERS.length - 1
                        ? 'border-b border-gray-200'
                        : undefined
                    }
                  >
                    <td className={`p-3 ${mutedClass}`.trim()}>{user.email}</td>
                    <td className={mutedClass || undefined}>
                      {user.registeredAt}
                    </td>
                    <td className={mutedClass || undefined}>{user.verified}</td>
                    <td className={user.blocked ? 'font-semibold' : undefined}>
                      {user.blocked ? 'Blocat' : 'Activ'}
                    </td>
                    <td className="text-right p-3">
                      <Button variant="link" disabled>
                        {user.blocked ? 'Deblochează' : 'Blochează'}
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
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Categorii predefinite</h2>
          <Button variant="primary" disabled>
            + Categorie nouă
          </Button>
        </div>

        <div className="border border-gray-400 p-6 text-sm">
          <h3 className="font-semibold mb-4">Categorie nouă</h3>
          <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                id="category-name"
                label="Nume categorie"
                labelClassName="block mb-1"
                type="text"
                disabled
              />
              <Select
                id="category-type"
                label="Tip"
                labelClassName="block mb-1"
                defaultValue="Cheltuială"
                options={CATEGORY_TYPE_OPTIONS}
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
        </div>

        <div className="border border-gray-400">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600 border-b border-gray-400">
                <th className="p-3 font-normal">Categorie</th>
                <th className="font-normal">Tip</th>
                <th className="font-normal text-right p-3">Acțiuni</th>
              </tr>
            </thead>
            <tbody>
              {PREVIEW_ADMIN_CATEGORIES.map((category, index) => (
                <tr
                  key={category.id}
                  className={
                    index < PREVIEW_ADMIN_CATEGORIES.length - 1
                      ? 'border-b border-gray-200'
                      : undefined
                  }
                >
                  <td className="p-3">{category.name}</td>
                  <td>{category.type}</td>
                  <td className="text-right p-3">
                    <Button variant="link" disabled>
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
        </div>
      </section>
    </div>
  );
}
