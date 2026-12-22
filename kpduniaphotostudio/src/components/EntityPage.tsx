import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccess, useAuth } from '../data/auth';
import { ENTITIES, type Entity, type Field, type Row } from '../data/entities';
import {
  canDelete,
  formatDateTime,
  isPesananDibatalkan,
  payRoom,
  payStatus,
  pkKey,
  refLabel,
  rp,
} from '../data/rules';
import { useDB } from '../data/store';
import { Badge } from './Badge';
import { BarangKeluarDetail } from './BarangKeluarDetail';
import { BarangMasukDetail } from './BarangMasukDetail';
import { BarangMasukForm } from './BarangMasukForm';
import { ConfirmDelete } from './ConfirmDelete';
import { EntityForm } from './EntityForm';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { PembayaranForm } from './PembayaranForm';
import { PesananDetail } from './PesananDetail';
import { PesananForm } from './PesananForm';
import { useToast } from './Toast';

interface EntityPageProps {
  entity: Entity;
}

export function EntityPage({ entity }: EntityPageProps) {
  const {
    db,
    removeRow,
    removePesanan,
    removeBarangMasuk,
    removePembayaran,
  } = useDB();
  const { user } = useAuth();
  const { canManage } = useAccess();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const allowManage = canManage(entity.key);
  const allowPay = entity.key === 'pesanan' && canManage('pembayaran');
  const hasDetailAction =
    entity.key === 'pesanan' ||
    entity.key === 'layanan' ||
    entity.key === 'barang_masuk' ||
    entity.key === 'barang_keluar';
  const hasActions = hasDetailAction || allowManage;

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [revealedPasswords, setRevealedPasswords] = useState<Set<string>>(() => new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editRow, setEditRow] = useState<Row | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
  const [detailTarget, setDetailTarget] = useState<Row | null>(null);
  const [payNota, setPayNota] = useState<string | null>(null);
  const [previewImg, setPreviewImg] = useState<{ title: string; src: string } | null>(null);

  const rows = db[entity.key];

  useEffect(() => {
    setSort(null);
    setPage(1);
    setRevealedPasswords(new Set());
  }, [entity.key]);

  useEffect(() => {
    setPage(1);
  }, [query, sort, pageSize]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? rows.filter((row) =>
        entity.fields.some((f) => {
          if (f.type === 'password') return false;
          const v = row[f.name];
          return v !== undefined && v !== null && String(v).toLowerCase().includes(q);
        }),
      )
      : rows;

    if (!sort) {
      return [...base].reverse();
    }

    const dirMul = sort.dir === 'asc' ? 1 : -1;
    const field = entity.fields.find((f) => f.name === sort.key);

    return [...base].sort((a, b) => {
      if (sort.key === '__status_bayar') {
        const sa = payStatus(String(a.no_nota ?? ''), db).label;
        const sb = payStatus(String(b.no_nota ?? ''), db).label;
        return sa.localeCompare(sb, 'id', { numeric: true, sensitivity: 'base' }) * dirMul;
      }

      if (field?.type === 'number' || field?.money) {
        const na = Number(a[sort.key] ?? 0);
        const nb = Number(b[sort.key] ?? 0);
        return (na - nb) * dirMul;
      }

      const va =
        field?.type === 'ref' && field.ref
          ? refLabel(field.ref, a[sort.key], db)
          : String(a[sort.key] ?? '');
      const vb =
        field?.type === 'ref' && field.ref
          ? refLabel(field.ref, b[sort.key], db)
          : String(b[sort.key] ?? '');

      return va.localeCompare(vb, 'id', { numeric: true, sensitivity: 'base' }) * dirMul;
    });
  }, [rows, query, entity.fields, sort, db]);

  const toggleSort = (key: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  );

  const handleOpenAdd = () => {
    if (!allowManage) return;
    setEditRow(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (row: Row) => {
    if (!allowManage) return;
    setEditRow(row);
    setFormOpen(true);
  };

  const handleOpenPay = (row: Row) => {
    if (!allowPay) return;
    const noNota = String(row.no_nota ?? '');
    const { room } = payRoom(noNota, db);
    if (room <= 0) {
      showToast(`Pesanan ${noNota} sudah lunas.`, true);
      return;
    }
    setPayNota(noNota);
  };

  const handleOpenDetail = (row: Row) => {
    if (entity.key === 'layanan') {
      navigate(`/layanan/${encodeURIComponent(String(row.id_layanan ?? ''))}`);
      return;
    }
    setDetailTarget(row);
  };

  const handleConfirmDelete = () => {
    if (!allowManage || !deleteTarget) return;
    const blocked = canDelete(entity.key, deleteTarget, db, user?.id_akun);
    if (blocked) {
      showToast(blocked, true);
      setDeleteTarget(null);
      return;
    }

    let ok = false;
    if (entity.key === 'pesanan') {
      ok = removePesanan(String(deleteTarget.no_nota ?? ''));
    } else if (entity.key === 'barang_masuk') {
      ok = removeBarangMasuk(String(deleteTarget.no_faktur_supplier ?? ''));
    } else if (entity.key === 'pembayaran') {
      ok = removePembayaran(
        String(deleteTarget.id_pembayaran ?? ''),
        String(deleteTarget.no_nota ?? ''),
      );
    } else {
      ok = removeRow(entity.key, pkKey(entity, deleteTarget));
    }

    if (ok) {
      showToast('Data dihapus');
    }
    setDeleteTarget(null);
  };

  const renderCell = (row: Row, f: Field) => {
    const val = row[f.name];

    if (f.type === 'password') {
      const rowKey = pkKey(entity, row);
      const shown = revealedPasswords.has(rowKey);
      return (
        <div className="d-flex align-items-center gap-2">
          <span>{shown ? String(val ?? '') : '••••••••'}</span>
          <button
            type="button"
            className="btn btn-sm btn-icon btn-light"
            aria-label={shown ? 'Sembunyikan password' : 'Tampilkan password'}
            title={shown ? 'Sembunyikan password' : 'Tampilkan password'}
            onClick={() =>
              setRevealedPasswords((prev) => {
                const next = new Set(prev);
                if (next.has(rowKey)) next.delete(rowKey);
                else next.add(rowKey);
                return next;
              })
            }
          >
            <Icon name={shown ? 'eye-off' : 'eye'} />
          </button>
        </div>
      );
    }

    if (f.type === 'datetime') {
      return formatDateTime(val);
    }

    if (f.name === 'bukti_bayar') {
      const buktiData = row.bukti_data ? String(row.bukti_data) : '';
      const buktiName = val ? String(val) : '';
      if (buktiData) {
        return (
          <button
            type="button"
            className="btn btn-sm btn-light-primary"
            onClick={() => setPreviewImg({ title: buktiName || 'Bukti bayar', src: buktiData })}
          >
            <Icon name="image" />
            <span>Lihat</span>
          </button>
        );
      }
      return buktiName || <span className="text-muted">–</span>;
    }

    if (f.type === 'ref' && f.ref) {
      if (val === undefined || val === null || val === '') {
        return <span className="text-muted">–</span>;
      }
      return refLabel(f.ref, val, db);
    }

    if (f.money) {
      return rp(val);
    }

    if (f.name.startsWith('status')) {
      const str = String(val ?? (f.name === 'status_pesanan' ? 'Aktif' : ''));
      return <Badge variant={str === 'Aktif' ? 'success' : 'danger'}>{str || '–'}</Badge>;
    }

    if (f.name === 'role' || f.name === 'kategori_layanan' || f.name === 'kategori_barang') {
      const str = String(val ?? '');
      return str ? <Badge variant="primary">{str}</Badge> : <span className="text-muted">–</span>;
    }

    if (f.name === 'selisih') {
      const n = Number(val ?? 0);
      const variant = n < 0 ? 'danger' : n > 0 ? 'warning' : 'success';
      return <Badge variant={variant}>{n > 0 ? `+${n}` : String(n)}</Badge>;
    }

    if (entity.key === 'barang' && f.name === 'stok') {
      const stok = Number(val ?? 0);
      const min = Number(row.stok_minimum ?? 0);
      if (stok <= min) {
        return <Badge variant="danger">{`${stok} (menipis)`}</Badge>;
      }
      return String(stok);
    }

    if (val === undefined || val === null || val === '') {
      return <span className="text-muted">–</span>;
    }

    return String(val);
  };

  const colCount = entity.fields.length + (entity.key === 'pesanan' ? 1 : 0) + (hasActions ? 1 : 0);

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Daftar {entity.title}</h2>
          <div className="d-flex align-items-center flex-wrap gap-3">
            <div className="search">
              <Icon name="search" />
              <input
                type="search"
                className="form-control form-sm"
                placeholder="Cari..."
                aria-label={`Cari ${entity.title}`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {entity.key === 'pembayaran' ? (
              <span className="text-muted fs-7">
                Pembayaran dicatat dari menu Pesanan (ikon dompet).
              </span>
            ) : entity.key === 'barang_keluar' ? (
              <span className="text-muted fs-7">
                Barang keluar dicatat otomatis saat pesanan disimpan.
              </span>
            ) : allowManage ? (
              <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
                <Icon name="plus" />
                <span>Tambah {entity.title}</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                {entity.fields.map((f) => {
                  if (f.type === 'password') {
                    return <th key={f.name}>{f.label}</th>;
                  }
                  const active = sort?.key === f.name;
                  const iconName = active
                    ? sort.dir === 'asc'
                      ? 'arrow-up'
                      : 'arrow-down'
                    : 'arrow-up-down';
                  return (
                    <th key={f.name}>
                      <button
                        type="button"
                        className={`th-sort${active ? ' active' : ''}`}
                        onClick={() => toggleSort(f.name)}
                        aria-label={`Urutkan berdasarkan ${f.label}`}
                      >
                        <span>{f.label}</span>
                        <Icon name={iconName} />
                      </button>
                    </th>
                  );
                })}
                {entity.key === 'pesanan' && (
                  <th>
                    <button
                      type="button"
                      className={`th-sort${sort?.key === '__status_bayar' ? ' active' : ''}`}
                      onClick={() => toggleSort('__status_bayar')}
                      aria-label="Urutkan berdasarkan Status bayar"
                    >
                      <span>Status bayar</span>
                      <Icon
                        name={
                          sort?.key === '__status_bayar'
                            ? sort.dir === 'asc'
                              ? 'arrow-up'
                              : 'arrow-down'
                            : 'arrow-up-down'
                        }
                      />
                    </button>
                  </th>
                )}
                {hasActions && <th className="actions">Aksi</th>}
              </tr>
            </thead>
            <tbody>
                {
                  paged.length === 0 ? (
                    <tr>
                      <td colSpan={colCount} className="table-empty">
                        {rows.length === 0
                          ? entity.key === 'barang_keluar'
                            ? 'Belum ada data. Barang keluar dicatat otomatis saat pesanan disimpan.'
                            : entity.key === 'pembayaran'
                              ? 'Belum ada data. Pembayaran dicatat dari menu Pesanan (ikon dompet).'
                              : `Belum ada data. Klik “Tambah ${entity.title}” untuk memulai.`
                          : 'Tidak ada hasil untuk pencarian ini.'}
                      </td>
                    </tr>
                  ) : (
                      paged.map((row) => {
                        const key = pkKey(entity, row);
                        const status =
                          entity.key === 'pesanan' ? payStatus(String(row.no_nota ?? ''), db) : null;
                        const cancelled = entity.key === 'pesanan' && isPesananDibatalkan(row);
                        const rowClickable = entity.key === 'layanan';

                        return (
                          <tr
                            key={key}
                            style={rowClickable ? { cursor: 'pointer' } : undefined}
                            tabIndex={rowClickable ? 0 : undefined}
                            onClick={rowClickable ? () => handleOpenDetail(row) : undefined}
                            onKeyDown={
                              rowClickable
                                ? (e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleOpenDetail(row);
                                  }
                                }
                                : undefined
                            }
                          >
                            {entity.fields.map((f) => (
                              <td key={f.name}>{renderCell(row, f)}</td>
                            ))}
                            {status && (
                              <td>
                                <Badge variant={status.variant}>{status.label}</Badge>
                              </td>
                            )}
                            {hasActions && (
                              <td
                                className="actions"
                                onClick={rowClickable ? (e) => e.stopPropagation() : undefined}
                              >
                                {hasDetailAction && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-icon btn-light-primary"
                                    title="Detail"
                                    aria-label="Detail"
                                    onClick={() => handleOpenDetail(row)}
                                  >
                                    <Icon name="eye" />
                                  </button>
                                )}
                                {entity.key === 'pesanan' && allowPay && !cancelled && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-icon btn-light-primary"
                                    title="Catat pembayaran"
                                    aria-label="Catat pembayaran"
                                    onClick={() => handleOpenPay(row)}
                                  >
                                    <Icon name="wallet" />
                                  </button>
                                )}
                                {allowManage && !cancelled && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-icon btn-light-primary"
                                    title="Ubah"
                                    aria-label="Ubah"
                                    onClick={() => handleOpenEdit(row)}
                                  >
                                    <Icon name="pencil" />
                                  </button>
                                )}
                                {allowManage && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-icon btn-light-danger"
                                    title="Hapus"
                                    aria-label="Hapus"
                                    onClick={() => setDeleteTarget(row)}
                                  >
                                    <Icon name="trash-2" />
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
              )}
            </tbody>
          </table>
        </div>

          <div className="table-foot-wrap">
            <span>
              {filtered.length === 0
                ? `0 dari ${rows.length} data`
                : `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filtered.length)} dari ${filtered.length} data`}
              {filtered.length !== rows.length ? ` (total ${rows.length})` : ''}
            </span>

            <div className="pagination">
              <select
                className="form-select form-sm"
                aria-label="Jumlah baris per halaman"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
              >
                <option value={10}>10 / halaman</option>
                <option value={25}>25 / halaman</option>
                <option value={50}>50 / halaman</option>
              </select>

              <button
                type="button"
                className="btn btn-sm btn-icon btn-light"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Halaman sebelumnya"
                title="Halaman sebelumnya"
              >
                <Icon name="chevron-left" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn btn-sm ${p === safePage ? 'btn-primary' : 'btn-light'}`}
                  onClick={() => setPage(p)}
                  aria-label={`Halaman ${p}`}
                  aria-current={p === safePage ? 'page' : undefined}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                className="btn btn-sm btn-icon btn-light"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Halaman berikutnya"
                title="Halaman berikutnya"
              >
                <Icon name="chevron-right" />
              </button>
            </div>
          </div>
        </div>

        {entity.key === 'pesanan' ? (
          <PesananForm
            open={formOpen}
            editRow={editRow}
            onClose={() => setFormOpen(false)}
          />
        ) : entity.key === 'pembayaran' ? (
          <PembayaranForm
            open={formOpen}
            noNota={String(editRow?.no_nota ?? '')}
            editRow={editRow}
            onClose={() => setFormOpen(false)}
          />
        ) : entity.key === 'barang_masuk' ? (
          <BarangMasukForm
            open={formOpen}
            editRow={editRow}
            onClose={() => setFormOpen(false)}
          />
        ) : (
          <EntityForm
            open={formOpen}
            entity={ENTITIES[entity.key]}
            editRow={editRow}
            onClose={() => setFormOpen(false)}
          />
        )}

        {entity.key === 'pesanan' && (
          <>
            <PesananDetail
              open={detailTarget !== null}
              pesanan={detailTarget}
              onClose={() => setDetailTarget(null)}
            />
            <PembayaranForm
              open={payNota !== null}
              noNota={payNota ?? ''}
              editRow={null}
              onClose={() => setPayNota(null)}
            />
          </>
        )}

        {entity.key === 'barang_masuk' && (
          <BarangMasukDetail
            open={detailTarget !== null}
            header={detailTarget}
            onClose={() => setDetailTarget(null)}
          />
        )}

        {entity.key === 'barang_keluar' && (
          <BarangKeluarDetail
            open={detailTarget !== null}
            header={detailTarget}
            onClose={() => setDetailTarget(null)}
          />
        )}

        <ConfirmDelete
          open={deleteTarget !== null}
          entityTitle={entity.title}
          keyLabel={deleteTarget ? pkKey(entity, deleteTarget) : ''}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />

        <Modal
          open={previewImg !== null}
          title={previewImg?.title ?? 'Bukti bayar'}
          onClose={() => setPreviewImg(null)}
          footer={
            <button type="button" className="btn btn-light" onClick={() => setPreviewImg(null)}>
              Tutup
            </button>
          }
        >
          {previewImg && (
            <div className="full text-center">
              <img
                src={previewImg.src}
                alt={previewImg.title}
                style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: 'var(--radius)' }}
              />
            </div>
          )}
        </Modal>
      </>
      );
}
