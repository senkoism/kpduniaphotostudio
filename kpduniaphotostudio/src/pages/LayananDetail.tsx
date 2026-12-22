import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { ConfirmDelete } from '../components/ConfirmDelete';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useAccess } from '../data/auth';
import { ENTITIES, type Row } from '../data/entities';
import { nextId, pkKey, refLabel, rp, validateEntity } from '../data/rules';
import { useDB } from '../data/store';

export function LayananDetail() {
  const { id } = useParams<{ id: string }>();
  const { db, addRow, updateRow, removeRow } = useDB();
  const { canManage } = useAccess();
  const { showToast } = useToast();

  const idLayanan = decodeURIComponent(id ?? '');
  const layanan = db.layanan.find((l) => String(l.id_layanan ?? '') === idLayanan);
  const allowManageDlb = canManage('detail_layanan_barang');

  const [formOpen, setFormOpen] = useState(false);
  const [editRow, setEditRow] = useState<Row | null>(null);
  const [idBarang, setIdBarang] = useState('');
  const [jumlahPakai, setJumlahPakai] = useState('1');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);

  const items = useMemo(
    () => db.detail_layanan_barang.filter((r) => String(r.id_layanan ?? '') === idLayanan),
    [db.detail_layanan_barang, idLayanan],
  );

  const barangById = useMemo(
    () => new Map(db.barang.map((b) => [String(b.id_barang ?? ''), b])),
    [db.barang],
  );

  useEffect(() => {
    if (!formOpen) return;
    setFormError('');
    if (editRow) {
      setIdBarang(String(editRow.id_barang ?? ''));
      setJumlahPakai(String(editRow.jumlah_pakai ?? 1));
    } else {
      setIdBarang('');
      setJumlahPakai('1');
    }
  }, [formOpen, editRow]);

  if (!layanan) {
    return (
      <div className="card">
        <div className="card-body">
          <p className="text-muted">Layanan dengan ID {idLayanan} tidak ditemukan.</p>
          <Link to="/layanan" className="btn btn-light">
            <Icon name="arrow-left" />
            <span>Kembali ke Layanan</span>
          </Link>
        </div>
      </div>
    );
  }

  const handleOpenAdd = () => {
    if (!allowManageDlb) return;
    setEditRow(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (row: Row) => {
    if (!allowManageDlb) return;
    setEditRow(row);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allowManageDlb) {
      setFormError('Akses ditolak: hanya Owner yang dapat mengubah Detail Layanan Barang.');
      return;
    }
    if (!idBarang) {
      setFormError('Barang wajib diisi.');
      return;
    }
    const qty = Number(jumlahPakai);
    const isEdit = editRow !== null;
    const oldPk = isEdit ? pkKey(ENTITIES.detail_layanan_barang, editRow) : undefined;
    const row: Row = {
      id_detail_layanan_barang: isEdit
        ? String(editRow.id_detail_layanan_barang ?? '')
        : nextId(ENTITIES.detail_layanan_barang, db.detail_layanan_barang),
      id_layanan: idLayanan,
      id_barang: idBarang,
      jumlah_pakai: Number.isFinite(qty) ? qty : 0,
    };

    const err = validateEntity('detail_layanan_barang', row, db, oldPk);
    if (err) {
      setFormError(err);
      return;
    }

    if (isEdit && oldPk) {
      if (updateRow('detail_layanan_barang', oldPk, row)) {
        showToast('Perubahan disimpan');
        setFormOpen(false);
      }
    } else if (addRow('detail_layanan_barang', row)) {
      showToast('Barang ditambahkan');
      setFormOpen(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!allowManageDlb || !deleteTarget) return;
    const pk = pkKey(ENTITIES.detail_layanan_barang, deleteTarget);
    if (removeRow('detail_layanan_barang', pk)) {
      showToast('Data dihapus');
    }
    setDeleteTarget(null);
  };

  const selectedBarang = idBarang ? barangById.get(idBarang) : undefined;

  return (
    <>
      <div className="d-flex align-items-center mb-4">
        <Link to="/layanan" className="btn btn-light">
          <Icon name="arrow-left" />
          <span>Kembali ke Layanan</span>
        </Link>
      </div>

      <div className="card mb-4">
        <div className="card-header">
          <h2 className="card-title">
            {String(layanan.id_layanan ?? '')} · {String(layanan.nama_layanan ?? '')}
          </h2>
          {layanan.kategori_layanan && (
            <Badge variant="primary">{String(layanan.kategori_layanan)}</Badge>
          )}
        </div>
        <div className="card-body">
          <div className="info-grid">
            <div>
              <span className="k">ID Layanan</span>
              <span className="v">{String(layanan.id_layanan ?? '–')}</span>
            </div>
            <div>
              <span className="k">Nama layanan</span>
              <span className="v">{String(layanan.nama_layanan ?? '–')}</span>
            </div>
            <div>
              <span className="k">Harga dasar</span>
              <span className="v">{rp(layanan.harga_dasar)}</span>
            </div>
            <div>
              <span className="k">Deskripsi fasilitas</span>
              <span className="v">{String(layanan.deskripsi_fasilitas || '–')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Detail Layanan Barang</h2>
          <div className="d-flex align-items-center flex-wrap gap-3">
            {allowManageDlb ? (
              <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
                <Icon name="plus" />
                <span>Tambah Barang</span>
              </button>
            ) : (
              <span className="text-muted fs-7">Hanya Owner yang dapat mengelola barang layanan.</span>
            )}
          </div>
        </div>

        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Barang</th>
                <th>Jumlah digunakan (per 1 unit)</th>
                <th>Satuan</th>
                {allowManageDlb && <th className="actions">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={allowManageDlb ? 4 : 3} className="table-empty">
                    {allowManageDlb
                      ? 'Belum ada barang untuk layanan ini. Klik “Tambah Barang” untuk memulai.'
                      : 'Belum ada barang yang terdaftar untuk layanan ini.'}
                  </td>
                </tr>
              ) : (
                items.map((row) => {
                  const idB = String(row.id_barang ?? '');
                  const barang = barangById.get(idB);
                  return (
                    <tr key={pkKey(ENTITIES.detail_layanan_barang, row)}>
                      <td>{refLabel('barang', idB, db) || idB}</td>
                      <td>{String(row.jumlah_pakai ?? 0)}</td>
                      <td>{String(barang?.satuan ?? '–')}</td>
                      {allowManageDlb && (
                        <td className="actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-icon btn-light-primary"
                            title="Ubah"
                            aria-label="Ubah"
                            onClick={() => handleOpenEdit(row)}
                          >
                            <Icon name="pencil" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-icon btn-light-danger"
                            title="Hapus"
                            aria-label="Hapus"
                            onClick={() => setDeleteTarget(row)}
                          >
                            <Icon name="trash-2" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">{items.length} barang</div>
      </div>

      <Modal
        open={formOpen}
        title={`${editRow ? 'Ubah' : 'Tambah'} Barang Layanan`}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            {formError && <span className="form-error">{formError}</span>}
            <button type="button" className="btn btn-light" onClick={() => setFormOpen(false)}>
              Batal
            </button>
            <button type="submit" form="form-dlb" className="btn btn-primary">
              <Icon name="save" />
              <span>Simpan</span>
            </button>
          </>
        }
      >
        <form id="form-dlb" onSubmit={handleSubmit} style={{ display: 'contents' }}>
          <div className="full">
            <label htmlFor="dlb-barang" className="form-label required">
              Barang
            </label>
            <select
              id="dlb-barang"
              className="form-select"
              value={idBarang}
              onChange={(e) => {
                setIdBarang(e.target.value);
                if (formError) setFormError('');
              }}
            >
              <option value="">— Pilih —</option>
              {db.barang.map((b) => {
                const bid = String(b.id_barang ?? '');
                return (
                  <option key={bid} value={bid}>
                    {refLabel('barang', bid, db)}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor="dlb-jumlah" className="form-label required">
              Jumlah digunakan (per 1 unit layanan)
            </label>
            <input
              id="dlb-jumlah"
              type="number"
              min={1}
              step={1}
              className="form-control"
              value={jumlahPakai}
              onChange={(e) => {
                setJumlahPakai(e.target.value);
                if (formError) setFormError('');
              }}
            />
          </div>

          <div>
            <span className="form-label">Satuan</span>
            <div className="fw-semibold text-gray-800">
              {selectedBarang ? String(selectedBarang.satuan ?? '–') : '–'}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={deleteTarget !== null}
        entityTitle="Detail Layanan Barang"
        keyLabel={
          deleteTarget
            ? refLabel('barang', deleteTarget.id_barang, db) ||
              pkKey(ENTITIES.detail_layanan_barang, deleteTarget)
            : ''
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
