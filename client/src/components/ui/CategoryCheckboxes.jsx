export default function CategoryCheckboxes({
  categories = [],
  selectedIds = [],
  onChange,
  error,
}) {
  function toggle(id) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 border border-gray-300 p-3">
        {categories.map((cat) => (
          <label key={cat.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={selectedIds.includes(cat.id)}
              onChange={() => toggle(cat.id)}
            />
            <span>
              {cat.name}
              {cat.isCustom && (
                <span className="text-gray-500 ml-1">(custom)</span>
              )}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p className="text-xs text-red-700 mt-1">{error}</p>
      )}
    </div>
  );
}
