import type { DBState } from './entities';

export function createSeed(): DBState {
  return {
    "pelanggan": [
      {
        "id_pelanggan": "P01",
        "nama_pelanggan": "Budi Santoso",
        "no_telepon": "0812-3456-7890"
      },
      {
        "id_pelanggan": "P02",
        "nama_pelanggan": "Siti Rahmawati",
        "no_telepon": "0813-9876-5432"
      },
      {
        "id_pelanggan": "P03",
        "nama_pelanggan": "Andi Wijaya",
        "no_telepon": "0852-1122-3344"
      },
      {
        "id_pelanggan": "P04",
        "nama_pelanggan": "Dewi Lestari",
        "no_telepon": "0878-5566-7788"
      },
      {
        "id_pelanggan": "P05",
        "nama_pelanggan": "Rizky Pratama",
        "no_telepon": ""
      },
      {
        "id_pelanggan": "P06",
        "nama_pelanggan": "Nurul Hidayah",
        "no_telepon": "0821-4433-2211"
      },
      {
        "id_pelanggan": "P07",
        "nama_pelanggan": "Fajar Nugroho",
        "no_telepon": "0856-7788-9900"
      },
      {
        "id_pelanggan": "P08",
        "nama_pelanggan": "Rina Kusuma",
        "no_telepon": ""
      }
    ],
    "karyawan": [
      {
        "id_karyawan": "K01",
        "nama_karyawan": "Meursault",
        "role": "Owner",
        "jenis_kelamin": "Laki-laki",
        "status_karyawan": "Aktif",
        "nomor_telepon": "0811-2233-4455"
      },
      {
        "id_karyawan": "K02",
        "nama_karyawan": "Faust",
        "role": "Kasir",
        "jenis_kelamin": "Perempuan",
        "status_karyawan": "Aktif",
        "nomor_telepon": "0812-6677-8899"
      },
      {
        "id_karyawan": "K03",
        "nama_karyawan": "Don Quixote",
        "role": "Fotografer",
        "jenis_kelamin": "Laki-laki",
        "status_karyawan": "Aktif",
        "nomor_telepon": "0813-4455-6677"
      },
      {
        "id_karyawan": "K04",
        "nama_karyawan": "Rodion",
        "role": "Editor",
        "jenis_kelamin": "Perempuan",
        "status_karyawan": "Aktif",
        "nomor_telepon": "0857-9988-7766"
      },
      {
        "id_karyawan": "K05",
        "nama_karyawan": "Sinclair",
        "role": "Fotografer",
        "jenis_kelamin": "Laki-laki",
        "status_karyawan": "Nonaktif",
        "nomor_telepon": "0819-3344-5566"
      }
    ],
    "akun": [
      {
        "id_akun": "A01",
        "id_karyawan": "K01",
        "username": "meursault.owner",
        "password": "password123",
        "tanggal_dibuat": "2026-01-15",
        "status_akun": "Aktif"
      },
      {
        "id_akun": "A02",
        "id_karyawan": "K02",
        "username": "faust.kasir",
        "password": "password123",
        "tanggal_dibuat": "2026-02-20",
        "status_akun": "Aktif"
      },
      {
        "id_akun": "A03",
        "id_karyawan": "K03",
        "username": "donqui.foto",
        "password": "password123",
        "tanggal_dibuat": "2026-05-10",
        "status_akun": "Aktif"
      },
      {
        "id_akun": "A04",
        "id_karyawan": "K05",
        "username": "sinclair.foto",
        "password": "password123",
        "tanggal_dibuat": "2026-08-03",
        "status_akun": "Nonaktif"
      }
    ],
    "layanan": [
      {
        "id_layanan": "L01",
        "nama_layanan": "Cetak foto",
        "kategori_layanan": "Percetakan",
        "harga_dasar": 12500,
        "deskripsi_fasilitas": "Cetak pas foto dan foto ukuran standar"
      },
      {
        "id_layanan": "L02",
        "nama_layanan": "Foto studio",
        "kategori_layanan": "Pemotretan",
        "harga_dasar": 150000,
        "deskripsi_fasilitas": "Sesi pemotretan studio indoor dengan pencahayaan profesional"
      },
      {
        "id_layanan": "L03",
        "nama_layanan": "Edit foto",
        "kategori_layanan": "Pengeditan",
        "harga_dasar": 25000,
        "deskripsi_fasilitas": "Retouch warna, ganti latar, dan perbaikan pencahayaan"
      },
      {
        "id_layanan": "L04",
        "nama_layanan": "Cetak kanvas 16R",
        "kategori_layanan": "Percetakan",
        "harga_dasar": 120000,
        "deskripsi_fasilitas": "Cetak foto ukuran besar dengan bahan kanvas premium"
      },
      {
        "id_layanan": "L05",
        "nama_layanan": "Foto wisuda paket",
        "kategori_layanan": "Pemotretan",
        "harga_dasar": 250000,
        "deskripsi_fasilitas": "Pemotretan wisuda keluarga termasuk 3 pose utama"
      },
      {
        "id_layanan": "L06",
        "nama_layanan": "Foto prewedding studio",
        "kategori_layanan": "Pemotretan",
        "harga_dasar": 450000,
        "deskripsi_fasilitas": "Sesi pemotretan pasangan di studio lengkap dengan properti"
      },
      {
        "id_layanan": "L07",
        "nama_layanan": "Restorasi foto lama",
        "kategori_layanan": "Pengeditan",
        "harga_dasar": 50000,
        "deskripsi_fasilitas": "Perbaikan foto rusak, pudar, atau sobek menjadi tajam"
      },
      {
        "id_layanan": "L08",
        "nama_layanan": "Cetak foto 4R",
        "kategori_layanan": "Percetakan",
        "harga_dasar": 5000,
        "deskripsi_fasilitas": "Cetak foto ukuran 4R kertas glossy atau doff"
      }
    ],
    "pesanan": [
      {
        "no_nota": "174",
        "id_pelanggan": "P01",
        "id_karyawan": "K01",
        "tanggal_pesanan": "2026-10-11",
        "total_harga": 100000,
        "tanggal_selesai": "2026-10-12",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "180",
        "id_pelanggan": "P03",
        "id_karyawan": "K02",
        "tanggal_pesanan": "2026-10-18",
        "total_harga": 175000,
        "tanggal_selesai": "2026-10-20",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "205",
        "id_pelanggan": "P04",
        "id_karyawan": "K01",
        "tanggal_pesanan": "2026-10-28",
        "total_harga": 250000,
        "tanggal_selesai": "2026-10-30",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "234",
        "id_pelanggan": "P05",
        "id_karyawan": "K02",
        "tanggal_pesanan": "2026-11-04",
        "total_harga": 75000,
        "tanggal_selesai": "2026-11-06",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "268",
        "id_pelanggan": "P06",
        "id_karyawan": "K03",
        "tanggal_pesanan": "2026-11-12",
        "total_harga": 500000,
        "tanggal_selesai": "2026-11-15",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "302",
        "id_pelanggan": "P07",
        "id_karyawan": "K02",
        "tanggal_pesanan": "2026-11-20",
        "total_harga": 165000,
        "tanggal_selesai": "2026-11-22",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "421",
        "id_pelanggan": "P02",
        "id_karyawan": "K02",
        "tanggal_pesanan": "2026-11-25",
        "total_harga": 300000,
        "tanggal_selesai": "2026-12-03",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "345",
        "id_pelanggan": "P08",
        "id_karyawan": "K01",
        "tanggal_pesanan": "2026-12-01",
        "total_harga": 100000,
        "tanggal_selesai": "2026-12-04",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "389",
        "id_pelanggan": "P01",
        "id_karyawan": "K02",
        "tanggal_pesanan": "2026-12-06",
        "total_harga": 300000,
        "tanggal_selesai": "2026-12-22",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "450",
        "id_pelanggan": "P03",
        "id_karyawan": "K04",
        "tanggal_pesanan": "2026-12-10",
        "total_harga": 195000,
        "tanggal_selesai": "2026-12-22",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "472",
        "id_pelanggan": "P04",
        "id_karyawan": "K02",
        "tanggal_pesanan": "2026-12-13",
        "total_harga": 50000,
        "tanggal_selesai": "2026-12-23",
        "status_pesanan": "Aktif"
      },
      {
        "no_nota": "498",
        "id_pelanggan": "P06",
        "id_karyawan": "K01",
        "tanggal_pesanan": "2026-12-15",
        "total_harga": 150000,
        "tanggal_selesai": "2026-12-24",
        "status_pesanan": "Aktif"
      }
    ],
    "detail_pesanan": [
      {
        "id_detail_pesanan": "D01",
        "no_nota": "174",
        "id_layanan": "L01",
        "foto_dipilih": "IMG_001-003",
        "jumlah_foto": 3,
        "warna": "B/W",
        "layar": "Biru"
      },
      {
        "id_detail_pesanan": "D02",
        "no_nota": "174",
        "id_layanan": "L03",
        "foto_dipilih": "IMG_004-008",
        "jumlah_foto": 5,
        "warna": "B/W",
        "layar": "Biru"
      },
      {
        "id_detail_pesanan": "D03",
        "no_nota": "421",
        "id_layanan": "L02",
        "foto_dipilih": "IMG_010-012",
        "jumlah_foto": 3,
        "warna": "Colour",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D04",
        "no_nota": "180",
        "id_layanan": "L02",
        "foto_dipilih": "IMG_021",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": "Putih"
      },
      {
        "id_detail_pesanan": "D05",
        "no_nota": "180",
        "id_layanan": "L03",
        "foto_dipilih": "IMG_021",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": "Putih"
      },
      {
        "id_detail_pesanan": "D06",
        "no_nota": "205",
        "id_layanan": "L05",
        "foto_dipilih": "IMG_031-033",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": "Abu-abu"
      },
      {
        "id_detail_pesanan": "D07",
        "no_nota": "234",
        "id_layanan": "L01",
        "foto_dipilih": "IMG_040-041",
        "jumlah_foto": 2,
        "warna": "Colour",
        "layar": "Merah"
      },
      {
        "id_detail_pesanan": "D08",
        "no_nota": "234",
        "id_layanan": "L07",
        "foto_dipilih": "IMG_042",
        "jumlah_foto": 1,
        "warna": "",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D09",
        "no_nota": "268",
        "id_layanan": "L06",
        "foto_dipilih": "IMG_050-060",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": "Krem"
      },
      {
        "id_detail_pesanan": "D10",
        "no_nota": "268",
        "id_layanan": "L03",
        "foto_dipilih": "IMG_051-052",
        "jumlah_foto": 2,
        "warna": "Colour",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D11",
        "no_nota": "302",
        "id_layanan": "L04",
        "foto_dipilih": "IMG_071",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D12",
        "no_nota": "302",
        "id_layanan": "L08",
        "foto_dipilih": "IMG_072-080",
        "jumlah_foto": 9,
        "warna": "Colour",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D13",
        "no_nota": "345",
        "id_layanan": "L07",
        "foto_dipilih": "IMG_091-092",
        "jumlah_foto": 2,
        "warna": "B/W",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D14",
        "no_nota": "389",
        "id_layanan": "L05",
        "foto_dipilih": "IMG_101-105",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": "Putih"
      },
      {
        "id_detail_pesanan": "D15",
        "no_nota": "389",
        "id_layanan": "L08",
        "foto_dipilih": "IMG_106-115",
        "jumlah_foto": 10,
        "warna": "Colour",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D16",
        "no_nota": "450",
        "id_layanan": "L04",
        "foto_dipilih": "IMG_120",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D17",
        "no_nota": "450",
        "id_layanan": "L03",
        "foto_dipilih": "IMG_121-123",
        "jumlah_foto": 3,
        "warna": "",
        "layar": ""
      },
      {
        "id_detail_pesanan": "D18",
        "no_nota": "472",
        "id_layanan": "L01",
        "foto_dipilih": "IMG_130-133",
        "jumlah_foto": 4,
        "warna": "Colour",
        "layar": "Biru"
      },
      {
        "id_detail_pesanan": "D19",
        "no_nota": "498",
        "id_layanan": "L02",
        "foto_dipilih": "IMG_140-144",
        "jumlah_foto": 1,
        "warna": "Colour",
        "layar": "Abu-abu"
      }
    ],
    "pembayaran": [
      {
        "id_pembayaran": "PA_01",
        "no_nota": "174",
        "tanggal_bayar": "2026-10-12",
        "metode_bayar": "Tunai",
        "bukti_bayar": "",
        "DP": 50000,
        "sisa": 50000
      },
      {
        "id_pembayaran": "PA_02",
        "no_nota": "174",
        "tanggal_bayar": "2026-10-13",
        "metode_bayar": "Transfer",
        "bukti_bayar": "bukti-transfer-174.jpg",
        "DP": 50000,
        "sisa": 0
      },
      {
        "id_pembayaran": "PA_03",
        "no_nota": "421",
        "tanggal_bayar": "2026-12-03",
        "metode_bayar": "Transfer",
        "bukti_bayar": "bukti.jpg",
        "DP": 0,
        "sisa": 0
      },
      {
        "id_pembayaran": "PA_04",
        "no_nota": "180",
        "tanggal_bayar": "2026-10-18",
        "metode_bayar": "QRIS",
        "bukti_bayar": "bukti-qris-180.jpg",
        "DP": 175000,
        "sisa": 0
      },
      {
        "id_pembayaran": "PA_05",
        "no_nota": "205",
        "tanggal_bayar": "2026-10-28",
        "metode_bayar": "Transfer",
        "bukti_bayar": "bukti-transfer-205.jpg",
        "DP": 100000,
        "sisa": 150000
      },
      {
        "id_pembayaran": "PA_06",
        "no_nota": "205",
        "tanggal_bayar": "2026-10-30",
        "metode_bayar": "Tunai",
        "bukti_bayar": "",
        "DP": 150000,
        "sisa": 0
      },
      {
        "id_pembayaran": "PA_07",
        "no_nota": "234",
        "tanggal_bayar": "2026-11-04",
        "metode_bayar": "Tunai",
        "bukti_bayar": "",
        "DP": 75000,
        "sisa": 0
      },
      {
        "id_pembayaran": "PA_08",
        "no_nota": "268",
        "tanggal_bayar": "2026-11-12",
        "metode_bayar": "Transfer",
        "bukti_bayar": "bukti-transfer-268.jpg",
        "DP": 200000,
        "sisa": 300000
      },
      {
        "id_pembayaran": "PA_09",
        "no_nota": "268",
        "tanggal_bayar": "2026-11-14",
        "metode_bayar": "QRIS",
        "bukti_bayar": "bukti-qris-268.jpg",
        "DP": 100000,
        "sisa": 200000
      },
      {
        "id_pembayaran": "PA_10",
        "no_nota": "302",
        "tanggal_bayar": "2026-11-20",
        "metode_bayar": "QRIS",
        "bukti_bayar": "bukti-qris-302.jpg",
        "DP": 165000,
        "sisa": 0
      },
      {
        "id_pembayaran": "PA_11",
        "no_nota": "345",
        "tanggal_bayar": "2026-12-01",
        "metode_bayar": "Tunai",
        "bukti_bayar": "",
        "DP": 40000,
        "sisa": 60000
      },
      {
        "id_pembayaran": "PA_12",
        "no_nota": "389",
        "tanggal_bayar": "2026-12-06",
        "metode_bayar": "Transfer",
        "bukti_bayar": "bukti-transfer-389.jpg",
        "DP": 150000,
        "sisa": 150000
      },
      {
        "id_pembayaran": "PA_13",
        "no_nota": "450",
        "tanggal_bayar": "2026-12-10",
        "metode_bayar": "QRIS",
        "bukti_bayar": "bukti-qris-450.jpg",
        "DP": 50000,
        "sisa": 145000
      },
      {
        "id_pembayaran": "PA_14",
        "no_nota": "450",
        "tanggal_bayar": "2026-12-12",
        "metode_bayar": "Tunai",
        "bukti_bayar": "",
        "DP": 50000,
        "sisa": 95000
      }
    ],
    "supplier": [
      {
        "id_supplier": "S01",
        "nama_supplier": "CV Jaya Kertas",
        "kontak_supplier": "0711-312456",
        "kategori_supplier": "Kertas Foto"
      },
      {
        "id_supplier": "S02",
        "nama_supplier": "UD Bingkai Indah",
        "kontak_supplier": "0711-418920",
        "kategori_supplier": "Frame"
      },
      {
        "id_supplier": "S03",
        "nama_supplier": "Studio Properti Nusantara",
        "kontak_supplier": "0711-529033",
        "kategori_supplier": "Properti"
      },
      {
        "id_supplier": "S04",
        "nama_supplier": "Toko Aksesoris Lensa",
        "kontak_supplier": "0711-634711",
        "kategori_supplier": "Aksesoris"
      }
    ],
    "barang": [
      {
        "id_barang": "B01",
        "nama_barang": "Kertas Foto Glossy 4R",
        "kategori_barang": "Kertas Foto",
        "stok": 45,
        "satuan": "Pack",
        "stok_minimum": 20,
        "harga_satuan": 38000
      },
      {
        "id_barang": "B02",
        "nama_barang": "Frame Kayu 10R",
        "kategori_barang": "Frame",
        "stok": 8,
        "satuan": "Pcs",
        "stok_minimum": 10,
        "harga_satuan": 45000
      },
      {
        "id_barang": "B03",
        "nama_barang": "Kertas Foto Matte A4",
        "kategori_barang": "Kertas Foto",
        "stok": 12,
        "satuan": "Pack",
        "stok_minimum": 15,
        "harga_satuan": 55000
      },
      {
        "id_barang": "B04",
        "nama_barang": "Frame Minimalis 16R",
        "kategori_barang": "Frame",
        "stok": 5,
        "satuan": "Pcs",
        "stok_minimum": 5,
        "harga_satuan": 85000
      },
      {
        "id_barang": "B05",
        "nama_barang": "Kertas Kanvas Roll",
        "kategori_barang": "Kertas Foto",
        "stok": 30,
        "satuan": "Lembar",
        "stok_minimum": 10,
        "harga_satuan": 25000
      },
      {
        "id_barang": "B06",
        "nama_barang": "Backdrop Kain Putih",
        "kategori_barang": "Properti",
        "stok": 4,
        "satuan": "Pcs",
        "stok_minimum": 2,
        "harga_satuan": 180000
      },
      {
        "id_barang": "B07",
        "nama_barang": "Buket Bunga Artificial",
        "kategori_barang": "Properti",
        "stok": 3,
        "satuan": "Pcs",
        "stok_minimum": 4,
        "harga_satuan": 75000
      },
      {
        "id_barang": "B08",
        "nama_barang": "Baterai Kamera LP-E6",
        "kategori_barang": "Aksesoris",
        "stok": 6,
        "satuan": "Pcs",
        "stok_minimum": 3,
        "harga_satuan": 320000
      },
      {
        "id_barang": "B09",
        "nama_barang": "Kartu Memori SD 64GB",
        "kategori_barang": "Aksesoris",
        "stok": 9,
        "satuan": "Pcs",
        "stok_minimum": 5,
        "harga_satuan": 145000
      },
      {
        "id_barang": "B10",
        "nama_barang": "Kertas Pas Foto 3x4",
        "kategori_barang": "Kertas Foto",
        "stok": 60,
        "satuan": "Lembar",
        "stok_minimum": 25,
        "harga_satuan": 2500
      }
    ],
    "barang_masuk": [
      {
        "no_faktur_supplier": "INV-2026-001",
        "id_supplier": "S01",
        "tanggal_masuk": "2026-10-05",
        "total_pengeluaran": 760000
      },
      {
        "no_faktur_supplier": "INV-2026-002",
        "id_supplier": "S02",
        "tanggal_masuk": "2026-10-14",
        "total_pengeluaran": 675000
      },
      {
        "no_faktur_supplier": "INV-2026-003",
        "id_supplier": "S01",
        "tanggal_masuk": "2026-11-02",
        "total_pengeluaran": 550000
      },
      {
        "no_faktur_supplier": "INV-2026-004",
        "id_supplier": "S03",
        "tanggal_masuk": "2026-11-18",
        "total_pengeluaran": 360000
      },
      {
        "no_faktur_supplier": "INV-2026-005",
        "id_supplier": "S04",
        "tanggal_masuk": "2026-12-01",
        "total_pengeluaran": 1280000
      },
      {
        "no_faktur_supplier": "INV-2026-006",
        "id_supplier": "S01",
        "tanggal_masuk": "2026-12-09",
        "total_pengeluaran": 625000
      }
    ],
    "detail_barang_masuk": [
      {
        "id_detail_barang_masuk": "DBM01",
        "no_faktur_supplier": "INV-2026-001",
        "id_barang": "B01",
        "jumlah_masuk": 20,
        "harga_beli_satuan": 38000
      },
      {
        "id_detail_barang_masuk": "DBM02",
        "no_faktur_supplier": "INV-2026-002",
        "id_barang": "B02",
        "jumlah_masuk": 15,
        "harga_beli_satuan": 45000
      },
      {
        "id_detail_barang_masuk": "DBM03",
        "no_faktur_supplier": "INV-2026-003",
        "id_barang": "B03",
        "jumlah_masuk": 10,
        "harga_beli_satuan": 55000
      },
      {
        "id_detail_barang_masuk": "DBM04",
        "no_faktur_supplier": "INV-2026-004",
        "id_barang": "B06",
        "jumlah_masuk": 2,
        "harga_beli_satuan": 180000
      },
      {
        "id_detail_barang_masuk": "DBM05",
        "no_faktur_supplier": "INV-2026-005",
        "id_barang": "B08",
        "jumlah_masuk": 4,
        "harga_beli_satuan": 320000
      },
      {
        "id_detail_barang_masuk": "DBM06",
        "no_faktur_supplier": "INV-2026-006",
        "id_barang": "B05",
        "jumlah_masuk": 25,
        "harga_beli_satuan": 25000
      }
    ],
    "opname_barang": [
      {
        "id_opname": "O01",
        "id_barang": "B02",
        "id_karyawan": "K01",
        "tanggal_opname": "2026-10-25",
        "stok_sistem": 10,
        "stok_fisik": 8,
        "selisih": -2,
        "keterangan_opname": "Rusak"
      },
      {
        "id_opname": "O02",
        "id_barang": "B01",
        "id_karyawan": "K02",
        "tanggal_opname": "2026-11-05",
        "stok_sistem": 45,
        "stok_fisik": 45,
        "selisih": 0,
        "keterangan_opname": "Koreksi"
      },
      {
        "id_opname": "O03",
        "id_barang": "B07",
        "id_karyawan": "K03",
        "tanggal_opname": "2026-11-19",
        "stok_sistem": 4,
        "stok_fisik": 3,
        "selisih": -1,
        "keterangan_opname": "Hilang"
      },
      {
        "id_opname": "O04",
        "id_barang": "B10",
        "id_karyawan": "K01",
        "tanggal_opname": "2026-12-02",
        "stok_sistem": 55,
        "stok_fisik": 60,
        "selisih": 5,
        "keterangan_opname": "Koreksi"
      },
      {
        "id_opname": "O05",
        "id_barang": "B04",
        "id_karyawan": "K02",
        "tanggal_opname": "2026-12-11",
        "stok_sistem": 5,
        "stok_fisik": 5,
        "selisih": 0,
        "keterangan_opname": "Koreksi"
      }
    ],
    "detail_layanan_barang": [
      {
        "id_detail_layanan_barang": "DLB01",
        "id_layanan": "L01",
        "id_barang": "B10",
        "jumlah_pakai": 1
      },
      {
        "id_detail_layanan_barang": "DLB02",
        "id_layanan": "L04",
        "id_barang": "B05",
        "jumlah_pakai": 1
      }
    ],
    "barang_keluar": [],
    "detail_barang_keluar": []
  };
}
