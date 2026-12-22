import { useEffect, useState } from 'react';
import { ENTITIES, type Entity, type Field, type Row } from '../data/entities';
import { nextId, pkKey, refLabel, validateEntity } from '../data/rules';
import { useDB } from '../data/store';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface EntityFormProps {
  open: boolean;
  entity: Entity;
  editRow: Row | null;
  onClose: () => void;
  onSaved?: (row: Row) => void;
}

function buildInitialValues(entity: Entity, editRow: Row | null, rows: Row[]): Record<string, string> {
  const vals: Record<string, string> = {};
  for (const f of entity.fields) {
    if (editRow) {
      vals[f.name] = editRow[f.name] !== undefined && editRow[f.name] !== null ? String(editRow[f.name]) : '';
    } else if (f.name === entity.pk[0] && entity.idPrefix) {
      vals[f.name] = nextId(entity, rows);
    } else {
      vals[f.name] = '';
    }
  }
  return vals;
}

export function EntityForm({ open, entity, editRow, onClose, onSaved }: EntityFormProps) {
  const { db, addRow, updateRow } = useDB();
  const { showToast } = useToast();
  const isEdit = editRow !== null;

  const [values, setValues] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setValues(buildInitialValues(entity, editRow, db[entity.key]));
      setShowPassword(false);
      setError('');
    }
  }, [open, entity, editRow, db]);

  const setVal = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    for (const pkCol of entity.pk) {
      if (!String(values[pkCol] ?? '').trim()) {
        setError('Kunci utama wajib diisi.');
        return;
      }
    }

    for (const f of entity.fields) {
      if (f.required && !entity.pk.includes(f.name) && !String(values[f.name] ?? '').trim()) {
        setError(`${f.label} wajib diisi.`);
        return;
      }
    }

    const row: Row = {};
    for (const f of entity.fields) {
      const raw = String(values[f.name] ?? '').trim();
      if (f.type === 'number') {
        row[f.name] = raw === '' ? 0 : Number(raw);
      } else {
        row[f.name] = raw;
      }
    }

    const newPk = pkKey(entity, row);
    const oldPk = isEdit ? pkKey(entity, editRow) : undefined;

    if (!isEdit) {
      const exists = db[entity.key].some((r) => pkKey(entity, r) === newPk);
      if (exists) {
        setError(`Data dengan kunci ${newPk} sudah ada.`);
        return;
      }
    }

    const customErr = validateEntity(entity.key, row, db, oldPk);
    if (customErr) {
      setError(customErr);
      return;
    }

    if (!isEdit) {
      if (addRow(entity.key, row)) {
        showToast(`${entity.title} ditambahkan`);
        onSaved?.(row);
        onClose();
      }
    } else {
      if (updateRow(entity.key, oldPk!, row)) {
        showToast('Perubahan disimpan');
        onClose();
      }
    }
  };

  const renderField = (f: Field) => {
    const id = `ef-${entity.key}-${f.name}`;
    const isPk = entity.pk.includes(f.name);
    const readOnly = Boolean(f.auto) || (isEdit && isPk);
    const val = values[f.name] ?? '';

    if (f.type === 'textarea') {
      return (
        <textarea
          id={id}
          className="form-control"
          rows={3}
          value={val}
          readOnly={readOnly}
          onChange={(e) => setVal(f.name, e.target.value)}
        />
      );
    }

    if (f.type === 'select') {
      return (
        <select
          id={id}
          className="form-select"
          value={val}
          disabled={readOnly}
          onChange={(e) => setVal(f.name, e.target.value)}
        >
          <option value="">— Pilih —</option>
          {(f.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    }

    if (f.type === 'ref' && f.ref) {
      const targetEntity = ENTITIES[f.ref];
      const targetPk = targetEntity.pk[0];
      const refRows = db[f.ref];
      return (
        <select
          id={id}
          className="form-select"
          value={val}
          disabled={readOnly}
          onChange={(e) => setVal(f.name, e.target.value)}
        >
          <option value="">— Pilih —</option>
          {refRows.map((r) => {
            const pkVal = String(r[targetPk] ?? '');
            return (
              <option key={pkVal} value={pkVal}>
                {refLabel(f.ref!, pkVal, db)}
              </option>
            );
          })}
        </select>
      );
    }

    if (f.type === 'password') {
      return (
        <div className="pw-wrap">
          <input
            id={id}
            type={showPassword ? 'text' : 'password'}
            className="form-control"
            value={val}
            readOnly={readOnly}
            onChange={(e) => setVal(f.name, e.target.value)}
          />
          <button
            type="button"
            className="btn btn-sm btn-icon pw-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
          >
            <Icon name={showPassword ? 'eye-off' : 'eye'} />
          </button>
        </div>
      );
    }

    return (
      <input
        id={id}
        type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
        className="form-control"
        value={f.auto && !isEdit ? '' : val}
        placeholder={f.auto ? 'Dihitung otomatis' : undefined}
        min={f.type === 'number' ? f.min : undefined}
        max={f.type === 'number' ? f.max : undefined}
        readOnly={readOnly}
        onChange={(e) => setVal(f.name, e.target.value)}
      />
    );
  };

  return (
    <Modal
      open={open}
      title={`${isEdit ? 'Ubah' : 'Tambah'} ${entity.title}`}
      onClose={onClose}
      footer={
        <>
          {error && <span className="form-error">{error}</span>}
          <button type="button" className="btn btn-light" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form={`form-${entity.key}`} className="btn btn-primary">
            <Icon name="save" />
            <span>Simpan</span>
          </button>
        </>
      }
    >
      <form id={`form-${entity.key}`} onSubmit={handleSubmit} className="full" style={{ display: 'contents' }}>
        {entity.fields.map((f) => (
          <div key={f.name} className={f.type === 'textarea' ? 'full' : undefined}>
            <label htmlFor={`ef-${entity.key}-${f.name}`} className={`form-label${f.required ? ' required' : ''}`}>
              {f.label}
            </label>
            {renderField(f)}
          </div>
        ))}
      </form>
    </Modal>
  );
}
