import { useRef, useState } from 'react';
import type { FotoItem } from '../data/rules';
import { Icon } from './Icon';
import { resizeImageToJpeg } from './imageUtils';
import { useToast } from './Toast';

interface FotoUploaderProps {
  fotos: FotoItem[];
  onAdd: (added: FotoItem[]) => void;
  onRemove: (nama: string) => void;
}

export function FotoUploader({ fotos, onAdd, onRemove }: FotoUploaderProps) {
  const { showToast } = useToast();
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const existingNames = new Set(fotos.map((f) => f.nama));
    const added: FotoItem[] = [];

    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) {
        showToast('Berkas harus berupa gambar.', true);
        continue;
      }
      if (existingNames.has(file.name)) {
        showToast(`Foto ${file.name} sudah diunggah.`, true);
        continue;
      }
      try {
        const data = await resizeImageToJpeg(file, 800, 0.7);
        existingNames.add(file.name);
        added.push({ nama: file.name, data });
      } catch {
        showToast('Berkas harus berupa gambar.', true);
      }
    }

    if (added.length > 0) {
      onAdd(added);
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div
        className={`dropzone${over ? ' over' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <div className="mb-2">
          <Icon name="upload" />
        </div>
        <div className="fw-semibold">
          Seret satu atau banyak foto ke sini, atau klik untuk memilih berkas
        </div>
      </div>

      {fotos.length > 0 && (
        <div className="thumb-grid">
          {fotos.map((f) => (
            <div key={f.nama} className="thumb" style={{ cursor: 'default' }}>
              <button
                type="button"
                className="btn btn-icon btn-sm btn-danger thumb-x"
                aria-label={`Hapus ${f.nama}`}
                title={`Hapus ${f.nama}`}
                onClick={() => onRemove(f.nama)}
              >
                <Icon name="x" />
              </button>
              <img src={f.data} alt={f.nama} />
              <span title={f.nama}>{f.nama}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

