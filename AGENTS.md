# AGENTS.md — Dunia Photo Studio · Sistem Informasi (React + Vercel)

Dokumen ini adalah **satu-satunya instruksi kerja** untuk agent. Baca seluruhnya sebelum menulis kode. Bila ada yang tidak jelas, ikuti bagian **§1 Prioritas sumber** dan **§11 Keputusan terbuka**; jangan menebak.

---

## 1. Tujuan & prioritas sumber kebenaran

Bangun ulang aplikasi `reference/dunia-photo-studio.html` (HTML satu file, data di `localStorage`) menjadi aplikasi **React** yang di-deploy ke **Vercel**, dengan tampilan mengikuti **Metronic v8.2 demo1 (dark-sidebar)**.

Bila sumber saling bertentangan, urutannya:

| Aspek | Sumber yang menang |
|---|---|
| **Perilaku / alur UX** (form, validasi, aturan hitung, menu) | `reference/dunia-photo-studio.html` |
| **Tampilan** (warna, ukuran, komponen) | Bagian **§5** dokumen ini + `src/styles/dps.css` (turunan Metronic v8.2). **Bukan** nilai CSS di HTML. |
| **Struktur data** (tabel, kolom, kunci, relasi) | ERD `reference/erd-*.png`; bila ERD berbeda dari HTML, pakai **§6** (sudah direkonsiliasi) |

Berkas yang harus ada di repo (user menyediakan):

```
reference/dunia-photo-studio.html     ← HTML acuan UI/UX (Dunia_Photo_Studio___Sistem_Informasi_1_.html)
reference/erd-fisik.png               ← Dunia_Photo_Studio_PERSI-7__ERD_physical_drawio.png (tipe data)
reference/erd-konseptual.png          ← Dunia_Photo_Studio_PERSI-7__ERD_part2_drawio.png (PK/FK/non-key)
src/styles/dps.css                    ← design system (disediakan, salin apa adanya)
docs/ui-kit.html                      ← UI Kit visual (disediakan, buka di browser sebagai acuan tampilan)
```

---

## 2. Tech stack (sesederhana mungkin)

| Hal | Pilihan |
|---|---|
| Build tool | **Vite** + **React 18** + **TypeScript** (template `react-ts`) |
| Routing | `react-router-dom` dengan **`HashRouter`** (tidak perlu `vercel.json`/rewrite) |
| State | React **Context + `useReducer`**, tanpa library state |
| Data | **`localStorage`** (kunci `dps_db`), persis seperti HTML. **Tanpa backend, tanpa database, tanpa login.** |
| Styling | **`src/styles/dps.css`** (CSS biasa). **Dilarang**: Bootstrap, Tailwind, MUI, shadcn, styled-components |
| Ikon | `lucide-react` |
| Font | `@fontsource/inter` (impor bobot 400, 500, 600, 700) |
| Deploy | Vercel, preset **Vite**: build `npm run build`, output `dist`. Tanpa environment variable |

Perintah awal:

```bash
npm create vite@latest dunia-photo-studio -- --template react-ts
cd dunia-photo-studio
npm i react-router-dom lucide-react @fontsource/inter
```

`src/main.tsx` mengimpor, berurutan: `@fontsource/inter/{400,500,600,700}.css`, lalu `./styles/dps.css`. **Jangan menambah dependensi lain** tanpa persetujuan user.

### Struktur folder

```
src/
  main.tsx  App.tsx                 # HashRouter + layout
  styles/dps.css
  data/
    entities.ts                     # konfigurasi entitas (port dari objek E di HTML) — §6
    seed.ts                         # data awal, salin dari fungsi seed() di HTML
    rules.ts                        # nextId, recalcBayar, payStatus, canDelete, rp()
    store.tsx                       # DBContext + useReducer + persist localStorage
  components/
    Layout.tsx  Sidebar.tsx  Header.tsx  Toolbar.tsx
    Modal.tsx  Toast.tsx  Badge.tsx  Icon.tsx
    EntityPage.tsx  EntityForm.tsx  ConfirmDelete.tsx
    PesananForm.tsx  PesananDetail.tsx  PembayaranForm.tsx  BuktiDropzone.tsx
  pages/
    Dashboard.tsx  EntityRoute.tsx
```

Satu komponen **`EntityPage` generik** (digerakkan `entities.ts`) melayani semua entitas **kecuali** form khusus Pesanan dan Pembayaran. Ini mencegah salah nama kolom.

---

## 3. Navigasi & rute

Sidebar (urutan dan ikon Lucide **persis**):

| Grup | Menu | Rute | Ikon |
|---|---|---|---|
| (tanpa judul) | Dashboard | `/dashboard` | `layout-dashboard` |
| Transaksi | Pesanan | `/pesanan` | `receipt` |
| | Pembayaran | `/pembayaran` | `wallet` |
| Data master | Pelanggan | `/pelanggan` | `users` |
| | Layanan | `/layanan` | `camera` |
| | Karyawan | `/karyawan` | `contact` |
| | Akun | `/akun` | `key-round` |
| Inventori | Barang | `/barang` | `package` |
| | Barang Masuk | `/barang_masuk` | `package-plus` |
| | Supplier | `/supplier` | `truck` |
| | Opname Barang | `/opname_barang` | `clipboard-check` |

- **Tidak ada menu/rute Detail Pesanan.** Detail dibuka dari ikon **mata** di tabel Pesanan (modal).
- Rute tak dikenal → redirect ke `/dashboard`.
- Klik menu di layar < 992px menutup drawer sidebar.

---

## 4. Perilaku per halaman (acuan: HTML)

### 4.1 Dashboard
- Kartu statistik (grid `.stats`): **Total nilai pesanan** (ikon `banknote`, Σ `pesanan.total_harga`, format Rupiah), **Barang stok menipis** (ikon `triangle-alert`, jumlah barang dengan `stok ≤ stok_minimum`), lalu satu kartu per entitas **kecuali `detail_pesanan`** (ikon entitas + jumlah baris). Kartu entitas bisa diklik → ke halamannya.
- Dua kartu tabel (`.grid-2`): **Pesanan terbaru** (5 teratas, urut `tanggal_pesanan` menurun; kolom No. nota, Pelanggan, Total) dan **Stok menipis** (Barang, Stok sebagai badge danger `"{stok} {satuan}"`, Minimum). Kosong → "Belum ada pesanan." / "Semua stok aman."

### 4.2 Halaman daftar (semua entitas)
- Kartu berisi header (judul **"Daftar {Entitas}"**, kolom cari, tombol **"Tambah {Entitas}"**), tabel, dan footer **"{n} dari {total} data"**.
- Pencarian: *case-insensitive*, mencocokkan semua kolom kecuali password, pada **nilai mentah** (termasuk ID FK, bukan label).
- Tabel kosong: **`Belum ada data. Klik “Tambah {Entitas}” untuk memulai.`** Hasil pencarian kosong: `Tidak ada hasil untuk pencarian ini.`
- Aksi baris: ikon **pensil** (Ubah) dan **tempat sampah** (Hapus). Khusus Pesanan ditambah **mata** (Detail) dan **dompet** (Catat pembayaran). Semua tombol ikon wajib punya `title` + `aria-label`.
- Halaman **Pembayaran tidak punya tombol Tambah**; gantinya teks bantu: *"Pembayaran dicatat dari menu Pesanan (ikon dompet)."*
- Urutan baris = urutan penyimpanan (tanpa sorting).

**Aturan render sel** (`cell()` di HTML):

| Kondisi | Tampilan |
|---|---|
| Kolom referensi (FK) | `ID · nama` (nama dari kolom `nm` entitas tujuan); untuk `pesanan` hanya `no_nota`; kosong → `–` abu |
| Password | `••••••••` |
| `bukti_bayar` | bila ada `bukti_data` → tombol sm **"Lihat"** (ikon `image`, buka modal gambar); bila hanya nama berkas → nama berkas; kosong → `–` |
| Kolom uang | `Rp 1.234.567` (`'Rp ' + n.toLocaleString('id-ID')`) |
| Kolom berawalan `status` | badge: `Aktif` = success, selain itu = danger |
| `role`, `kategori_layanan`, `kategori_barang` | badge primary |
| `selisih` | badge: `<0` danger, `>0` warning (tampil `+n`), `0` success |
| `stok ≤ stok_minimum` | badge danger `"{stok} (menipis)"` |
| Kolom **Status bayar** (hanya tabel Pesanan) | `Belum dibayar` (danger) · `Lunas` (success) · `Sisa Rp x` (warning) — aturan di §7.3 |

### 4.3 Form tambah/ubah generik (`EntityForm`)
- Modal lebar 560px, grid 2 kolom (1 kolom di < 992px); `textarea` selalu `full`.
- Tipe field: `T` teks, `N` angka, `D` tanggal, `S` pilihan tetap, `R` referensi (select dari tabel lain, label `ID · nama`), `P` password, `X` textarea.
- Wajib diberi tanda `*` merah (`.required`).
- **Kunci utama**: saat *tambah*, bila entitas punya prefix ID, kolom terisi otomatis `nextId()` dan **masih bisa diubah**; saat *ubah* **readonly**. Field otomatis (`a`) readonly, placeholder `Dihitung otomatis`.
- `barang_masuk.total_pengeluaran` dan `opname_barang.selisih` dihitung otomatis saat simpan (§7.5).
- Tombol: **Batal** (light) dan **Simpan** (primary, ikon `save`). Pesan galat inline di kiri footer (`.form-error`).

### 4.4 Form Pesanan (khusus) — modal lebar 1000px
- Field: **No. nota** (manual, placeholder `Sesuai nota toko`, readonly saat ubah), **Pelanggan**, **Karyawan pencatat**, **Tanggal pesanan** (default hari ini), **Tanggal selesai**, lalu tabel **Item pesanan**.
- Kolom item: Layanan · Foto dipilih · Ukuran · Jumlah foto (default 1, min 1) · Warna (`–`/`Colour`/`B/W`) · Layar · Subtotal · hapus-baris. Form baru dimulai dengan **satu baris kosong**. Tombol **"Tambah layanan"** menambah baris.
- **Subtotal otomatis** = `harga_dasar layanan × jumlah_foto` setiap kali layanan atau jumlah foto berubah; tetap bisa diedit manual. Footer menampilkan **`Total: Rp …`** langsung (Σ subtotal).
- Simpan: validasi §8; `total_harga` = Σ subtotal; saat *ubah*, seluruh `detail_pesanan` nota itu **diganti** dengan baris dari form; lalu `recalcBayar(no_nota)`.

### 4.5 Detail Pesanan — modal 900px (ikon mata)
Info (Pelanggan, Karyawan pencatat, Tanggal pesanan, Total harga) + tabel baris `detail_pesanan` nota tsb (kolom: Layanan, Foto dipilih, Ukuran, Jumlah foto, Warna, Layar, Subtotal). **Hanya-baca**, tombol **Tutup**. (Penambahan/pengubahan item dilakukan lewat form Pesanan.)

### 4.6 Form Pembayaran — dari ikon dompet (tambah) atau pensil di halaman Pembayaran (ubah)
- Judul: `Catat Pembayaran – Nota {no}` / `Ubah Pembayaran – Nota {no}`. Nota **tidak bisa diganti**.
- Info: pelanggan, `Total Rp …` · `sudah dibayar Rp …` (pembayaran lain) · **`sisa tagihan Rp …`** (`room`).
- Field: **Tanggal bayar** (default hari ini, wajib), **Metode bayar** (`Tunai` default / `Transfer` / `QRIS`), **Jumlah dibayar (DP)** (wajib, bulat, min 1, max `room`, default `room`; hint *"Sisa setelah pembayaran ini dihitung otomatis."*), **Bukti bayar** (opsional, §4.7).
- Bila pesanan sudah lunas (`room ≤ 0`) saat *tambah* → toast galat `Pesanan {no} sudah lunas.` dan modal tidak dibuka.

### 4.7 Bukti bayar (`BuktiDropzone`)
- Area `.dropzone`: **seret & lepas** gambar, **klik** untuk memilih berkas (`accept="image/*"`), atau tombol **"Gunakan kamera"**.
- Kamera: `navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})` → `<video autoplay playsinline muted>` + tombol **Ambil foto** / **Batal**. Bila gagal/ditolak → fallback ke `<input type="file" accept="image/*" capture="environment">`. **Matikan semua track** saat modal ditutup, foto diambil, atau dibatalkan.
- Berkas non-gambar → toast galat `Berkas harus berupa gambar.`
- Gambar **diperkecil** (sisi terpanjang ≤ 1000px) lalu JPEG kualitas 0,75 → disimpan sebagai `bukti_data` (data URL). `bukti_bayar` = nama berkas (kamera: `kamera-{timestamp}.jpg`).
- Setelah ada gambar: tampil pratinjau + nama + tombol **Hapus** (danger sm).

### 4.8 Umum
- Modal: tutup dengan **Esc**, klik latar, atau tombol Batal/Tutup.
- Toast (kanan-bawah, hilang 2,8 detik): `Perubahan disimpan`, `{Entitas} ditambahkan`, `Pesanan ditambahkan`, `Pembayaran dicatat`, `Data dihapus`. Galat memakai gaya `.toast.error`.
- Hapus: modal konfirmasi **"Hapus {Entitas}?"** — *"Data **{kunci}** akan dihapus dan tidak bisa dikembalikan."* (kunci gabungan ditulis dengan ` / `), tombol **Batal** + **Hapus** (danger, ikon `trash-2`).
- Tema terang/gelap: tombol di header (ikon `moon`/`sun`), disimpan di `localStorage` kunci `dps_theme`; bila belum dipilih ikuti `prefers-color-scheme`.

---

## 5. Panduan UI (Metronic v8.2 demo1 · layout *dark-sidebar*)

> Nilai di bawah diambil dari berkas template `metronic_laravel_v8_2_0_demo1.zip`
> (`resources/_keenthemes/src/sass/**`, `BootstrapDefault::initDarkSidebarLayout`, dan `public/assets/css/style.bundle.css`).
> **Sumber kode: `src/styles/dps.css`. Lihat hasil visual: `docs/ui-kit.html`.** Jangan menulis warna/ukuran literal di komponen; pakai variabel CSS & kelas yang sudah ada.

### 5.1 Perbedaan penting: nilai Metronic ≠ nilai di HTML acuan
HTML acuan memakai palet Metronic lama. **Ganti** sesuai tabel (ikuti kolom kanan):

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
| Judul halaman | di header (16px) | di **toolbar** di bawah header (`fs-3` 17.55px, bold) + breadcrumb |

### 5.2 Token
- **Font**: Inter (`Inter, Helvetica, Arial, sans-serif`). **Root font-size 13px** (12px < 992px); semua ukuran dalam `rem`.
- **Skala**: `fs-1` 22.75px · `fs-2` 19.5 · `fs-3` 17.55 · `fs-4` 16.25 · `fs-5` 14.95 · `fs-6` 13.97 · `fs-7` 12.35 · `fs-8` 11.05 · base 13px. Bobot: normal 400, `fw-semibold` 500, `fw-bold` 600, `fw-bolder` 700.
- **Abu**: `100 #F9F9F9` · `200 #F1F1F2` · `300 #DBDFE9` · `400 #B5B5C3` · `500 #99A1B7` · `600 #78829D` · `700 #4B5675` · `800 #252F4A` · `900 #071437`. Teks utama `#071437`, teks redup `#99A1B7`.
- **Mode gelap**: abu dibalik (`100 #1b1b29` … `900 #FFFFFF`), body/kartu `#1c1c1c`, border `#2B2B40`, garis putus `#323248`, varian *light* `primary #212e48`, `success #1c3238`, `info #2f264f`, `danger #3a2434`, `warning #392f28`. Sidebar tetap `#131313` dan mendapat border-kanan putus-putus.
- **Deviasi sadar (kontras)**, jangan "diperbaiki" balik: teks badge warning memakai `#b38f00` (terang) / `#ffc700` (gelap); teks redup mode gelap `#6D6D80` (template: `#565674`).

### 5.3 Layout (data-kt-app-layout = dark-sidebar)
- **Sidebar** tetap, lebar **265px** (drawer 250px + overlay < 992px). Logo: tinggi `header+1px`, garis bawah putus `#393945`; kotak ikon kamera primary + teks "Dunia Photo Studio".
  - Menu: `padding 0 .75rem`, `font-weight 500`, `font-size 1.075rem`; item `padding .15rem 0`; link `padding .65rem 1rem`, radius `.475rem`, ikon kolom 2rem. Warna: teks `#DBDFE9`, ikon `#7F8194`; hover/aktif teks & ikon **putih**; aktif latar `#1C1C21`. Judul grup: uppercase, bold, `.95rem`, `#626671`.
  - Fitur *minimize sidebar* Metronic **tidak** dipakai.
- **Header**: tinggi 74px, sticky, **transparan** di atas; menjadi **putih + bayangan `0 10px 30px rgba(82,63,105,.05)`** saat halaman di-scroll (> 10px). Isi: burger (hanya < 992px) · spacer · tombol tema.
- **Toolbar** (di bawah header, min-tinggi 55px): `h1.page-heading` + breadcrumb (`Dunia Photo Studio • {Halaman}`), abu redup `.95rem`.
- **Konten**: `padding 30px` (20px < 992px). Lebar penuh (tanpa container maksimum).

### 5.4 Komponen (kelas di `dps.css`)
| Komponen | Kelas | Catatan |
|---|---|---|
| Kartu | `.card > .card-header + .card-body` | header min-tinggi 70px, padding `0 2.25rem`; body `2rem 2.25rem`. Untuk tabel di kartu, tabel ada di `.table-responsive` (padding sudah diatur) |
| Statistik | `.stats > .card.stat` | ikon kanan-atas, angka `1.75rem` bold |
| Tombol | `.btn .btn-primary \| .btn-light \| .btn-light-primary \| .btn-light-danger \| .btn-danger`, ukuran `.btn-sm`, ikon-saja `.btn-icon` | tombol aksi baris tabel: `btn btn-sm btn-icon btn-light-primary` (hapus: `btn-light-danger`); CTA utama `btn-primary` dengan ikon `plus` |
| Form | `.form-label (+ .required)`, `.form-control`, `.form-select`, `.form-text`, `.form-error` | fokus: border `#B5B5C3` + cincin `0 0 0 .25rem rgba(62,151,255,.25)` |
| Tabel | `.table` | header: uppercase, bold, `.95rem`, redup; baris dipisah garis **putus-putus** `#DBDFE9`; hover latar abu-100; sel pertama/terakhir tanpa padding tepi |
| Badge | `.badge .badge-light-{primary,success,danger,warning,info}` | pad `.325rem .5rem`, `.85rem`, bold, radius `.425rem` |
| Modal | `.modal-backdrop > .modal-content (.lg/.xl) > .modal-header/.modal-body/.modal-footer` | padding 1.75rem; body grid 2 kolom |
| Toast | `.toast-stack > .toast (.error)` | aksen kiri 4px |
| Dropzone | `.dropzone (.over)` | border putus primary, latar primary-light |
| Ikon | `lucide-react`, stroke 2 | ukuran diatur CSS (`.btn svg` 1.2em, `.menu-icon svg` 1.35rem); ikon statistik 1.75rem primary |

**Pemetaan status → warna** (wajib konsisten):
`Lunas`=success · `Sisa Rp x`=warning · `Belum dibayar`=danger · `Aktif`=success · `Nonaktif`=danger · role/kategori=primary · stok menipis=danger · selisih `<0`=danger, `>0`=warning, `0`=success.

### 5.5 Aturan UI
1. Dua tema harus tampil benar; uji keduanya di setiap halaman dan modal.
2. Responsif: < 992px sidebar jadi drawer, grid modal jadi 1 kolom, padding konten 20px, tabel scroll horizontal di dalam `.table-responsive` (halaman tidak boleh scroll menyamping).
3. Tombol ikon-saja wajib `aria-label`; fokus keyboard terlihat; modal menutup dengan Esc.
4. Teks UI berbahasa Indonesia; angka uang `Rp 1.234.567`; tanggal disimpan & ditampilkan ISO `YYYY-MM-DD` (sama dengan HTML).
5. Jangan menambah halaman, widget, grafik, atau animasi yang tidak ada di HTML.

---

## 6. Model data (ERD final)

Tipe ERD diambil dari `erd-fisik.png`. Kolom **Tipe app** adalah tipe yang dipakai di TypeScript/UI. Nama kolom **persis** (huruf kecil, snake_case; `DP` huruf besar).

Notasi flag: **PK** kunci utama · **FK→x** referensi ke tabel x · **req** wajib · **auto** dihitung sistem (readonly) · **ID** diisi otomatis dengan prefix.

### 6.1 Entitas

**pelanggan** — ID prefix `P` (`P01`)
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_pelanggan | Char(5) | string | PK, ID |
| nama_pelanggan | Varchar(255) | string | req |
| no_telepon | Varchar(255)* | string | |

**pesanan** — no_nota **manual** (sesuai nota toko)
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| no_nota | Char(5) | string | PK, req |
| id_pelanggan | Char(5) | string | FK→pelanggan, req |
| id_karyawan | Char(5) | string | FK→karyawan, req (karyawan pencatat) |
| tanggal_pesanan | Date/Time | `YYYY-MM-DD` | req |
| selesai | Date/Time | `YYYY-MM-DD` | opsional |
| total_harga | Float | number | auto = Σ `detail_pesanan.subtotal` |

**detail_pesanan** — PK **gabungan** (`no_nota`, `id_layanan`); tidak punya halaman sendiri
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| no_nota | Char(5) | string | PK, FK→pesanan |
| id_layanan | Char(5) | string | PK, FK→layanan |
| foto_dipilih | Char(5) ⚠ | **string** (mis. `IMG_001-003`) | |
| ukuran | Float ⚠ | **string** (mis. `3x4`, `10R`) | |
| jumlah_foto | Integer | number ≥ 1 | |
| warna | VarChar(255) | `Colour` \| `B/W` \| `` | |
| layar | VarChar(255) | string (mis. `Biru`) | |
| subtotal | Float | number | otomatis di form, boleh diedit |

**pembayaran** — ID prefix **`PA_`** (`PA_01`); hanya dibuat dari Pesanan
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_pembayaran | Char(5) | string | PK, ID |
| no_nota | Char(5) | string | FK→pesanan, req |
| tanggal_bayar | Date/Time | `YYYY-MM-DD` | req |
| metode_bayar | Varchar(225) | `Tunai` \| `Transfer` \| `QRIS` | |
| bukti_bayar | Varchar(225) | string (nama berkas) | |
| DP | Integer | number (1…sisa tagihan) | req |
| sisa | Integer | number | auto (§7.3) |
| *bukti_data* | — | string (data URL JPEG) | **bukan kolom ERD**; hanya implementasi lokal (§11-A) |

**layanan** — prefix `L`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_layanan | Char(5) | string | PK, ID |
| nama_layanan | Varchar(255) | string | req |
| kategori_layanan | Varchar(255) | `Pemotretan` \| `Percetakan` \| `Pengeditan` | |
| harga_dasar | Integer | number (Rupiah) | |
| durasi_menit | Time ⚠ | **number (menit)** | |
| deskripsi_fasilitas | Varchar(225) | string (textarea) | |

**karyawan** — prefix `K`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_karyawan | Char(5) | string | PK, ID |
| nama_karyawan | Varchar(225) | string | req |
| role | Varchar(225) | `Admin` \| `Kasir` \| `Fotografer` \| `Editor` | |
| jenis_kelamin | Varchar(225) | `Laki-laki` \| `Perempuan` | |
| no_telepon | Varchar(225) | string | (ERD fisik menulis `nomor_telepon`; pakai `no_telepon`) |
| status_karyawan | Varchar(225) | `Aktif` \| `Nonaktif` | |

**akun** — prefix `A`
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| id_akun | Char(5) | string | PK, ID |
| id_karyawan | Char(5) | string | FK→karyawan, req |
| username | VarChar(255) | string | req |
| password | VarChar(255) | string (input `password`, tampil `••••••••`) | req |
| tanggal_dibuat | VarChar(255) ⚠ | `YYYY-MM-DD` | |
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
| no_nota | Char(5) | string | FK→pesanan, **opsional** |
| id_layanan | Char(5) | string | FK→layanan, **opsional** |

**barang_masuk** — `no_faktur_supplier` **manual**
| Kolom | Tipe ERD | Tipe app | Flag |
|---|---|---|---|
| no_faktur_supplier | Char(5) | string | PK, req |
| id_barang | Char(5) | string | FK→barang, req |
| id_supplier | Char(5) | string | FK→supplier, req |
| tanggal_masuk | Date/Time | `YYYY-MM-DD` | |
| jumlah_masuk | Integer | number | |
| harga_beli_satuan | Float | number (Rupiah) | |
| total_pengeluaran | Float | number | auto = `jumlah_masuk × harga_beli_satuan` |

**opname_barang** — prefix `O`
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

\* tipe tidak tertulis di ERD; diasumsikan Varchar(255). ⚠ = tipe ERD tidak bisa menampung data HTML (§11-B).

### 6.2 Relasi & kardinalitas (nama relasi dari ERD)

| Relasi | Kardinalitas | Verb |
|---|---|---|
| pelanggan → pesanan | 1 : 0..N | melakukan |
| karyawan → pesanan | 1 : 0..N | mencatat |
| pesanan → detail_pesanan | 1 : 1..N | memiliki |
| pesanan → pembayaran | 1 : 0..N | ditagih |
| layanan → detail_pesanan | 1 : 0..N | dipesan |
| akun ↔ karyawan | 1 : 1 | menggunakan |
| karyawan → opname_barang | 1 : 0..N | menginput |
| barang → opname_barang | 1 : 0..N | mengkoreksi |
| supplier → barang_masuk | 1 : 0..N | mengirim |
| barang → barang_masuk | 1 : 0..N | memasok |
| detail_pesanan → barang | 0..1 : 0..N | mengurangi (`barang.no_nota`, `barang.id_layanan` opsional) |

### 6.3 Konfigurasi entitas (`entities.ts`)
Port objek `E` dari HTML dengan bentuk berikut. **Urutan `fields` = urutan kolom tabel & form.**

```ts
type FieldType = 'text' | 'number' | 'date' | 'select' | 'ref' | 'password' | 'textarea';
interface Field {
  name: string; label: string; type: FieldType;
  options?: string[];            // select
  ref?: EntityKey;               // ref
  required?: boolean; money?: boolean; auto?: boolean;
}
interface Entity {
  key: EntityKey; title: string; icon: string;
  pk: string[]; idPrefix?: string;     // contoh 'P', 'PA_'
  labelField?: string;                 // kolom nama untuk label "ID · nama"
  fields: Field[];
}
```

Label, urutan, opsi, dan flag tiap field **disalin dari objek `E` di HTML** (label contoh: `ID Pelanggan`, `Nama pelanggan`, `No. telepon`, `Karyawan pencatat`, `Tanggal selesai`, `Dibayar (DP)`, `Bukti bayar (nama file)`, `No. nota (opsional)`, `Layanan (opsional)`). `labelField`: pelanggan→`nama_pelanggan`, layanan→`nama_layanan`, karyawan→`nama_karyawan`, akun→`username`, supplier→`nama_supplier`, barang→`nama_barang`; **pesanan tidak punya labelField** (label = `no_nota` saja).

---

## 7. Aturan bisnis (wajib identik dengan HTML kecuali ditandai **[Perbaikan]**)

### 7.1 ID otomatis
`nextId(entity)`: ambil angka di **akhir** PK semua baris, ambil maksimum, tambah 1, **pad 2 digit**, beri prefix (`P01`, `PA_01`, …). Entitas tanpa prefix (`pesanan`, `barang_masuk`) diisi manual.

### 7.2 Hapus data
- Entitas generik: bila nilai PK baris itu dipakai sebagai referensi di entitas mana pun → blokir dengan toast galat **`Tidak bisa dihapus: masih dipakai di {Judul Entitas}.`**
- **[Perbaikan] Pesanan**: HTML memblokir hapus pesanan selama ada `detail_pesanan`, padahal form mewajibkan ≥1 item sehingga pesanan **tidak pernah bisa dihapus**. Perilaku yang benar: detail adalah bagian dari pesanan → **hapus pesanan ikut menghapus semua `detail_pesanan`-nya**. Tetap **blokir** bila ada `pembayaran` atau `barang` yang merujuk nota itu (pesan yang sama).
- Hapus pembayaran → boleh; lalu `recalcBayar(no_nota)`.

### 7.3 Pembayaran & sisa
```
total   = pesanan.total_harga
paid    = Σ pembayaran.DP  (nota itu)
status  = paid <= 0 ? 'Belum dibayar' : paid >= total ? 'Lunas' : 'Sisa Rp (total - paid)'
room    = max(0, total - Σ DP pembayaran lain)       // batas maksimum DP form
recalcBayar(nota): urutkan pembayaran nota itu menurut tanggal_bayar lalu id_pembayaran;
                   kumulatif += DP; sisa = max(0, total - kumulatif)
```
`recalcBayar` dijalankan setelah: simpan/hapus pembayaran, simpan pesanan (item berubah).

### 7.4 Pesanan
- `no_nota` unik. Minimal satu item; satu layanan hanya boleh sekali per nota; `jumlah_foto ≥ 1`.
- `total_harga` = Σ subtotal; disimpan di baris pesanan.

### 7.5 Inventori
- `barang_masuk.total_pengeluaran` dan `opname_barang.selisih` dihitung otomatis saat simpan.
- **Tidak ada efek samping ke `barang.stok`** (HTML tidak mengubah stok saat barang masuk / opname). Jangan menambahkannya — lihat §11-C.
- "Stok menipis" = `stok ≤ stok_minimum`.

### 7.6 Akun
Password disimpan **apa adanya** di `localStorage` (hanya demo; aplikasi **tidak punya login**). Jangan menambah mekanisme otentikasi.

---

## 8. Teks validasi (persis)

| Situasi | Pesan |
|---|---|
| Field wajib kosong (form generik) | `{Label} wajib diisi.` |
| PK kosong | `Kunci utama wajib diisi.` |
| PK duplikat | `Data dengan kunci {kunci} sudah ada.` |
| Pesanan: nota kosong | `No. nota wajib diisi.` |
| Pesanan: pelanggan / karyawan / tanggal | `Pelanggan wajib dipilih.` · `Karyawan pencatat wajib dipilih.` · `Tanggal pesanan wajib diisi.` |
| Pesanan: nota duplikat | `No. nota {no} sudah ada.` |
| Pesanan: tanpa item | `Tambahkan minimal satu layanan.` |
| Pesanan: baris tanpa layanan | `Pilih layanan di setiap baris.` |
| Pesanan: layanan dobel | `Layanan {id} muncul dua kali; gabungkan jumlahnya.` |
| Pesanan: jumlah foto | `Jumlah foto minimal 1.` |
| Pembayaran: tanggal | `Tanggal bayar wajib diisi.` |
| Pembayaran: DP < 1 / bukan bulat | `Jumlah dibayar minimal Rp 1.` |
| Pembayaran: DP > sisa | `Jumlah melebihi sisa tagihan ({Rp room}).` |
| Pembayaran: nota lunas | `Pesanan {no} sudah lunas.` (toast) |
| Berkas bukan gambar | `Berkas harus berupa gambar.` (toast) |
| Hapus dipakai | `Tidak bisa dihapus: masih dipakai di {Entitas}.` (toast) |

---

## 9. Penyimpanan data (`store.tsx`)

- Kunci `localStorage`: **`dps_db`** (objek `{ [entityKey]: Row[] }`) dan **`dps_theme`** (`light` | `dark`).
- Muat saat start; bila kosong/korup → pakai **seed** (`seed.ts`, nilai **disalin verbatim** dari `seed()` di HTML, 11 tabel termasuk `detail_pesanan`).
- Setiap perubahan → simpan. Bungkus `localStorage` dengan `try/catch`; bila gagal (kuota penuh karena foto) tampilkan toast galat `Penyimpanan penuh; hapus bukti bayar yang tidak perlu.` dan jangan crash.
- Semua operasi mutasi lewat reducer (`add`, `update`, `remove`, `savePesanan`, `savePembayaran`, `removePesanan`, …) di `rules.ts`/`store.tsx`; komponen tidak boleh memodifikasi state langsung.
- Seluruh akses data lewat satu modul sehingga kelak bisa diganti API/DB tanpa mengubah komponen.

---

## 10. Cakupan: yang TIDAK dikerjakan

Backend / API / database · login & otentikasi · peran/izin per role · grafik · ekspor/cetak · pagination & sorting · menu Detail Pesanan · minimize sidebar · i18n · pengujian otomatis (kecuali diminta) · efek stok dari barang masuk/opname · perubahan skema ERD.

---

## 11. Keputusan terbuka (default dipakai sampai user memutuskan)

| # | Hal | Default (ikuti ini) |
|---|---|---|
| A | `bukti_data` (gambar base64) bukan kolom ERD | Simpan di `localStorage` saja. Bila kelak ada backend: unggah ke penyimpanan berkas (mis. Vercel Blob), simpan URL/nama di `bukti_bayar`, hapus `bukti_data` |
| B | Tipe ERD tak cocok dengan data: `foto_dipilih` Char(5), `ukuran` Float, `durasi_menit` Time, `akun.tanggal_dibuat` VarChar(255), `no_nota`/ID Char(5) | Ikuti HTML (teks/angka menit). **Tidak** memvalidasi panjang 5 karakter. Beri tahu user agar ERD disesuaikan (Varchar untuk `foto_dipilih`/`ukuran`, Integer untuk `durasi_menit`, Date untuk `akun.tanggal_dibuat`) |
| C | Barang masuk / opname tidak mengubah `barang.stok` | Tidak mengubah (sama HTML) |
| D | Relasi `akun ↔ karyawan` 1:1 di ERD, HTML tidak membatasi | Tidak dibatasi (sama HTML) |
| E | `barang.no_nota` + `id_layanan` ber-FK terpisah, padahal PK `detail_pesanan` gabungan | Dua referensi opsional terpisah (sama HTML) |
| F | Seed `PA_03` (nota 421) `DP = 0` melanggar aturan min Rp 1 sehingga nota 421 tampil "Belum dibayar" | Salin seed apa adanya |
| G | `erd-fisik.png` masih memuat atribut lama pada `pelanggan` (`id_akun`, `nama_customer`, `jumlah_pelanggan`), `pesanan` tanpa `selesai`, `pembayaran.sisa_DP` | Abaikan; pakai §6 |

---

## 12. Urutan kerja & kriteria selesai

1. **Fondasi**: scaffold Vite, impor font + `dps.css`, `Layout` (sidebar/header/toolbar/tema) dan rute kosong. Bandingkan dengan `docs/ui-kit.html` (terang & gelap, desktop & < 992px).
2. **Data**: `entities.ts`, `seed.ts`, `rules.ts`, `store.tsx`.
3. **Generik**: `EntityPage` + `EntityForm` + `ConfirmDelete` untuk semua entitas selain khusus; uji CRUD tiap entitas.
4. **Pesanan**: `PesananForm`, `PesananDetail`, kolom Status bayar.
5. **Pembayaran**: `PembayaranForm` + `BuktiDropzone` (drag-drop, pilih berkas, kamera).
6. **Dashboard**.
7. **Deploy**: push ke GitHub → import di Vercel (preset Vite) → cek di ponsel (kamera, drawer).

**Skenario uji manual (harus lulus):**
1. Tambah pesanan nota `500` dengan 2 layanan (Cetak foto ×3, Edit foto ×5): subtotal otomatis `37.500` dan `125.000`, total `162.500`; muncul di tabel dengan **Belum dibayar**.
2. Catat pembayaran `50.000` → badge **Sisa Rp 112.500**; DP default form kedua = `112.500`; isi `999.999` → galat *melebihi sisa*; isi `112.500` → **Lunas**; ikon dompet lagi → `Pesanan 500 sudah lunas.`
3. Ubah pesanan 500 (hapus satu layanan) → total & `sisa` pembayaran terhitung ulang.
4. Layanan dobel dalam satu nota → galat; nota duplikat → galat.
5. Hapus layanan yang dipakai pesanan → diblokir. **Hapus pesanan 500 (punya pembayaran) → diblokir; hapus pembayaran dahulu lalu pesanan → berhasil dan detailnya ikut terhapus.**
6. Barang masuk `20 × 38.000` → total `760.000`; opname stok sistem 10 / fisik 8 → selisih `-2` (badge danger).
7. Barang dengan `stok ≤ stok_minimum` tampil di Dashboard "Stok menipis" dan berbadge `(menipis)`.
8. Bukti bayar: seret gambar, pilih berkas, kamera (dan fallback); berkas PDF ditolak; tombol **Lihat** menampilkan gambar.
9. Tema gelap/terang bertahan setelah refresh; data bertahan setelah refresh.
10. `npm run build` tanpa galat TypeScript; situs Vercel memuat tanpa konfigurasi tambahan.

**Larangan**: lihat **§13**. Bila menemukan ketidakjelasan yang tidak dicakup dokumen ini, **berhenti dan tanyakan** daripada berasumsi.

---

## 13. LARANGAN (berlaku untuk seluruh pekerjaan di proyek ini)

Pelanggaran salah satu poin di bawah dianggap **kesalahan**, walau fiturnya "terlihat lebih baik". Bila menurut Anda sebuah larangan perlu dilanggar, **tanyakan ke user dulu**; jangan putuskan sendiri.

### 13.1 Stack & dependensi
- **Dilarang** menambah dependensi di luar daftar §2 (UI library, state library, library form/tanggal/grafik, axios, lodash, dsb.).
- **Dilarang** memakai Bootstrap, Tailwind, MUI, shadcn/ui, Chakra, styled-components, emotion, Sass/Less, atau CSS-in-JS. Styling hanya `dps.css`.
- **Dilarang** mengimpor CSS/JS/ikon (Keen Icons, `style.bundle.css`, `plugins.bundle.js`) dari zip Metronic atau menyalin aset template ke repo. Template hanya sumber nilai; seluruhnya sudah dirangkum di `dps.css`.
- **Dilarang** memakai Next.js, `BrowserRouter`, `vercel.json` rewrite, serverless function, backend, database, ORM, atau BaaS (Firebase/Supabase, dsb.).
- **Dilarang** memakai pustaka ikon selain `lucide-react`, juga emoji atau gambar sebagai ikon UI.
- **Dilarang** memakai `any`, `@ts-ignore`, `@ts-expect-error`, atau `as unknown as` untuk meloloskan galat tipe; **dilarang** `dangerouslySetInnerHTML`.

### 13.2 Data & ERD
- **Dilarang** mengubah nama entitas/kolom, kunci utama, relasi, atau opsi pilihan (§6), dan **dilarang** menambah kolom (satu-satunya pengecualian: `bukti_data` di `pembayaran`). Tidak ada `created_at`, `updated_at`, UUID, atau ID tambahan.
- **Dilarang** "memperbaiki" ERD atau tipe datanya sendiri. Ketidakcocokan dilaporkan ke user (§11), bukan diselesaikan sepihak.
- **Dilarang** mengubah nilai seed tanpa persetujuan user; **dilarang** menaruh data contoh di dalam komponen.
- **Dilarang** menyimpan data di tempat selain `localStorage` kunci `dps_db` dan `dps_theme` (tanpa `sessionStorage`, IndexedDB, cookie, atau berkas).
- **Dilarang** komponen membaca/menulis `localStorage` langsung atau mengubah state secara langsung (*mutate*); semua lewat `store.tsx`.
- **Dilarang** menghitung ulang `total_harga`, `sisa`, `total_pengeluaran`, `selisih`, atau status bayar di luar `rules.ts`, dan **dilarang** mengisinya manual dari input pengguna (kolom `auto`).

### 13.3 Aturan bisnis
- **Dilarang** mengubah `barang.stok` dari barang masuk atau opname (keputusan terbuka §11-C).
- **Dilarang** menambah login, otentikasi, peran/izin, atau membatasi akun 1:1 (§7.6, §11-D).
- **Dilarang** membuat menu, rute, atau CRUD terpisah untuk `detail_pesanan`; item hanya lewat form Pesanan.
- **Dilarang** membuat pembayaran dari halaman Pembayaran (tidak ada tombol Tambah di sana), dan **dilarang** mengganti `no_nota` pada pesanan atau pembayaran yang sudah ada.
- **Dilarang** menerima `DP` < 1, bukan bilangan bulat, atau melebihi sisa tagihan; **dilarang** mengubah rumus status bayar (§7.3).
- **Dilarang** mengisi otomatis `no_nota` dan `no_faktur_supplier` (selalu manual), dan **dilarang** memvalidasi panjang ID 5 karakter.
- **Dilarang** menghapus pesanan yang masih punya pembayaran atau barang terkait, dan **dilarang** cascade-delete selain `detail_pesanan` milik pesanan itu (§7.2).
- **Dilarang** menyalin bug HTML: blokir hapus pesanan karena detail, dan *hack* `nm !== 'tanggal_pesanan'` pada label (ganti dengan `labelField` opsional).

### 13.4 Tampilan & UX
- **Dilarang** menulis warna, ukuran, bayangan, atau radius literal di komponen; pakai variabel dan kelas di `dps.css`.
- **Dilarang** mengubah token di `dps.css` (termasuk dua deviasi kontras di §5.2) tanpa persetujuan user, dan **dilarang** memakai palet lama dari HTML acuan (§5.1).
- **Dilarang** menambah halaman, widget, grafik, onboarding, animasi, atau transisi di luar HTML acuan; **dilarang** fitur *minimize sidebar*.
- **Dilarang** mengubah urutan, nama, atau ikon menu; **dilarang** mengubah teks pesan di §8 dan pemetaan status→warna di §5.4.
- **Dilarang** teks UI berbahasa Inggris (kecuali nilai data seperti `Colour`, `B/W`, `Frame`).
- **Dilarang** `alert()`, `confirm()`, `prompt()` bawaan browser; gunakan modal dan toast.
- **Dilarang** tombol ikon tanpa `aria-label`, fokus keyboard yang disembunyikan, atau halaman yang scroll menyamping.
- **Dilarang** hanya mengerjakan satu tema; terang dan gelap harus lulus di setiap halaman dan modal.

### 13.5 Keamanan & privasi
- **Dilarang** mengirim data ke jaringan: tanpa `fetch`/XHR, analytics, *tracking*, atau CDN saat runtime (font lewat `@fontsource`, bukan Google Fonts).
- **Dilarang** mengunggah bukti bayar ke server atau layanan pihak ketiga, menyimpan gambar tanpa kompresi (§4.7), atau menerima berkas non-gambar.
- **Dilarang** menampilkan password asli di UI (selalu `••••••••`), dan **dilarang** `console.log` data pelanggan, password, atau bukti bayar.
- **Dilarang** mengakses kamera tanpa aksi pengguna, atau membiarkan *track* kamera tetap hidup setelah dibatalkan/ditutup.
- **Dilarang** meng-*commit* data pelanggan nyata, berkas `.env`, atau rahasia lain ke repo. `localStorage` hanya per-peramban dan **tidak aman**; jangan mengklaim aplikasi ini aman atau berotentikasi.

### 13.6 Kode & proses
- **Dilarang** menyalin kode HTML acuan mentah (string `innerHTML`, `document.addEventListener` global, variabel global). Port ke komponen React.
- **Dilarang** menambah fitur, refaktor besar, atau "perbaikan kecil" di luar tugas yang diminta.
- **Dilarang** mengubah `AGENTS.md`, `src/styles/dps.css`, `docs/ui-kit.html`, atau isi `reference/` tanpa izin user; **dilarang** menghapus berkas `reference/`.
- **Dilarang** menandai pekerjaan selesai sebelum `npm run build` bersih dan skenario uji §12 lulus; **dilarang** melewati galat TypeScript atau lint dengan mematikan aturan.
- **Dilarang** menebak ketika spesifikasi tidak jelas, bertentangan, atau tidak mencakup kasus: berhenti dan tanyakan.
- **Dilarang** `git push --force`, *commit* langsung ke cabang utama tanpa diminta, atau mengubah pengaturan proyek Vercel (preset, environment variable, domain) tanpa izin.
