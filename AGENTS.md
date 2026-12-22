# AGENTS.md — Dunia Photo Studio · Sistem Informasi (React + Vercel)

Dokumen ini adalah **satu-satunya instruksi kerja** untuk agent. Baca seluruhnya sebelum menulis kode. Bila ada yang tidak jelas, ikuti bagian **§1 Prioritas sumber** dan **§11 Keputusan terbuka**; jangan menebak.

> **Versi revisi (pasca masukan dosen + ERD baru).** Perubahan dari versi sebelumnya ditandai **[Revisi]**. Ringkasan lengkap ada di **§14**.

---

## 1. Tujuan & prioritas sumber kebenaran

Bangun ulang aplikasi `reference/dunia-photo-studio.html` (HTML satu file, data di `localStorage`) menjadi aplikasi **React** yang di-deploy ke **Vercel**, dengan tampilan mengikuti **Metronic v8.2 demo1 (dark-sidebar)**.

Bila sumber saling bertentangan, urutannya:

| Aspek | Sumber yang menang |
|---|---|
| **Revisi dosen** [Revisi] | **§4, §7, §8, §14 dokumen ini** — mengalahkan HTML acuan di mana pun berbeda |
| **Perilaku / alur UX** (form, validasi, aturan hitung, menu) | `reference/dunia-photo-studio.html` (untuk hal yang tidak diubah revisi) |
| **Tampilan** (warna, ukuran, komponen) | Bagian **§5** dokumen ini + `src/styles/dps.css` (turunan Metronic v8.2). **Bukan** nilai CSS di HTML. |
| **Struktur data** (tabel, kolom, kunci, relasi) | ERD revisi `reference/erd-fisik.png`; bila ada ketidakcocokan/typo di ERD, pakai **§6** (sudah direkonsiliasi) |

Berkas yang harus ada di repo (user menyediakan):

```
reference/dunia-photo-studio.html     ← HTML acuan UI/UX (sebagian perilakunya sudah usang → lihat §14)
reference/erd-fisik.png               ← fisik_refpart2_1_drawio.png (ERD REVISI: tipe data + PK/FK) [Revisi]
reference/erd-konseptual.png          ← ERD konseptual lama; bila berbeda dari erd-fisik.png, ABAIKAN
src/styles/dps.css                    ← design system (disediakan; revisi hanya boleh MENAMBAH blok di akhir, §5.4)
docs/ui-kit.html                      ← UI Kit visual (acuan tampilan)
```

---

## 2. Tech stack (sesederhana mungkin)

| Hal | Pilihan |
|---|---|
| Build tool | **Vite** + **React** + **TypeScript** (versi mengikuti `package.json`; jangan downgrade) |
| Routing | `react-router-dom` dengan **`HashRouter`** (tidak perlu `vercel.json`/rewrite) |
| State | React **Context + `useReducer`**, tanpa library state |
| Data | **`localStorage`** (kunci `dps_db_v2`, `dps_theme`, `dps_session`), **Tanpa backend, tanpa database.** Login hanya memakai tabel `akun` lokal (§4.9). [Revisi] |
| Styling | **`src/styles/dps.css`** (CSS biasa). **Dilarang**: Bootstrap, Tailwind, MUI, shadcn, styled-components |
| Ikon | `lucide-react` |
| Font | `@fontsource/inter` (impor bobot 400, 500, 600, 700) |
| Deploy | Vercel, preset **Vite**: build `npm run build`, output `dist`. Tanpa environment variable |

`src/main.tsx` mengimpor, berurutan: `@fontsource/inter/{400,500,600,700}.css`, lalu `./styles/dps.css`. **Jangan menambah dependensi** tanpa persetujuan user. Combobox pencarian (§4.10) dan pemilih foto **dibuat sendiri**, bukan library.

### Struktur folder

```
src/
  main.tsx  App.tsx                 # HashRouter + layout + guard login
  styles/dps.css
  data/
    entities.ts                     # konfigurasi entitas — §6
    seed.ts                         # data awal (sudah dimigrasi ke skema baru, §9.2)
    rules.ts                        # nextId, nextNota, recalcBayar, payStatus, canDelete, planStok, rp(), validasi, tanggal-jam, foto
    store.tsx                       # DBContext + useReducer + persist localStorage
    auth.tsx                        # AuthContext: login/logout/sesi (dps_session)        [Revisi]
    permissions.ts                  # matriks hak akses per role — §4.13                 [Tahap 2]
  components/
    Layout.tsx  Sidebar.tsx  Header.tsx  Toolbar.tsx  useTheme.ts
    Modal.tsx  Toast.tsx  Badge.tsx  Icon.tsx
    EntityPage.tsx  EntityForm.tsx  ConfirmDelete.tsx
    PesananForm.tsx  PesananDetail.tsx  PembayaranForm.tsx  BuktiDropzone.tsx
    BarangMasukForm.tsx  BarangMasukDetail.tsx  BarangKeluarDetail.tsx
    SearchSelect.tsx  FotoUploader.tsx  imageUtils.ts                                     [Revisi]
  pages/
    Dashboard.tsx  EntityRoute.tsx  LayananDetail.tsx  Login.tsx                          [Revisi]
```

Satu komponen **`EntityPage` generik** melayani semua entitas **kecuali** form khusus Pesanan dan Pembayaran.

---

## 3. Navigasi & rute

Sidebar (urutan dan ikon Lucide **persis**, tidak berubah):

| Grup | Menu | Rute | Ikon |
|---|---|---|---|
| (tanpa judul) | Dashboard | `/dashboard` | `layout-dashboard` |
| Transaksi | Pesanan | `/pesanan` | `receipt` |
| | Pembayaran | `/pembayaran` | `wallet` |
| Data master | Pelanggan | `/pelanggan` | `users` |
| | Layanan | `/layanan` | `camera` |
| | Detail Layanan Barang | `/detail_layanan_barang` | `boxes` |
| | Karyawan | `/karyawan` | `contact` |
| | Akun | `/akun` | `key-round` |
| Inventori | Barang | `/barang` | `package` |
| | Barang Masuk | `/barang_masuk` | `package-plus` |
| | Barang Keluar | `/barang_keluar` | `package-minus` |
| | Supplier | `/supplier` | `truck` |
| | Opname Barang | `/opname_barang` | `clipboard-check` |

- **Tidak ada menu/rute Detail Pesanan.** Detail dibuka dari ikon **mata** di tabel Pesanan (modal).
- **[Revisi] Rute `/login`** berada **di luar** `Layout` (tanpa sidebar/header). Pengguna belum login → semua rute lain redirect ke `/login`. Sudah login membuka `/login` → redirect `/dashboard`. Rute tak dikenal → `/dashboard` (bila sudah login).
- Klik menu di layar < 992px menutup drawer sidebar.

---

## 4. Perilaku per halaman

### 4.1 Dashboard
(Tidak berubah.)
- Kartu statistik (grid `.stats`): **Total nilai pesanan** (ikon `banknote`, Σ `pesanan.total_harga`), **Barang stok menipis** (ikon `triangle-alert`, `stok ≤ stok_minimum`), lalu satu kartu per entitas **kecuali `detail_pesanan`**. Kartu entitas bisa diklik.
- Dua kartu tabel (`.grid-2`): **Pesanan terbaru** (5 teratas, urut `tanggal_pesanan` menurun; No. nota, Pelanggan, Total) dan **Stok menipis**. Kosong → "Belum ada pesanan." / "Semua stok aman."

### 4.2 Halaman daftar (semua entitas)
- Kartu berisi header (judul **"Daftar {Entitas}"**, kolom cari, tombol **"Tambah {Entitas}"**), tabel, dan footer **"{n} dari {total} data"**.
- Pencarian: *case-insensitive*, mencocokkan semua kolom kecuali password, pada **nilai mentah**.
- Tabel kosong: **`Belum ada data. Klik “Tambah {Entitas}” untuk memulai.`** Hasil pencarian kosong: `Tidak ada hasil untuk pencarian ini.`
- Aksi baris: **pensil** (Ubah), **tempat sampah** (Hapus). Khusus Pesanan + **mata** (Detail) dan **dompet** (Catat pembayaran). Semua tombol ikon wajib `title` + `aria-label`.
- Halaman **Pembayaran** dan **Barang Keluar** tidak punya tombol Tambah; teks bantu: *"Pembayaran dicatat dari menu Pesanan (ikon dompet)."* / *"Barang keluar dicatat otomatis saat pesanan disimpan."* Halaman **Barang Keluar** hanya-baca (tanpa kolom Aksi).
- Urutan baris = urutan penyimpanan.

**Aturan render sel:**

| Kondisi | Tampilan |
|---|---|
| Kolom referensi (FK) | `ID · nama` (dari `labelField`); `pesanan` hanya `no_nota`; **`detail_pesanan` → `{id} · Nota {no_nota} · {nama_layanan}`** [Revisi]; kosong → `–` abu |
| Password | `••••••••` |
| `bukti_bayar` | ada `bukti_data` → tombol sm **"Lihat"**; hanya nama berkas → nama; kosong → `–` |
| Kolom uang | `Rp 1.234.567` |
| **Tipe `datetime`** [Revisi] | `YYYY-MM-DD` bila tanpa jam, `YYYY-MM-DD HH:mm` bila ada jam |
| Kolom berawalan `status` | `Aktif` = success, selain itu danger |
| `role`, `kategori_layanan`, `kategori_barang` | badge primary |
| `selisih` | `<0` danger, `>0` warning (`+n`), `0` success |
| `stok ≤ stok_minimum` | badge danger `"{stok} (menipis)"` |
| Kolom **Status bayar** (hanya Pesanan) | `Belum dibayar` · `Lunas` · `Sisa Rp x` — §7.3 |

### 4.3 Form tambah/ubah generik (`EntityForm`)
- Modal 560px, grid 2 kolom (1 kolom < 992px); `textarea` selalu `full`.
- Tipe field: `text`, `number`, `date`, `select`, `ref`, `password`, `textarea`. Wajib diberi `*` merah.
- **Kunci utama**: saat *tambah*, bila ada prefix ID, terisi otomatis `nextId()` dan **masih bisa diubah**; saat *ubah* **readonly**. Field `auto` readonly, placeholder `Dihitung otomatis`.
- `barang_masuk.total_pengeluaran` dan `opname_barang.selisih` dihitung otomatis saat simpan (§7.5).
- Tombol: **Batal** (light), **Simpan** (primary, ikon `save`). Galat inline di kiri footer (`.form-error`).
- **[Revisi] Validasi tambahan** setelah cek wajib/PK: panggil `validateEntity()` di `rules.ts` (aturan Layanan & Akun, §7.6–§7.7).
- **[Revisi] `EntityForm` menerima prop opsional `onSaved?: (row: Row) => void`** (dipanggil setelah simpan *tambah* berhasil) — dipakai quick-add pelanggan (§4.4).
- **[Revisi] Layanan**: tidak ada field Durasi; **Harga dasar wajib** dan dibatasi rentang (§7.7).

### 4.4 Form Pesanan (khusus) — modal lebar 1000px [Revisi besar]
Urutan elemen:

1. **No. nota** — **otomatis** (`nextNota()`, §7.1), **readonly** baik tambah maupun ubah; tampil nilai yang akan dipakai.
2. **Pelanggan** — `SearchSelect` (§4.10) yang bisa dicari (ID, nama, no. telepon) + aksi **"Tambah pelanggan baru"** (di dasar daftar dan/atau tombol di samping label). Aksinya membuka `EntityForm` pelanggan di atas modal Pesanan; setelah tersimpan (lewat `addRow`) pelanggan baru **langsung terpilih**.
3. **Karyawan pencatat** — **tidak ada input**. Tampil teks readonly `ID · nama`:
   - *tambah*: karyawan milik akun yang sedang login;
   - *ubah*: tetap karyawan asal pesanan (tidak berganti).
4. **Tanggal pesanan** dan **Tanggal selesai** — masing-masing sepasang input **tanggal** (wajib) + **jam** (`<input type="time">`, **opsional/boleh kosong**). Keduanya **wajib** (tanggal). Aturan §7.4: tidak boleh sebelum hari ini; selesai tidak boleh sebelum pesanan. `min` pada input tanggal = `todayIso()` (saat *ubah*: `min` = yang lebih awal antara hari ini dan nilai asal, agar pesanan lama tetap bisa diedit).
5. **Foto pesanan** — `FotoUploader` (§4.11): unggah satu/banyak foto; foto yang sudah diunggah tampil sebagai thumbnail (nama + tombol hapus).
6. **Item pesanan** — daftar **blok item** (bukan `<table>`, agar dropdown tidak terpotong `overflow`). Form baru dimulai dengan **satu blok kosong**; tombol **"Tambah layanan"** menambah blok. Isi tiap blok:
   - **Layanan** — `SearchSelect` (cari ID/nama; label `ID · nama`).
   - **Foto dipilih** — daftar thumbnail dari foto yang sudah diunggah, **bisa pilih satu atau lebih** (toggle; ada tanda terpilih). Foto harus diunggah dulu baru bisa dipilih.
   - **Jumlah copy** (`jumlah_foto`) — input angka integer (`min=1`, default `1`, bisa diedit). Teks bantu: `{n} foto × {copy} copy = {n×copy} cetak` (`n` = foto terpilih).
   - **Warna** (`–`/`Colour`/`B/W`), **Layar** (teks).
   - **Subtotal** — readonly, = `harga_dasar layanan × max(1, foto terpilih) × jumlah_foto` (§7.4). **Tidak ada kolom Ukuran** (ukuran kini bagian dari layanan, mis. layanan "Cetak foto 3x4").
   - Tombol hapus blok (`trash-2`, `aria-label`).
   - **Layanan yang sama boleh muncul lebih dari sekali** (mis. layanan sama dengan set foto berbeda).
7. Footer: **`Total: Rp …`** langsung (Σ subtotal), galat inline, Batal, Simpan.

Simpan: validasi §8; `total_harga` = `orderTotal()`; baris item **mempertahankan `id_detail_pesanan` yang sudah ada** (saat *ubah*), baris baru diberi ID baru berurutan (`D01`, `D02`…); baris yang dihapus dari form dihapus dari `detail_pesanan`; lalu `recalcBayar(no_nota)`.

*Baris lama (legacy, dari seed):* `foto_dipilih` bukan JSON (mis. `IMG_001-003`). Saat *ubah*, tampilkan teksnya sebagai catatan readonly "Foto lama: …" dan pertahankan `jumlah_foto` tersimpan (kini bisa diedit).

### 4.5 Detail Pesanan — modal 900px (ikon mata)
Info (Pelanggan, Karyawan pencatat, **Tanggal pesanan**, **Tanggal selesai**, Total harga; tanggal diformat dengan jam bila ada) + tabel baris `detail_pesanan` nota tsb: **Layanan, Foto dipilih, Jumlah copy, Warna, Layar, Subtotal**. Kolom Foto dipilih: thumbnail kecil + nama bila JSON; teks apa adanya bila legacy. Subtotal = turunan (§7.4). **Hanya-baca**, tombol **Tutup**.

### 4.6 Form Pembayaran (tidak berubah)
- Judul: `Catat Pembayaran – Nota {no}` / `Ubah Pembayaran – Nota {no}`. Nota tidak bisa diganti.
- Info: pelanggan, Total, sudah dibayar (pembayaran lain), **sisa tagihan** (`room`).
- Field: **Tanggal bayar** (default hari ini, wajib), **Metode bayar** (`Tunai`/`Transfer`/`QRIS`), **Jumlah dibayar (DP)** (wajib, bulat, min 1, max `room`, default `room`), **Bukti bayar** (opsional, §4.7).
- Pesanan lunas saat *tambah* → toast galat `Pesanan {no} sudah lunas.`, modal tidak dibuka.

### 4.7 Bukti bayar (`BuktiDropzone`) (tidak berubah perilakunya)
- `.dropzone`: seret & lepas, klik pilih berkas (`accept="image/*"`), atau **"Gunakan kamera"** (`getUserMedia` → fallback `capture`). **Matikan semua track** saat ditutup/diambil/dibatalkan.
- Non-gambar → toast `Berkas harus berupa gambar.`
- Diperkecil (sisi terpanjang ≤ 1000px), JPEG 0,75 → `bukti_data`. `bukti_bayar` = nama berkas (kamera: `kamera-{timestamp}.jpg`). Pratinjau + nama + tombol **Hapus**.
- **[Revisi]** Fungsi `resizeImageToJpeg(file, maxSide, quality)` dipindah ke `imageUtils.ts` agar dipakai bersama `FotoUploader`; `BuktiDropzone` memanggilnya dengan `(1000, 0.75)` sehingga perilakunya identik.

### 4.8 Umum
- Modal: tutup dengan **Esc**, klik latar, atau Batal/Tutup. **[Revisi] Modal bertumpuk**: Esc dan klik latar hanya menutup modal **paling atas** (`Modal.tsx` memakai tumpukan modul-level).
- Toast (kanan-bawah, 2,8 detik): `Perubahan disimpan`, `{Entitas} ditambahkan`, `Pesanan ditambahkan`, `Pembayaran dicatat`, `Data dihapus`. Galat memakai `.toast.error`.
- Hapus: modal konfirmasi **"Hapus {Entitas}?"** — *"Data **{kunci}** akan dihapus dan tidak bisa dikembalikan."*, tombol **Batal** + **Hapus**.
- Tema terang/gelap: tombol di header, disimpan di `dps_theme`; belum dipilih → ikuti `prefers-color-scheme`. **[Revisi]** logikanya diekstrak ke `useTheme.ts` agar halaman Login ikut menerapkan tema tersimpan (tanpa tombol ganti tema di Login).

### 4.9 Login / logout [Revisi — baru]
- **Halaman Login** (`/login`): kartu terpusat (kelas `.auth-wrap`/`.auth-card`, §5.4) berisi logo + "Dunia Photo Studio", field **Username** dan **Password** (`type="password"`), tombol **Masuk** (primary). Tanpa "lupa password", tanpa registrasi, tanpa menampilkan kredensial di UI.
- **Autentikasi**: cocokkan `username` + `password` dengan baris `akun` (perbandingan teks apa adanya — demo). Syarat: `akun.status_akun = Aktif` **dan** karyawan terkait `status_karyawan = Aktif`.
- **Sesi**: simpan `id_akun` di `localStorage` kunci **`dps_session`**. Pengguna aktif diturunkan dari `db` setiap render; bila akun/karyawan hilang atau Nonaktif → dianggap logout dan sesi dibersihkan.
- **Header** (setelah login): `{nama_karyawan} · {role}` dan tombol **Keluar** (ikon `log-out`, `title`+`aria-label` "Keluar") di sebelah tombol tema. Keluar = hapus `dps_session` → `/login` (tanpa `confirm()`).
- **Peran**: hak akses per role mengikuti **§4.13**. Peran juga dipakai untuk **identitas** (mis. karyawan pencatat otomatis, §4.4).
- Akun uji dari seed (password semuanya `password123`): `meursault.owner` (Owner), `faust.kasir` (Kasir), `donqui.foto` (Fotografer); `sinclair.foto` Nonaktif (harus ditolak).
- Dilarang `console.log` kredensial. Jangan mengklaim ini aman (§13.5).

### 4.10 `SearchSelect` (combobox pencarian) [Revisi — baru]
- Komponen sendiri: input teks yang menampilkan label terpilih; mengetik **memfilter** opsi (*case-insensitive*, cocokkan label + teks pencarian tambahan: ID, no. telepon).
- Daftar turun (`.combo-list`, tinggi maksimum + scroll), item aktif tersorot; **panah atas/bawah + Enter** memilih, **Esc menutup daftar saja** (hentikan propagasi agar modal tidak ikut tertutup), klik di luar menutup.
- Aksesibilitas: `role="combobox"`, `aria-expanded`, `aria-controls`, daftar `role="listbox"`, item `role="option"`; `aria-label` wajib.
- Kosong → teks "Tidak ada hasil." Prop opsional `footerAction` (label + handler) untuk "Tambah pelanggan baru".
- Tidak boleh berada di dalam container ber-`overflow` yang memotong daftar.

### 4.11 `FotoUploader` [Revisi — baru]
- `.dropzone` multi-berkas (`<input type="file" multiple accept="image/*">`, seret-lepas atau klik). Non-gambar → toast `Berkas harus berupa gambar.`; nama berkas sudah ada → toast `Foto {nama} sudah diunggah.`
- Tiap foto diperkecil dengan `resizeImageToJpeg(file, 800, 0.7)` (sisi terpanjang ≤ 800px, JPEG 0,7).
- Foto hanya hidup di state form Pesanan (kolam foto). Saat *ubah*, kolam dibangun dari gabungan foto semua baris item nota itu (unik per nama). Menghapus foto dari kolam mencabutnya dari semua pilihan item.
- Tidak mengakses kamera, tidak mengirim ke jaringan.

### 4.12 Form Barang Masuk (`BarangMasukForm`) [Tahap 2]
- `EntityPage` untuk `barang_masuk` memakai `BarangMasukForm` (`Modal` + `<form id="form-barang_masuk">`).
- Urutan field: **No. faktur supplier** (teks, wajib, PK manual, readonly saat *ubah*), **Barang** (ref, wajib), **Supplier** (ref, wajib), **Tanggal masuk** (`date`), **Jumlah masuk** (`number`), **Harga beli satuan** (teks readonly otomatis dari `barang.harga_satuan` via `hargaBeliBarang()`, tampil `Rp …` atau `–`, teks bantu *"Diambil otomatis dari harga satuan barang."*).
- Saat *ubah*, bila `id_barang` tidak diganti, `harga_beli_satuan` tersimpan dipertahankan; bila diganti, tarik harga barang baru.
- Footer (kiri → kanan): **`Total pengeluaran: Rp …`** (live = `jumlah_masuk × harga_beli_satuan` via `totalPengeluaran()`), galat inline (`.form-error`), Batal, Simpan.

### 4.13 Hak akses per role (`permissions.ts`) [Tahap 2]
- Matriks:
  - **Owner & Admin**: `manage` semua entitas kecuali `barang_keluar` (`view`).
  - **Kasir**: `manage` (`pesanan`, `pembayaran`, `pelanggan`, `barang_masuk`, `opname_barang`); `view` (`layanan`, `detail_layanan_barang`, `karyawan`, `supplier`, `barang`, `barang_keluar`); `none` (`akun`).
  - **Fotografer**: `view` (`pesanan`, `layanan`, `barang`); `none` (lainnya).
  - **Editor / role lain**: `none` semua entitas (hanya Dashboard).
- `detail_pesanan` mengikuti `pesanan`. Dashboard tampil untuk semua role.
- Penerapan: Sidebar sembunyikan item tanpa `view` & judul grup kosong; rute tanpa `view` redirect diam-diam ke `/dashboard`; `EntityPage` sembunyikan tombol Tambah/Ubah/Hapus & kolom Aksi bila kosong (Pesanan tetap tampil ikon mata; ikon dompet hanya bila `canManage('pembayaran')`); `PesananForm` sembunyikan "Tambah pelanggan baru" bila tanpa `canManage('pelanggan')`; Dashboard tampilkan kartu/tabel hanya bila `canView` entitas sumbernya. (Kontrol tampilan demo, bukan keamanan.)

### 4.14 Stok otomatis (`planStok`) [Tahap 3]
- Resep (`detail_layanan_barang`) menyatakan barang yang terpakai untuk satu cetak sebuah layanan. Saat pesanan disimpan, sistem menghitung pemakaian barang (`jumlah_pakai × jumlahCetak(fotoCount, copies)`), mencatatnya di `barang_keluar`, dan mengurangi `barang.stok`. Mengubah atau menghapus pesanan menyesuaikan atau mengembalikan stok. Tidak ada CRUD manual untuk `barang_keluar`.
- Barang masuk dan opname tetap **tidak** mengubah stok (§11-C); penambahan stok dilakukan manual lewat edit Barang oleh Owner.
- `planStok(state, noNota, finalItems)` di `rules.ts` menghitung delta stok (`Σ desired − Σ existing`); pesanan lama tanpa catatan `barang_keluar` dilewati (tidak dikurangkan mundur). Bila `stok - delta < 0`, pesanan ditolak dengan pesan inline/toast tanpa mengubah state. `SAVE_PESANAN` dan `REMOVE_PESANAN` di `store.tsx` menerapkan hasil `planStok`.

---

## 5. Panduan UI (Metronic v8.2 demo1 · layout *dark-sidebar*)

> Nilai di bawah diambil dari template `metronic_laravel_v8_2_0_demo1.zip`.
> **Sumber kode: `src/styles/dps.css`. Hasil visual: `docs/ui-kit.html`.** Jangan menulis warna/ukuran literal di komponen; pakai variabel CSS & kelas yang ada.

### 5.1 Perbedaan penting: nilai Metronic ≠ nilai di HTML acuan
HTML acuan memakai palet lama. **Ganti** sesuai tabel (ikuti kolom kanan):

| Token | Di HTML acuan | **Pakai (Metronic v8.2)** |
|---|---|---|
| Primary | `#1b84ff` | **`#3E97FF`** (active `#0095e8`, light `#f1faff`) |
| Success | `#17c653` | **`#50cd89`** (light `#e8fff3`) |
| Danger | `#f8285a` | **`#f1416c`** (light `#fff5f8`) |
| Warning | `#f6c000` | **`#ffc700`** (light `#fff8dd`) |
| Latar halaman | `#f5f8fa` | **`#fcfcfc`** |
| Sidebar | `#1e1e2d` | **`#131313`** (separator `#393945`) |
| Tinggi header | 65px | **74px** (60px < 992px) |
| Kartu | radius 8px, bayangan `0 0 20px` | radius **.625rem**, border 1px `#F1F1F2`, bayangan `0 4px 12px rgba(0,0,0,.03)` |
| Tombol | 600 · 13px · pad 9×16 | **500 · 1.1rem · pad .775rem 1.5rem** · radius .475rem |
| Input | pad 9×13 | **pad .775rem 1rem · 1.1rem · weight 500** · border `#DBDFE9` |
| Judul halaman | di header (16px) | di **toolbar** di bawah header (`fs-3`, bold) + breadcrumb |

### 5.2 Token
- **Font**: Inter. **Root font-size 13px** (12px < 992px); semua ukuran dalam `rem`.
- **Skala**: `fs-1` 22.75px · `fs-2` 19.5 · `fs-3` 17.55 · `fs-4` 16.25 · `fs-5` 14.95 · `fs-6` 13.97 · `fs-7` 12.35 · `fs-8` 11.05 · base 13px. Bobot: 400 / `fw-semibold` 500 / `fw-bold` 600 / `fw-bolder` 700.
- **Abu**: `100 #F9F9F9` · `200 #F1F1F2` · `300 #DBDFE9` · `400 #B5B5C3` · `500 #99A1B7` · `600 #78829D` · `700 #4B5675` · `800 #252F4A` · `900 #071437`. Teks utama `#071437`, redup `#99A1B7`.
- **Mode gelap**: abu dibalik (`100 #1b1b29` … `900 #FFFFFF`), body/kartu `#1c1c1c`, border `#2B2B40`, garis putus `#323248`, varian *light* `primary #212e48`, `success #1c3238`, `info #2f264f`, `danger #3a2434`, `warning #392f28`. Sidebar tetap `#131313` + border-kanan putus-putus.
- **Deviasi sadar (kontras)**, jangan "diperbaiki" balik: teks badge warning `#b38f00` (terang) / `#ffc700` (gelap); teks redup mode gelap `#6D6D80`.

### 5.3 Layout (dark-sidebar)
- **Sidebar** tetap 265px (drawer 250px + overlay < 992px). Logo: tinggi `header+1px`, garis bawah putus `#393945`; kotak ikon kamera primary + "Dunia Photo Studio".
  - Menu: `padding 0 .75rem`, `font-weight 500`, `font-size 1.075rem`; item `padding .15rem 0`; link `padding .65rem 1rem`, radius `.475rem`, ikon kolom 2rem. Teks `#DBDFE9`, ikon `#7F8194`; hover/aktif putih; aktif latar `#1C1C21`. Judul grup uppercase, bold, `.95rem`, `#626671`.
  - *Minimize sidebar* **tidak** dipakai.
- **Header**: tinggi 74px, sticky, transparan di atas; **putih + bayangan** saat scroll > 10px. Isi: burger (< 992px) · spacer · **[Revisi] info pengguna (`nama · role`)** · tombol tema · **[Revisi] tombol Keluar**.
- **Toolbar** (min-tinggi 55px): `h1.page-heading` + breadcrumb (`Dunia Photo Studio • {Halaman}`).
- **Konten**: `padding 30px` (20px < 992px). Lebar penuh.

### 5.4 Komponen (kelas di `dps.css`)
| Komponen | Kelas | Catatan |
|---|---|---|
| Kartu | `.card > .card-header + .card-body` | header min-tinggi 70px; body `2rem 2.25rem` |
| Statistik | `.stats > .card.stat` | ikon kanan-atas, angka `1.75rem` bold |
| Tombol | `.btn .btn-primary \| .btn-light \| .btn-light-primary \| .btn-light-danger \| .btn-danger`, `.btn-sm`, `.btn-icon` | aksi baris: `btn btn-sm btn-icon btn-light-primary` (hapus: `btn-light-danger`) |
| Form | `.form-label (+ .required)`, `.form-control`, `.form-select`, `.form-text`, `.form-error` | fokus: border `#B5B5C3` + cincin |
| Tabel | `.table` | header uppercase; garis putus; hover abu-100 |
| Badge | `.badge .badge-light-{primary,success,danger,warning,info}` | |
| Modal | `.modal-backdrop > .modal-content (.lg/.xl) > ...` | padding 1.75rem; body grid 2 kolom |
| Toast | `.toast-stack > .toast (.error)` | |
| Dropzone | `.dropzone (.over)` | |
| Ikon | `lucide-react`, stroke 2 | **[Revisi]** tambah `log-out` ke `Icon.tsx` (`IconName` + `ICON_MAP`) |

**[Revisi] Kelas baru (hanya boleh DITAMBAHKAN di akhir `dps.css` dalam satu blok berkomentar `/* ---------- revisi dosen ---------- */`; token & kelas lama tidak boleh diubah; hanya variabel CSS, tanpa nilai warna literal):**
`.auth-wrap`, `.auth-card` (Login) · `.combo`, `.combo-list`, `.combo-item` (+ `.active`), `.combo-empty`, `.combo-foot` (SearchSelect) · `.item-block`, `.item-head` (blok item pesanan) · `.thumb-grid`, `.thumb` (+ `.selected`), `.thumb-x` (foto) · `.dt-pair` (pasangan tanggal + jam).

**Pemetaan status → warna** (wajib konsisten): `Lunas`=success · `Sisa Rp x`=warning · `Belum dibayar`=danger · `Aktif`=success · `Nonaktif`=danger · role/kategori=primary · stok menipis=danger · selisih `<0`=danger, `>0`=warning, `0`=success.

### 5.5 Aturan UI
1. Dua tema harus tampil benar; uji keduanya di setiap halaman dan modal (**termasuk Login**).
2. Responsif: < 992px sidebar jadi drawer, grid modal 1 kolom, padding konten 20px, tabel scroll horizontal di `.table-responsive` (halaman tidak boleh scroll menyamping).
3. Tombol ikon-saja wajib `aria-label`; fokus keyboard terlihat; modal menutup dengan Esc.
4. Teks UI berbahasa Indonesia; uang `Rp 1.234.567`; tanggal ISO `YYYY-MM-DD`, jam `HH:mm`.
5. Jangan menambah halaman, widget, grafik, atau animasi di luar yang disebut dokumen ini (satu-satunya halaman baru: **Login**).

---

## 6. Model data (ERD revisi)

Sumber: `erd-fisik.png` (revisi). Nama kolom **persis** (snake_case; `DP` huruf besar). **Tipe app** = tipe di TypeScript/UI. Flag: **PK**, **FK→x**, **req** wajib, **auto** dihitung sistem (readonly), **ID** otomatis berprefix.

### 6.1 Entitas

**pelanggan** — prefix `P`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_pelanggan | Char(5) | string | PK, ID (⚠ ERD menulis `id_akun`: typo, §11-G) |
| nama_pelanggan | VarChar(255) | string | req |
| no_telepon | VarChar(225) | string | |

**pesanan** — `no_nota` **otomatis** [Revisi]
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| no_nota | Char(5) | string (angka, mis. `499`) | PK, **auto** (§7.1) |
| id_pelanggan | Char(5) | string | FK→pelanggan, req |
| id_karyawan | Char(5) | string | FK→karyawan, req, **auto dari login** (§4.4) |
| tanggal_pesanan | Date/Time | `YYYY-MM-DD` atau `YYYY-MM-DDTHH:mm` | req (tanggal wajib, jam opsional) |
| tanggal_selesai | Date/Time | idem | **req** (tanggal wajib, jam opsional) — **[Revisi] sebelumnya `selesai`, opsional** |
| total_harga | Float | number | auto = Σ (`layanan.harga_dasar × jumlah_foto`) |

**detail_pesanan** — PK **`id_detail_pesanan`** [Revisi]; tidak punya halaman sendiri
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_detail_pesanan | Char(5) | string (`D01`) | PK, ID (prefix `D`) |
| no_nota | Char(5) | string | FK→pesanan, req |
| id_layanan | Char(5) | string | FK→layanan, req |
| foto_dipilih | blob ⚠ | **string JSON**: `[{"nama":"1.jpg","data":"data:image/jpeg;base64,…"}]` (§9.3) | |
| jumlah_foto | Integer | number ≥ 1 | **input** (jumlah copy per foto) |
| warna | VarChar(255) | `Colour` \| `B/W` \| `` | |
| layar | VarChar(255) | string | |

*(Kolom `ukuran` dan `subtotal` **tidak ada lagi**. Subtotal diturunkan, §7.4.)*

**pembayaran** — prefix `PA_`; hanya dibuat dari Pesanan
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_pembayaran | Char(5) | string | PK, ID |
| no_nota | Char(5) | string | FK→pesanan, req |
| tanggal_bayar | Date/Time | `YYYY-MM-DD` | req (⚠ ERD menulis `tangal_bayar`: typo) |
| metode_bayar | Varchar(225) | `Tunai` \| `Transfer` \| `QRIS` | |
| bukti_bayar | Varchar(225) | string (nama berkas) | |
| DP | Integer | number (1…sisa tagihan) | req |
| sisa | Integer | number | auto (§7.3) |
| *bukti_data* | — | string (data URL JPEG) | **bukan kolom ERD** (§11-A) |

**layanan** — prefix `L` ; **tanpa `durasi_menit`** [Revisi]
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_layanan | Char(5) | string | PK, ID |
| nama_layanan | Varchar(255) | string | req (ukuran ditulis di nama, mis. `Cetak foto 3x4`) |
| kategori_layanan | Varchar(255) | `Pemotretan` \| `Percetakan` \| `Pengeditan` | |
| harga_dasar | Integer | number (Rupiah) | **req**, rentang §7.7 |
| deskripsi_fasilitas | Varchar(225) | string (textarea) | |

**karyawan** — prefix `K`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_karyawan | Char(5) | string | PK, ID |
| nama_karyawan | Varchar(225) | string | req |
| role | Varchar(225) | `Owner` \| `Admin` \| `Kasir` \| `Fotografer` \| `Editor` | |
| jenis_kelamin | Varchar(225) | `Laki-laki` \| `Perempuan` | |
| **nomor_telepon** | Varchar(225) | string | **[Revisi] sebelumnya `no_telepon`; ikuti ERD** (label UI tetap "No. telepon") |
| status_karyawan | Varchar(225) | `Aktif` \| `Nonaktif` | |

**akun** — prefix `A`; dipakai untuk **login** [Revisi]
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_akun | Char(5) | string | PK, ID |
| id_karyawan | Char(5) | string | FK→karyawan, req, **unik** (1:1) |
| username | VarChar(255) | string | req, **unik** |
| password | VarChar(255) | string (input `password`, tampil `••••••••`) | req |
| tanggal_dibuat | Date/Time | `YYYY-MM-DD` | |
| status_akun | VarChar(255) | `Aktif` \| `Nonaktif` | |

**supplier** — prefix `S`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_supplier | Char(5) | string | PK, ID |
| nama_supplier | VarChar(255) | string | req |
| kontak_supplier | VarChar(255) | string | |
| kategori_supplier | VarChar(255) | string (teks bebas) | |

**barang** — prefix `B`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_barang | Char(5) | string | PK, ID |
| nama_barang | Varchar(225) | string | req |
| kategori_barang | Varchar(225) | `Frame` \| `Kertas Foto` \| `Properti` \| `Aksesoris` | |
| stok | Integer | number | |
| satuan | Varchar(225) | `Pcs` \| `Lembar` \| `Pack` | |
| stok_minimum | Integer | number | |
| harga_satuan | Integer | number (Rupiah) | |

**barang_masuk** — `no_faktur_supplier` **manual**
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| no_faktur_supplier | Char(5) | string | PK, req |
| id_supplier | Char(5) | string | FK→supplier, req |
| tanggal_masuk | Date/Time | `YYYY-MM-DD` | |
| total_pengeluaran | Float | number | auto = Σ (`jumlah_masuk × harga_beli_satuan`) |

**detail_barang_masuk** — prefix `DBM`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_detail_barang_masuk | Char(5) | string | PK, ID |
| no_faktur_supplier | Char(5) | string | FK→barang_masuk, req |
| id_barang | Char(5) | string | FK→barang, req |
| jumlah_masuk | Integer | number (≥ 1) | req |
| harga_beli_satuan | Float | number (Rupiah) | req (auto dari `barang.harga_satuan` di form) |

**detail_layanan_barang** — prefix `DLB` [Tahap 3]
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_detail_layanan_barang | Char(5) | string | PK, ID |
| id_layanan | Char(5) | string | FK→layanan, req |
| id_barang | Char(5) | string | FK→barang, req |
| jumlah_pakai | Integer | number (bulat ≥ 1) | req |

**barang_keluar** — prefix `BK` [Tahap 3]; dibuat sistem, tanpa CRUD manual
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_barang_keluar | Char(5) | string | PK, ID |
| tanggal_keluar | Date/Time | `YYYY-MM-DD` | auto |
| id_detail_pesanan | Char(5) | string | FK→detail_pesanan |

**detail_barang_keluar** — prefix `DBK` [Tahap 3]; dibuat sistem, tanpa CRUD manual
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_detail_barang_keluar | Char(5) | string | PK, ID |
| id_barang_keluar | Char(5) | string | FK→barang_keluar |
| id_detail_pesanan | Char(5) | string | FK→detail_pesanan |
| id_barang | Char(5) | string | FK→barang |
| nama_barang | Varchar(225) | string | salinan `barang.nama_barang` |
| jumlah_digunakan | Integer | number | auto (label UI: **Jumlah pakai**) |

**opname_barang** — prefix `O` (tidak berubah)
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_opname | Char(5) | string | PK, ID |
| id_barang | Char(5) | string | FK→barang, req |
| id_karyawan | Char(5) | string | FK→karyawan, req |
| tanggal_opname | Date/Time | `YYYY-MM-DD` | |
| stok_sistem | Integer | number | |
| stok_fisik | Integer | number | |
| selisih | Integer | number | auto = `stok_fisik − stok_sistem` |
| keterangan_opname | VarChar(225) | `Koreksi` \| `Rusak` \| `Hilang` | |

⚠ = tipe ERD tidak bisa menampung data aplikasi (§11-B).

### 6.2 Relasi & kardinalitas (dari ERD revisi)

| Relasi | Kardinalitas | Verb |
|---|---|---|
| pelanggan → pesanan | 1 : 0..N | melakukan |
| karyawan → pesanan | 1 : 0..N | mencatat |
| pesanan → detail_pesanan | 1 : 1..N | memiliki |
| pesanan → pembayaran | 1 : 0..N | ditagih |
| layanan → detail_pesanan | 1 : 0..N | melakukan |
| akun ↔ karyawan | 1 : 1 | menggunakan |
| karyawan → opname_barang | 1 : 0..N | menginput |
| barang → opname_barang | 1 : 0..N | mengkoreksi (ERD menulis "memasok": typo) |
| supplier → barang_masuk | 1 : 0..N | mengirim |
| barang → barang_masuk | 1 : 0..N | memasok |
| layanan → detail_layanan_barang | 1 : 0..N | membutuhkan |
| barang → detail_layanan_barang | 1 : 0..N | memakai |
| detail_pesanan → barang_keluar | 1 : 0..N | mengurangi |
| barang → barang_keluar | 1 : 0..N | mengurangi |

### 6.3 Konfigurasi entitas (`entities.ts`)
Bentuk (tambahan **[Revisi]**: `FieldType` `'datetime'`; `Field.min`/`Field.max` opsional untuk angka):

```ts
type FieldType = 'text' | 'number' | 'date' | 'datetime' | 'select' | 'ref' | 'password' | 'textarea';
interface Field {
  name: string; label: string; type: FieldType;
  options?: string[]; ref?: EntityKey;
  required?: boolean; money?: boolean; auto?: boolean;
  min?: number; max?: number;      // hanya untuk type 'number'
}
interface Entity {
  key: EntityKey; title: string; icon: IconName;
  pk: string[]; idPrefix?: string; labelField?: string;
  fields: Field[];
}
```

Urutan `fields` = urutan kolom tabel & form. `labelField`: pelanggan→`nama_pelanggan`, layanan→`nama_layanan`, karyawan→`nama_karyawan`, akun→`username`, supplier→`nama_supplier`, barang→`nama_barang`; **pesanan** dan **detail_pesanan** tanpa `labelField` (label khusus lewat `refLabel`, §4.2).
Field yang berubah: `pesanan.no_nota` (`auto: true`, bukan lagi `required` input), `pesanan.tanggal_pesanan`/`tanggal_selesai` (`datetime`, `required`), `pesanan.id_karyawan` (tetap ref), `detail_pesanan` (pk `['id_detail_pesanan']`, `idPrefix: 'D'`, `jumlah_foto` bukan `auto`, tanpa `ukuran`/`subtotal`), `layanan` (tanpa `durasi_menit`; `harga_dasar` `required`, `min`/`max` §7.7), `karyawan.nomor_telepon` (opsi `role` + `Owner`), `barang` (tanpa `id_detail_pesanan`), `barang_masuk.harga_beli_satuan` (`auto: true`).

---

## 7. Aturan bisnis

### 7.1 ID otomatis
- `nextId(entity, rows)`: ambil angka di **akhir** PK semua baris, maksimum + 1, **pad 2 digit**, beri prefix (`P01`, `PA_01`, `D01`…). Untuk **beberapa ID dalam satu penyimpanan** (banyak item baru), hasilkan berurutan dengan menambahkan baris sementara.
- **[Revisi] `nextNota(rows)`**: angka maksimum dari semua `no_nota` + 1, **tanpa pad** (seed maks `498` → nota berikut `499`), string. Tidak diketik pengguna.
- `barang_masuk.no_faktur_supplier` **tetap manual**.

### 7.2 Hapus data
- Generik: bila nilai PK dipakai sebagai referensi di entitas mana pun → blokir toast **`Tidak bisa dihapus: masih dipakai di {Judul Entitas}.`**
- **Pesanan**: hapus pesanan ikut menghapus semua `detail_pesanan`-nya dan mengembalikan stok via `planStok` (cascade hapus `barang_keluar` nota itu). **Blokir** bila ada `pembayaran` yang merujuk nota itu (pesan sama, entitas penyebab: Pembayaran).
- **Akun yang sedang dipakai login tidak boleh dihapus** (§8). [Revisi]
- Hapus pembayaran → boleh; lalu `recalcBayar(no_nota)`.

### 7.3 Pembayaran & sisa (tidak berubah)
```
total   = pesanan.total_harga
paid    = Σ pembayaran.DP  (nota itu)
status  = paid <= 0 ? 'Belum dibayar' : paid >= total ? 'Lunas' : 'Sisa Rp (total - paid)'
room    = max(0, total - Σ DP pembayaran lain)
recalcBayar(nota): urutkan menurut tanggal_bayar lalu id_pembayaran;
                   kumulatif += DP; sisa = max(0, total - kumulatif)
```
`recalcBayar` dijalankan setelah simpan/hapus pembayaran dan simpan pesanan.

### 7.4 Pesanan [Revisi]
- `no_nota` otomatis (§7.1). Minimal satu item; `layanan` **boleh berulang** antar-item.
- Tiap item: ≥ 1 foto terpilih (kecuali baris legacy yang tidak disentuh); `jumlah_foto` = jumlah copy (integer ≥ 1, input).
- **Subtotal item = `layanan.harga_dasar × max(1, foto terpilih) × jumlah_foto`** (`itemSubtotal()` di `rules.ts`); **tidak disimpan** (tidak ada kolom). `total_harga` = `orderTotal()` = Σ subtotal, **disimpan** di baris pesanan saat simpan. Perubahan harga layanan kemudian **tidak** mengubah `total_harga` lama.
- **Tanggal**: `tanggal_pesanan` dan `tanggal_selesai` **wajib** (tanggal); jam **opsional**. Penyimpanan: `YYYY-MM-DD` bila tanpa jam, `YYYY-MM-DDTHH:mm` bila ada (`splitDateTime` / `joinDateTime` / `formatDateTime` di `rules.ts`). Jam tanpa tanggal tidak mungkin (tanggal wajib).
- **Tidak boleh tanggal yang sudah lewat** (`< todayIso()`) untuk **keduanya**; pada *ubah* hanya diperiksa bila nilai tanggalnya **berubah** dari yang tersimpan.
- `tanggal_selesai` **tidak boleh sebelum** `tanggal_pesanan`; bila tanggal sama dan keduanya punya jam, jam selesai tidak boleh lebih awal.
- Karyawan pencatat: lihat §4.4.

### 7.5 Inventori & stok otomatis [Tahap 3]
- `total_pengeluaran` dan `selisih` dihitung otomatis saat simpan.
- `barang.stok` berkurang/bertambah otomatis **hanya** saat simpan/ubah/hapus pesanan via `planStok` (§4.14). Barang masuk dan opname tetap **tidak** mengubah `barang.stok` (§11-C). "Stok menipis" = `stok ≤ stok_minimum`.

### 7.6 Akun & login [Revisi]
- `username` **unik** (tanpa membedakan huruf besar/kecil, setelah *trim*). Satu karyawan **maksimal satu akun** (1:1 di ERD). Dicek di `validateEntity('akun', …)`; saat *ubah*, baris itu sendiri dikecualikan.
- Password disimpan apa adanya (demo). Alur login: §4.9. Tidak ada peran/izin per menu, registrasi, reset password, token, atau cookie.

### 7.7 Layanan [Revisi]
- `harga_dasar` wajib, bilangan **bulat**, rentang **`HARGA_LAYANAN_MIN = 1.500` s.d. `HARGA_LAYANAN_MAX = 10.000.000`** (konstanta di `rules.ts`; lihat §11-J). Input `type="number"` dengan `min`/`max` sama.

### 7.8 Hak akses per role [Tahap 2]
- Matriks hak akses (§4.13) membatasi menu Sidebar, akses rute, aksi Tambah/Ubah/Hapus pada `EntityPage`, aksi "Tambah pelanggan baru" di `PesananForm`, serta kartu/tabel di Dashboard sesuai `karyawan.role` akun yang login.

---

## 8. Teks validasi (persis)

| Situasi | Pesan |
|---|---|
| Field wajib kosong (form generik) | `{Label} wajib diisi.` |
| PK kosong | `Kunci utama wajib diisi.` |
| PK duplikat | `Data dengan kunci {kunci} sudah ada.` |
| Pesanan: pelanggan | `Pelanggan wajib dipilih.` |
| Pesanan: tanggal pesanan kosong | `Tanggal pesanan wajib diisi.` |
| **Pesanan: tanggal selesai kosong** [Revisi] | `Tanggal selesai wajib diisi.` |
| **Pesanan: tanggal pesanan lewat** [Revisi] | `Tanggal pesanan tidak boleh sebelum hari ini.` |
| **Pesanan: tanggal selesai lewat** [Revisi] | `Tanggal selesai tidak boleh sebelum hari ini.` |
| **Pesanan: selesai < pesanan** [Revisi] | `Tanggal selesai tidak boleh sebelum tanggal pesanan.` |
| Pesanan: tanpa item | `Tambahkan minimal satu layanan.` |
| Pesanan: baris tanpa layanan | `Pilih layanan di setiap baris.` |
| **Pesanan: baris tanpa foto** [Revisi] | `Pilih minimal satu foto di setiap baris.` |
| **Pesanan: jumlah copy < 1 / bukan bulat** [Tahap 2] | `Jumlah copy minimal 1 di setiap baris.` |
| Pembayaran: tanggal | `Tanggal bayar wajib diisi.` |
| Pembayaran: DP < 1 / bukan bulat | `Jumlah dibayar minimal Rp 1.` |
| Pembayaran: DP > sisa | `Jumlah melebihi sisa tagihan ({Rp room}).` |
| Pembayaran: nota lunas | `Pesanan {no} sudah lunas.` (toast) |
| Berkas bukan gambar | `Berkas harus berupa gambar.` (toast) |
| **Foto sudah ada** [Revisi] | `Foto {nama} sudah diunggah.` (toast) |
| Hapus dipakai | `Tidak bisa dihapus: masih dipakai di {Entitas}.` (toast) |
| **Hapus akun yang sedang login** [Revisi] | `Tidak bisa menghapus akun yang sedang dipakai login.` (toast) |
| **Layanan: harga di luar rentang** [Revisi] | `Harga dasar harus antara Rp 1.500 dan Rp 10.000.000.` |
| **Akun: username ganda** [Revisi] | `Username {username} sudah dipakai.` |
| **Akun: karyawan sudah punya akun** [Revisi] | `Karyawan {id} sudah memiliki akun.` |
| **Login: username kosong / password kosong** [Revisi] | `Username wajib diisi.` · `Password wajib diisi.` |
| **Login: salah** [Revisi] | `Username atau password salah.` |
| **Login: nonaktif** [Revisi] | `Akun atau karyawan tidak aktif.` |
| **Penyimpanan penuh** [Revisi teks] | `Penyimpanan penuh; hapus foto atau bukti bayar yang tidak perlu.` |
| **Stok kurang saat simpan pesanan** [Tahap 3] | `Stok {nama_barang} tidak cukup: tersisa {stok} {satuan}, dibutuhkan {n} {satuan}.` |
| **Resep layanan–barang ganda** [Tahap 3] | `Barang {id_barang} sudah terdaftar untuk layanan {id_layanan}.` |
| **Jumlah pakai resep tidak valid** [Tahap 3] | `Jumlah pakai harus bilangan bulat minimal 1.` |

(Teks lama "Pesanan: nota kosong", "No. nota {no} sudah ada.", "Pesanan: jumlah foto", "Layanan {id} muncul dua kali…" **dihapus** — tidak berlaku lagi.)

---

## 9. Penyimpanan data (`store.tsx`, `auth.tsx`)

### 9.1 Kunci `localStorage`
- **`dps_db_v2`** (objek `{ [entityKey]: Row[] }`) — **[Revisi] kunci baru** karena skema berubah. Data di kunci lama `dps_db` **tidak dimigrasi dan tidak dibaca** (§11-O).
- **`dps_theme`** (`light` | `dark`).
- **`dps_session`** (`id_akun` yang sedang login) — dikelola **hanya** oleh `auth.tsx`. [Revisi]

### 9.2 Seed (`seed.ts`) — migrasi ke skema baru [Revisi, **disetujui user**]
Seed lama disalin verbatim **kecuali** perubahan berikut (tidak ada perubahan lain):
1. `karyawan`: kunci `no_telepon` → `nomor_telepon`.
2. `layanan`: hapus kunci `durasi_menit`.
3. `pesanan`: kunci `selesai` → `tanggal_selesai`; isi yang kosong: nota `389` → `2026-12-22`, `450` → `2026-12-22`, `472` → `2026-12-23`, `498` → `2026-12-24`. `total_harga` **tidak diubah**.
4. `detail_pesanan`: tambah `id_detail_pesanan` berurutan **`D01`…`D19` mengikuti urutan baris seed saat ini**; hapus `ukuran` dan `subtotal`; `foto_dipilih` (teks legacy) dan `jumlah_foto` tetap.
5. `barang`: hapus `no_nota` dan `id_layanan`; **tidak** ada `id_detail_pesanan`.
6. `detail_layanan_barang`: `DLB01` (`L01`→`B10`, `jumlah_pakai: 1`), `DLB02` (`L04`→`B05`, `jumlah_pakai: 1`); `barang_keluar`: `[]`. [Tahap 3]

### 9.3 Aturan simpan
- Muat saat start; kosong/korup → seed. Setiap perubahan → simpan, dibungkus `try/catch`; gagal (kuota) → toast `Penyimpanan penuh; hapus foto atau bukti bayar yang tidak perlu.` dan jangan crash.
- **`foto_dipilih`** disimpan sebagai **string JSON** (`serializeFoto`/`parseFoto` di `rules.ts`). `parseFoto` mengembalikan `{ files, legacy }`: bila string diawali `[` dan valid → `files`; selain itu → `legacy` = teks apa adanya.
- Semua mutasi lewat reducer; komponen tidak memodifikasi state langsung. Satu modul akses data (`store.tsx`); sesi di `auth.tsx`.
- `SAVE_PESANAN`: `total_harga` dihitung `orderTotal(items, state.layanan)`; detail nota diganti dengan `items` (yang membawa `id_detail_pesanan`); lalu `recalcBayar`.
- Urutan provider: `ToastProvider` > `DBProvider` > `AuthProvider` > `HashRouter`.

---

## 10. Cakupan: yang TIDAK dikerjakan

Backend / API / database · registrasi / reset password / token · grafik · ekspor/cetak · pagination & sorting · menu Detail Pesanan · minimize sidebar · i18n · pengujian otomatis (kecuali diminta) · stok dari barang masuk/opname · perubahan skema ERD · migrasi data lama dari `dps_db`.

---

## 11. Keputusan terbuka (default dipakai sampai user memutuskan)

Tanda ⭐ = **keputusan baru dari revisi; user sebaiknya mengonfirmasi**.

| # | Hal | Default (ikuti ini) |
|---|---|---|
| A | `bukti_data` bukan kolom ERD | Simpan di `localStorage` saja |
| B | Tipe ERD tak cocok dengan data: `foto_dipilih` = blob, `Date/Time` di banyak kolom, `no_nota`/ID `Char(5)` | `foto_dipilih` = JSON string (§9.3). Hanya **pesanan** yang punya jam; kolom Date/Time lain tetap tanggal saja. **Tidak** memvalidasi panjang 5 karakter |
| C | Barang masuk / opname tidak mengubah `barang.stok` | Tetap tidak mengubah (stok otomatis hanya dari pesanan via `planStok`, §4.14) |
| D | Relasi `akun ↔ karyawan` 1:1 | ⭐ **Sekarang ditegakkan** (§7.6) karena akun dipakai login |
| F | Seed `PA_03` (nota 421) `DP = 0` | Salin apa adanya |
| G | **Typo ERD**: `pelanggan.id_akun` (seharusnya `id_pelanggan`), `pembayaran.tangal_bayar` (→ `tanggal_bayar`), verb barang–opname "memasok" (→ mengkoreksi) | Pakai §6; **laporkan ke user agar ERD diperbaiki** |
| H | ⭐ Foto tidak muat di `localStorage` (±5 MB) bila banyak | Default: simpan terkompresi (800px / JPEG 0,7) di `dps_db_v2`; kuota penuh → toast. **Disarankan** user menyetujui IndexedDB khusus foto di tahap berikut — **jangan dipakai sebelum disetujui** |
| I | ⭐ ERD baru **tanpa kolom `subtotal`** | Subtotal diturunkan dari harga layanan terkini (§7.4). Dua baris seed tidak konsisten dengan `total_harga` (nota 174/L03 dan 421/L02); `total_harga` seed **tidak diubah**. Disarankan menambah `subtotal`/`harga_satuan` ke ERD |
| J | ⭐ "Harga dibatasi (Rp 1500)" | Min **Rp 1.500**, maks **Rp 10.000.000**, bulat |
| K | ⭐ Hak akses per role | Mengikuti matriks §4.13 (Admin akses penuh seperti Owner; Editor/role lain hanya Dashboard; Kasir mengelola pelanggan & barang masuk, hanya melihat layanan/karyawan/supplier/barang; Fotografer hanya melihat pesanan/layanan/barang) |
| L | ⭐ `opname_barang.id_karyawan` | **Tetap dropdown** (revisi dosen hanya menyebut Pesanan) |
| M | ⭐ Arti `jumlah_foto` | = jumlah copy per foto terpilih (`total cetak = foto terpilih × jumlah_foto`) |
| N | Tanggal pesanan/selesai boleh di masa depan | Ya; hanya masa lalu yang ditolak |
| O | ⭐ Data lama browser | Tidak dimigrasi (`dps_db_v2`) |
| P | ⭐ Format `no_nota` otomatis | Angka maks + 1 tanpa pad |
| Q | ⭐ `harga_beli_satuan` pada `barang_masuk` | Tetap kolom (ERD tidak berubah), terisi otomatis dari `barang.harga_satuan` (bukan input) |
| R | ⭐ `barang.id_detail_pesanan` | Dihapus penuh dari aplikasi (ERD menyusul) |
| S | ⭐ Cakupan stok otomatis | Hanya pesanan (`planStok`); barang masuk & opname belum mengubah stok |
| T | ⭐ Stok kurang saat simpan pesanan | Ditolak dengan pesan jelas (tanpa stok minus) |
| U | ⭐ Pesanan lama tanpa `barang_keluar` | Tidak dikurangkan mundur dan dilewati saat diedit |
| V | ⭐ Satuan resep | `jumlah_pakai` bulat ≥ 1 sesuai satuan stok (`B01` Pack belum diberi resep) |
| W | ⭐ Izin tabel baru & nama menu | Sesuai matriks §4.13; nama menu memakai nama entitas ERD |
| X | ⭐ `barang_keluar.nama_barang` | Disimpan sebagai salinan sesuai ERD |
| Y | ⭐ Relasi `detail_pesanan`–`barang_keluar` | Diimplementasikan `1 : 0..N` |

---

## 12. Urutan kerja & kriteria selesai

1. **Data**: `entities.ts`, `seed.ts` (§9.2), `rules.ts`, `store.tsx` (kunci v2, reducer pesanan baru).
2. **Auth & shell**: `useTheme.ts`, `auth.tsx`, `Login.tsx`, `App.tsx` (guard), `Header.tsx`, `Icon.tsx` (`log-out`), blok CSS baru.
3. **Komponen bersama**: `Modal.tsx` (tumpukan), `imageUtils.ts` (+ `BuktiDropzone` memakainya), `SearchSelect.tsx`, `EntityForm.tsx` (`onSaved`, `validateEntity`), `EntityPage.tsx` (render `datetime`, penjaga hapus akun aktif, `canDelete` baru).
4. **Pesanan**: `FotoUploader.tsx`, `PesananForm.tsx`, `PesananDetail.tsx`.
5. **Layanan & Barang**: lewat `entities.ts` + validasi (§7.7, §4.3).
6. Uji tema terang/gelap & < 992px, termasuk Login.

**Skenario uji manual (harus lulus):**
1. **Login**: `faust.kasir` / `password123` → header `Faust · Kasir`. Password salah → `Username atau password salah.` `sinclair.foto` → `Akun atau karyawan tidak aktif.` Refresh → tetap login. Keluar → `/login`; membuka `/pesanan` tanpa login → redirect `/login`.
2. **Tambah pesanan**: No. nota tampil `499` (readonly); karyawan pencatat = `K02 · Faust` tanpa input; cari "budi" di Pelanggan → `P01`; **Tambah pelanggan baru** → tersimpan dan langsung terpilih (Esc di modal pelanggan hanya menutup modal itu).
3. Unggah `1.jpg`, `2.jpg`, `3.jpg`; PDF ditolak; nama dobel ditolak. Baris 1: layanan "Cetak foto" (`L01`) pilih `1.jpg`, copy `1` → subtotal Rp 12.500. Baris 2: `L08` pilih ketiganya, copy `2` → teks bantu `3 foto × 2 copy = 6 cetak`, Rp 30.000. Total **Rp 42.500**. Layanan sama di dua baris **diizinkan**. Tidak ada kolom Ukuran. Baris tanpa foto → galat. Copy `0` → galat.
4. **Tanggal**: kemarin ditolak (pesanan dan selesai); selesai < pesanan ditolak; kosongkan tanggal selesai → galat; jam dikosongkan → tersimpan `YYYY-MM-DD`; jam diisi → tampil `YYYY-MM-DD HH:mm` di tabel dan Detail.
5. **Pembayaran**: catat `10.000` → **Sisa Rp 32.500**; `999.999` → galat melebihi sisa; `32.500` → **Lunas**; dompet lagi → `Pesanan 499 sudah lunas.`
6. **Ubah pesanan** `499`: nota readonly, karyawan tetap; hapus satu baris → total & `sisa` terhitung ulang; ID baris lain tidak berubah.
7. **Hapus**: layanan yang dipakai → diblokir. Pesanan `174` → diblokir (hanya karena punya pembayaran). Pesanan `499`: hapus pembayarannya dulu → berhasil dan detailnya ikut terhapus.
8. **Layanan** (login `meursault.owner`): harga `1000` → `Harga dasar harus antara Rp 1.500 dan Rp 10.000.000.`; `1500` → berhasil; form/tabel **tanpa Durasi**.
9. **Akun** (login `meursault.owner`): username ganda ditolak; karyawan kedua akun ditolak; hapus akun yang sedang login → ditolak.
10. **Barang**: form & tabel **tanpa** "Detail pesanan".
11. **Barang Masuk**: pilih `B01`, jumlah `3` → harga beli `Rp 38.000` (readonly), footer `Total pengeluaran: Rp 114.000`; opname 10/8 → selisih `-2`; stok menipis tampil di Dashboard dan berbadge `(menipis)`.
12. **Bukti bayar**: seret, pilih berkas, kamera (+fallback); PDF ditolak; **Lihat** menampilkan gambar.
13. Tema dan data bertahan setelah refresh; `npm run build` tanpa galat TypeScript; situs Vercel memuat tanpa konfigurasi tambahan.
14. **[Tahap 3]** `Detail Layanan Barang` (2 baris, CRUD Owner, Kasir view-only) dan `Barang Keluar` (hanya-baca, tanpa tombol Tambah/Aksi).
15. **[Tahap 3]** Tambah/ubah/hapus pesanan dengan layanan ber-resep (`L01`→`B10`, `L04`→`B05`) mengurangi/menyesuaikan/mengembalikan `barang.stok` dan memperbarui `barang_keluar`; stok kurang ditolak; pesanan seed lama `174` tidak dikurangkan mundur; validasi resep unik & `jumlah_pakai` bulat ≥ 1.

**Larangan**: lihat **§13**. Ketidakjelasan di luar dokumen ini → **berhenti dan tanyakan**.

---

## 13. LARANGAN (berlaku untuk seluruh pekerjaan di proyek ini)

Pelanggaran dianggap **kesalahan**, walau fiturnya "terlihat lebih baik". Bila sebuah larangan perlu dilanggar, **tanyakan ke user dulu**.

### 13.1 Stack & dependensi
- **Dilarang** menambah dependensi di luar daftar §2 (UI library, state library, form/tanggal/grafik, **combobox/select library**, axios, lodash, dsb.).
- **Dilarang** Bootstrap, Tailwind, MUI, shadcn/ui, Chakra, styled-components, emotion, Sass/Less, CSS-in-JS. Styling hanya `dps.css`.
- **Dilarang** mengimpor CSS/JS/ikon dari zip Metronic atau menyalin aset template.
- **Dilarang** Next.js, `BrowserRouter`, `vercel.json` rewrite, serverless function, backend, database, ORM, BaaS.
- **Dilarang** pustaka ikon selain `lucide-react`, emoji, atau gambar sebagai ikon UI.
- **Dilarang** `any`, `@ts-ignore`, `@ts-expect-error`, `as unknown as`, `dangerouslySetInnerHTML`.

### 13.2 Data & ERD
- **Dilarang** mengubah nama entitas/kolom, PK, relasi, atau opsi pilihan di luar §6, dan **dilarang** menambah kolom (satu-satunya pengecualian: `bukti_data` di `pembayaran`). Tidak ada `created_at`, `updated_at`, UUID.
- **Dilarang** "memperbaiki" ERD atau tipe datanya sendiri. Ketidakcocokan/typo dilaporkan (§11-G), bukan diselesaikan sepihak.
- **Dilarang** mengubah nilai seed di luar daftar §9.2; **dilarang** data contoh di komponen.
- **Dilarang** menyimpan data selain di `localStorage` kunci `dps_db_v2`, `dps_theme`, `dps_session` (tanpa `sessionStorage`, **IndexedDB (sebelum disetujui, §11-H)**, cookie, berkas).
- **Dilarang** komponen membaca/menulis `localStorage` langsung atau me-*mutate* state; semua lewat `store.tsx` / `auth.tsx` / `useTheme.ts`.
- **Dilarang** menghitung `total_harga`, subtotal, `sisa`, `total_pengeluaran`, `selisih`, `jumlah_foto` turunan, status bayar, atau `no_nota` di luar `rules.ts`, dan **dilarang** mengisinya manual dari input pengguna (kolom `auto`).

### 13.3 Aturan bisnis
- **Dilarang** mengubah `barang.stok` dari barang masuk atau opname (`barang.stok` hanya berubah otomatis lewat `planStok` saat pesanan disimpan/diubah/dihapus, atau edit Barang manual oleh Owner).
- **Dilarang** mengubah izin di luar matriks §4.13, menambah registrasi, reset password, atau JWT/cookie.
- **Dilarang** menu, rute, atau CRUD terpisah untuk `detail_pesanan`; item hanya lewat form Pesanan.
- **Dilarang** membuat pembayaran dari halaman Pembayaran, dan **dilarang** mengganti `no_nota` pada pesanan/pembayaran yang ada.
- **Dilarang** menerima `DP` < 1, bukan bulat, atau melebihi sisa; **dilarang** mengubah rumus status bayar.
- **Dilarang** mengisi otomatis `no_faktur_supplier` (selalu manual) dan **dilarang** memvalidasi panjang ID 5 karakter. (`no_nota` pesanan **otomatis** sesuai §7.1.)
- **Dilarang** menghapus pesanan yang masih punya pembayaran terkait, dan cascade-delete selain `detail_pesanan` milik pesanan itu (§7.2).
- **Dilarang** mengganti `id_detail_pesanan` baris yang sudah ada saat mengubah pesanan.
- **Dilarang** menyalin bug HTML (blokir hapus pesanan karena detail; *hack* `nm !== 'tanggal_pesanan'`).

### 13.4 Tampilan & UX
- **Dilarang** warna, ukuran, bayangan, radius **literal** di komponen; pakai variabel & kelas `dps.css`.
- **Dilarang** mengubah/menghapus token atau kelas lama di `dps.css` (termasuk dua deviasi kontras); **hanya boleh menambah** blok baru §5.4. **Dilarang** palet lama dari HTML acuan.
- **Dilarang** menambah halaman (selain Login), widget, grafik, onboarding, animasi, transisi; **dilarang** *minimize sidebar*.
- **Dilarang** mengubah urutan, nama, ikon menu; **dilarang** mengubah teks §8 dan pemetaan status→warna.
- **Dilarang** teks UI berbahasa Inggris (kecuali nilai data seperti `Colour`, `B/W`, `Frame`).
- **Dilarang** `alert()`, `confirm()`, `prompt()`; pakai modal dan toast.
- **Dilarang** tombol ikon tanpa `aria-label`, fokus keyboard tersembunyi, atau halaman scroll menyamping.
- **Dilarang** hanya mengerjakan satu tema.

### 13.5 Keamanan & privasi
- **Dilarang** mengirim data ke jaringan: tanpa `fetch`/XHR, analytics, tracking, atau CDN saat runtime (font lewat `@fontsource`).
- **Dilarang** mengunggah foto/bukti bayar ke server atau pihak ketiga, menyimpan gambar tanpa kompresi (§4.7, §4.11), atau menerima non-gambar.
- **Dilarang** menampilkan password asli di UI, **menampilkan kredensial di halaman Login**, dan **dilarang** `console.log` data pelanggan, password, foto, atau bukti bayar.
- **Dilarang** akses kamera tanpa aksi pengguna, atau membiarkan *track* kamera hidup.
- **Dilarang** meng-*commit* data pelanggan nyata, `.env`, atau rahasia. **Login ini hanya demo**: `localStorage` per-peramban, password teks biasa — **jangan mengklaim aplikasi ini aman**.

### 13.6 Kode & proses
- **Dilarang** menyalin kode HTML acuan mentah; port ke komponen React.
- **Dilarang** fitur, refaktor besar, atau "perbaikan kecil" di luar tugas (pengecualian yang disetujui: ekstraksi `useTheme.ts` dan `imageUtils.ts`, tanpa mengubah perilaku).
- **Dilarang** mengubah `AGENTS.md`, `docs/ui-kit.html`, atau isi `reference/` tanpa izin; **dilarang** menghapus `reference/`.
- **Dilarang** menandai selesai sebelum `npm run build` bersih dan skenario §12 lulus; **dilarang** mematikan aturan TypeScript/lint.
- **Dilarang** menebak bila spesifikasi tidak jelas/bertentangan: berhenti dan tanyakan.
- **Dilarang** `git push --force`, *commit* langsung ke cabang utama tanpa diminta, atau mengubah pengaturan proyek Vercel tanpa izin.

---

## 14. Ringkasan revisi (masukan dosen → implementasi)

| # | Masukan dosen | Implementasi | Bagian |
|---|---|---|---|
| 1 | No nota auto increment | `nextNota()`; field readonly | §4.4, §7.1 |
| 2 | Pelanggan bisa dicari + langsung tambah | `SearchSelect` + quick-add `EntityForm` (`onSaved`) | §4.4, §4.10 |
| 3 | Layanan bisa dicari | `SearchSelect` per item | §4.4, §4.10 |
| 4 | Hapus kolom ukuran (ukuran masuk ke layanan) | `ukuran` dihapus dari form, detail, seed | §4.4–4.5, §6, §9.2 |
| 5 | Tanggal pesanan/selesai punya jam (boleh null), tanggal wajib | tipe `datetime`; `tanggal_selesai` wajib | §4.4, §7.4 |
| 6 | Tidak bisa memilih tanggal kemarin | `min` + validasi (§8) | §4.4, §7.4 |
| 7 | Login kasir/fotografer dengan password | halaman Login, sesi `dps_session`, header + Keluar | §4.9, §9 |
| 8 | Karyawan pencatat otomatis dari login | field karyawan readonly | §4.4 |
| 9 | Foto dipilih banyak, harus diunggah dulu; jumlah foto dihitung | `FotoUploader`, pilih foto per item, `jumlah_foto` otomatis | §4.4, §4.11 |
| 10 | Harga layanan dibatasi rentang (Rp 1.500) | `HARGA_LAYANAN_MIN/MAX` | §7.7 |
| 11 | Durasi (menit) dihapus dari layanan | kolom dihapus | §4.3, §6, §9.2 |
| 12 | ERD baru | `id_detail_pesanan`, `nomor_telepon`, `tanggal_selesai`, tanpa `subtotal`/`ukuran`/`durasi_menit` | §6, §9.2 |
| 13 | [Tahap 2] Barang Masuk | `BarangMasukForm`, `harga_beli_satuan` otomatis dari barang, total pengeluaran live di footer | §4.12, §6.1 |
| 14 | [Tahap 2] Barang | `id_detail_pesanan` dihapus dari form, tabel, seed, dan `canDelete` | §4.3, §6.1, §7.2 |
| 15 | [Tahap 2] Jumlah copy pesanan | `jumlah_foto` = jumlah copy per foto (input ≥ 1), subtotal = `harga × max(1, foto) × copy` | §4.4–4.5, §7.4 |
| 16 | [Tahap 2] Hak akses per role | `permissions.ts`, Sidebar, rute, `EntityPage`, `PesananForm`, Dashboard | §4.13, §7.8 |
| 17 | [Tahap 2] Opsi role `Owner` | Opsi `Owner` ditambahkan di `karyawan.role` & `AGENTS.md` diperbarui | §6.1, §6.3 |
| 18 | [Tahap 3] Stok otomatis saat pesanan | `detail_layanan_barang`, `barang_keluar`, `jumlahCetak`, `planStok` di `rules.ts` & `store.tsx` | §4.14, §6, §7.5 |