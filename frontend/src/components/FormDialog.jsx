import { useEffect, useRef, useState } from 'react';
import ErrorBox from './ErrorBox.jsx';
import SelectField from './SelectField.jsx';

function getValue(source, path) {
  return path.split('.').reduce((value, key) => value?.[key], source);
}

function setValue(source, path, value) {
  const [key, ...remaining] = path.split('.');
  if (remaining.length === 0) return { ...source, [key]: value };
  return {
    ...source,
    [key]: setValue(source[key] || {}, remaining.join('.'), value),
  };
}

export default function FormDialog({ title, fields, initial, onSubmit, onClose }) {
  const dialogRef = useRef(null);
  const [values, setValues] = useState(initial);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const change = (name, value) => setValues((current) => setValue(current, name, value));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (reason) {
      setError(reason);
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !saving) onClose();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog-heading">
          <div className="eyebrow">DATA ARMADA</div>
          <h2>{title}</h2>
          <p>Lengkapi informasi kendaraan di bawah ini.</p>
        </div>
        <ErrorBox error={error} />
        <div className="form-grid">
          {fields.map((field) => (
            <label key={field.name} className={`field${field.wide ? ' field-wide' : ''}`} htmlFor={field.name}>
              <span>{field.label}{field.required && <i className="required-mark"> *</i>}</span>
              {field.type === 'select' ? (
                <SelectField
                  field={field}
                  value={getValue(values, field.name) ?? ''}
                  onChange={(value) => change(field.name, value)}
                />
              ) : (
                <input
                  id={field.name}
                  type={field.type || 'text'}
                  min={field.min}
                  max={field.max}
                  minLength={field.minLength}
                  required={field.required}
                  placeholder={field.placeholder}
                  value={getValue(values, field.name) ?? ''}
                  onChange={(event) => change(field.name, event.target.value)}
                />
              )}
            </label>
          ))}
        </div>
        <div className="dialog-actions">
          <button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan mobil'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
