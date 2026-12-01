import Button from './Button';

export default function ConfirmDialog({
  open,
  title = 'Sigur ștergi?',
  message,
  confirmLabel = 'Șterge',
  cancelLabel = 'Anulează',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-white/80 flex items-center justify-center z-50"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-black p-6 w-80">
        <h2 className="font-semibold mb-2">{title}</h2>
        {message && <p className="text-sm text-gray-600 mb-5">{message}</p>}
        <div className="flex justify-end gap-3 text-sm">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={onConfirm} disabled={loading}>
            {loading ? 'Se șterge…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
