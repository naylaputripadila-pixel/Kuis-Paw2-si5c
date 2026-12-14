import { useApi } from '../useApi.js';

export default function SelectField({ field, value, onChange }) {
  const { data, loading, error } = useApi(field.optionsFrom);
  const options = Array.isArray(data) ? data : [];

  if (error) return <span className="field-error">{error.message}</span>;
  return (
    <select
      id={field.name}
      value={value}
      required={field.required}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{loading ? 'Memuat pilihan…' : 'Pilih salah satu'}</option>
      {options.map((option) => (
        <option key={option._id} value={option._id}>{field.optionLabel(option)}</option>
      ))}
    </select>
  );
}
