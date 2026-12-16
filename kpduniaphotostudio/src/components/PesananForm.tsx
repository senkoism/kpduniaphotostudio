import { useEffect, useState } from 'react';
import type { Row } from '../data/entities';
import { refLabel, rp, todayIso } from '../data/rules';
import { useDB } from '../data/store';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface PesananItemDraft {
  id_layanan: string;
  foto_dipilih: string;
  ukuran: string;
  jumlah_foto: number;
  warna: string;
  layar: string;
  subtotal: number;
}

function emptyItem(): PesananItemDraft {
  return {
    id_layanan: '',
    foto_dipilih: '',
    ukuran: '',
    jumlah_foto: 1,
    warna: '',
    layar: '',
    subtotal: 0,
  };
}

interface PesananFormProps {
  open: boolean;
  editRow: Row | null;
  onClose: () => void;
}

export function PesananForm({ open, editRow, onClose }: PesananFormProps) {
  const { db, savePesanan } = useDB();
  const { showToast } = useToast();
  const isEdit = editRow !== null;

  const [noNota, setNoNota] = useState('');
  const [idPelanggan, setIdPelanggan] = useState('');
  const [idKaryawan, setIdKaryawan] = useState('');
  const [tanggalPesanan, setTanggalPesanan] = useState(todayIso());
  const [selesai, setSelesai] = useState('');
  const [items, setItems] = useState<PesananItemDraft[]>([emptyItem()]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editRow) {
      const nota = String(editRow.no_nota ?? '');
      setNoNota(nota);
      setIdPelanggan(String(editRow.id_pelanggan ?? ''));
      setIdKaryawan(String(editRow.id_karyawan ?? ''));
      setTanggalPesanan(String(editRow.tanggal_pesanan ?? todayIso()));
      setSelesai(String(editRow.selesai ?? ''));
      const existing = db.detail_pesanan
        .filter((d) => String(d.no_nota ?? '') === nota)
        .map((d) => ({
          id_layanan: String(d.id_layanan ?? ''),
          foto_dipilih: String(d.foto_dipilih ?? ''),
          ukuran: String(d.ukuran ?? ''),
          jumlah_foto: Number(d.jumlah_foto ?? 1),
          warna: String(d.warna ?? ''),
          layar: String(d.layar ?? ''),
          subtotal: Number(d.subtotal ?? 0),
        }));
      setItems(existing.length > 0 ? existing : [emptyItem()]);
    } else {
      setNoNota('');
      setIdPelanggan('');
      setIdKaryawan('');
      setTanggalPesanan(todayIso());
      setSelesai('');
      setItems([emptyItem()]);
    }
  }, [open, editRow, db.detail_pesanan]);

  const layananHarga = (idLayanan: string): number => {
    const found = db.layanan.find((l) => String(l.id_layanan ?? '') === idLayanan);
    return Number(found?.harga_dasar ?? 0);
  };

  const updateItem = (idx: number, patch: Partial<PesananItemDraft>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, ...patch };
        if (patch.id_layanan !== undefined || patch.jumlah_foto !== undefined) {
          if (patch.subtotal === undefined) {
            next.subtotal = layananHarga(next.id_layanan) * Number(next.jumlah_foto || 0);
          }
        }
        return next;
      }),
    );
    if (error) setError('');
  };

  const total = items.reduce((sum, item) => sum + Number(item.subtotal || 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nota = noNota.trim();
    if (!nota) {
      setError('No. nota wajib diisi.');
      return;
    }
    if (!idPelanggan) {
      setError('Pelanggan wajib dipilih.');
      return;
    }
    if (!idKaryawan) {
      setError('Karyawan pencatat wajib dipilih.');
      return;
    }
    if (!tanggalPesanan) {
      setError('Tanggal pesanan wajib diisi.');
      return;
    }
    if (!isEdit && db.pesanan.some((p) => String(p.no_nota ?? '') === nota)) {
      setError(`No. nota ${nota} sudah ada.`);
      return;
    }
    if (items.length === 0) {
      setError('Tambahkan minimal satu layanan.');
      return;
    }
    const seen = new Set<string>();
    for (const item of items) {
      if (!item.id_layanan) {
        setError('Pilih layanan di setiap baris.');
        return;
      }
      if (seen.has(item.id_layanan)) {
        setError(`Layanan ${item.id_layanan} muncul dua kali; gabungkan jumlahnya.`);
        return;
      }
      seen.add(item.id_layanan);
      if (!Number.isFinite(item.jumlah_foto) || item.jumlah_foto < 1) {
        setError('Jumlah foto minimal 1.');
        return;
      }
    }

    const pesananRow: Row = {
      no_nota: nota,
      id_pelanggan: idPelanggan,
      id_karyawan: idKaryawan,
      tanggal_pesanan: tanggalPesanan,
      selesai,
      total_harga: total,
    };

    const detailRows: Row[] = items.map((item) => ({
      no_nota: nota,
      id_layanan: item.id_layanan,
      foto_dipilih: item.foto_dipilih.trim(),
      ukuran: item.ukuran.trim(),
      jumlah_foto: Number(item.jumlah_foto),
      warna: item.warna,
      layar: item.layar.trim(),
      subtotal: Number(item.subtotal || 0),
    }));

    if (savePesanan(isEdit ? 'edit' : 'add', pesananRow, detailRows)) {
      showToast(isEdit ? 'Perubahan disimpan' : 'Pesanan ditambahkan');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? 'Ubah Pesanan' : 'Tambah Pesanan'}
      size="xl"
      onClose={onClose}
      footer={
        <>
          {error && <span className="form-error">{error}</span>}
          <span className="fw-bold fs-5" style={{ marginRight: 'auto' }}>
            Total: {rp(total)}
          </span>
          <button type="button" className="btn btn-light" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="form-pesanan" className="btn btn-primary">
            <Icon name="save" />
            <span>Simpan</span>
          </button>
        </>
      }
    >
      <form id="form-pesanan" onSubmit={handleSubmit} style={{ display: 'contents' }}>
        <div>
          <label htmlFor="ps-no-nota" className="form-label required">
            No. nota
          </label>
          <input
            id="ps-no-nota"
            type="text"
            className="form-control"
            placeholder="Sesuai nota toko"
            value={noNota}
            readOnly={isEdit}
            onChange={(e) => {
              setNoNota(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        <div>
          <label htmlFor="ps-pelanggan" className="form-label required">
            Pelanggan
          </label>
          <select
            id="ps-pelanggan"
            className="form-select"
            value={idPelanggan}
            onChange={(e) => {
              setIdPelanggan(e.target.value);
              if (error) setError('');
            }}
          >
            <option value="">— Pilih —</option>
            {db.pelanggan.map((p) => {
              const id = String(p.id_pelanggan ?? '');
              return (
                <option key={id} value={id}>
                  {refLabel('pelanggan', id, db)}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="ps-karyawan" className="form-label required">
            Karyawan pencatat
          </label>
          <select
            id="ps-karyawan"
            className="form-select"
            value={idKaryawan}
            onChange={(e) => {
              setIdKaryawan(e.target.value);
              if (error) setError('');
            }}
          >
            <option value="">— Pilih —</option>
            {db.karyawan.map((k) => {
              const id = String(k.id_karyawan ?? '');
              return (
                <option key={id} value={id}>
                  {refLabel('karyawan', id, db)}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label htmlFor="ps-tgl" className="form-label required">
            Tanggal pesanan
          </label>
          <input
            id="ps-tgl"
            type="date"
            className="form-control"
            value={tanggalPesanan}
            onChange={(e) => {
              setTanggalPesanan(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        <div>
          <label htmlFor="ps-selesai" className="form-label">
            Tanggal selesai
          </label>
          <input
            id="ps-selesai"
            type="date"
            className="form-control"
            value={selesai}
            onChange={(e) => setSelesai(e.target.value)}
          />
        </div>

        <div className="full">
          <div className="d-flex align-items-center mb-2">
            <span className="form-label" style={{ marginBottom: 0 }}>
              Item pesanan
            </span>
            <button
              type="button"
              className="btn btn-sm btn-light-primary ms-auto"
              onClick={() => setItems((prev) => [...prev, emptyItem()])}
            >
              <Icon name="plus" />
              <span>Tambah layanan</span>
            </button>
          </div>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Layanan</th>
                  <th>Foto dipilih</th>
                  <th>Ukuran</th>
                  <th>Jumlah foto</th>
                  <th>Warna</th>
                  <th>Layar</th>
                  <th>Subtotal</th>
                  <th className="actions">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td>
                      <select
                        className="form-select form-sm"
                        aria-label="Layanan"
                        value={item.id_layanan}
                        onChange={(e) => updateItem(idx, { id_layanan: e.target.value })}
                      >
                        <option value="">— Pilih —</option>
                        {db.layanan.map((l) => {
                          const id = String(l.id_layanan ?? '');
                          return (
                            <option key={id} value={id}>
                              {refLabel('layanan', id, db)}
                            </option>
                          );
                        })}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control form-sm"
                        aria-label="Foto dipilih"
                        value={item.foto_dipilih}
                        onChange={(e) => updateItem(idx, { foto_dipilih: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control form-sm"
                        aria-label="Ukuran"
                        value={item.ukuran}
                        onChange={(e) => updateItem(idx, { ukuran: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        className="form-control form-sm"
                        aria-label="Jumlah foto"
                        value={item.jumlah_foto}
                        onChange={(e) =>
                          updateItem(idx, { jumlah_foto: Number(e.target.value) })
                        }
                      />
                    </td>
                    <td>
                      <select
                        className="form-select form-sm"
                        aria-label="Warna"
                        value={item.warna}
                        onChange={(e) => updateItem(idx, { warna: e.target.value })}
                      >
                        <option value="">–</option>
                        <option value="Colour">Colour</option>
                        <option value="B/W">B/W</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-control form-sm"
                        aria-label="Layar"
                        value={item.layar}
                        onChange={(e) => updateItem(idx, { layar: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="form-control form-sm"
                        aria-label="Subtotal"
                        value={item.subtotal}
                        onChange={(e) =>
                          updateItem(idx, { subtotal: Number(e.target.value) })
                        }
                      />
                    </td>
                    <td className="actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-icon btn-light-danger"
                        aria-label="Hapus baris"
                        title="Hapus baris"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Icon name="trash-2" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </form>
    </Modal>
  );
}

