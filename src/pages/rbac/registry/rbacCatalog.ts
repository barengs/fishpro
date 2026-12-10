import type {
  ModuleCapabilityDescriptions,
  RbacModuleDefinition,
  RegisteredMenuRoute,
} from "./rbacTypes.ts";

export const DEFAULT_CAPABILITIES: ModuleCapabilityDescriptions = {
  view: "Membuka halaman & melihat daftar data",
  create: "Menambahkan data baru pada menu ini",
  edit: "Memperbarui data yang sudah ada",
  delete: "Menghapus data dari menu ini",
};

/**
 * Modul-modul operasional & master yang izinnya dikelola secara dinamis lewat RBAC (RoleMenu).
 * Prefix portal tetap dipertahankan (/admin, /staff, /regulator) agar selaras dengan backend,
 * namun pencocokan permission memakai key modul yang seragam agar tidak bentrok antar-prefix.
 */
export const RBAC_MODULES: readonly RbacModuleDefinition[] = [
  {
    key: "scales",
    label: "Timbangan IoT",
    icon: "Scale",
    routes: ["/staff/scales", "/admin/scales", "/regulator/scales"],
    capabilities: {
      view: "Pantau berat timbangan dermaga secara live & riwayat log",
      create: "Catat hasil timbang ke laporan tangkapan & uji simulator",
      edit: null,
      delete: null,
    },
  },
  {
    key: "catches",
    label: "Laporan Tangkapan",
    icon: "ClipboardList",
    routes: ["/staff/catches", "/admin/catches"],
    capabilities: {
      view: "Lihat riwayat tangkapan, titik GPS & perhitungan PNBP",
      create: "Buat laporan tangkapan baru & impor file CSV",
      edit: null,
      delete: "Hapus catatan laporan tangkapan",
    },
  },
  {
    key: "ships",
    label: "Kapal",
    icon: "Ship",
    routes: ["/staff/ships", "/admin/ships"],
    capabilities: {
      view: "Semua data kapal di sistem, spesifikasi teknis & kuota tahunan",
      create: "Daftarkan kapal baru lewat wizard 3 langkah",
      edit: "Ubah data teknis, dimensi, pemilik, dan pelabuhan kapal",
      delete: "Hapus data kapal dari sistem",
    },
  },
  {
    key: "owners",
    label: "Pemilik Kapal",
    icon: "Building2",
    routes: ["/staff/owners", "/admin/owners"],
    capabilities: {
      view: "Semua data pemilik kapal perorangan & perusahaan armada",
      create: "Tambah profil pemilik kapal baru",
      edit: "Perbarui identitas, tipe usaha & kontak pemilik",
      delete: "Hapus data pemilik kapal",
    },
  },
  {
    key: "captains",
    label: "Nahkoda",
    icon: "Anchor",
    routes: ["/staff/captains", "/admin/captains"],
    capabilities: {
      view: "Semua data nahkoda, nomor izin & penugasan kapal",
      create: "Tambah profil & lisensi nahkoda baru",
      edit: "Perbarui data lisensi & pengalaman nahkoda",
      delete: "Hapus data nahkoda",
    },
  },
  {
    key: "species",
    label: "Spesies Ikan",
    icon: "Fish",
    routes: ["/staff/species", "/admin/species"],
    capabilities: {
      view: "Lihat katalog spesies ikan & sampel individu",
      create: "Tambah spesies / sampel ikan & impor CSV",
      edit: "Perbarui nama ilmiah, kategori & deskripsi spesies",
      delete: "Hapus data spesies atau sampel ikan",
    },
  },
  {
    key: "areas",
    label: "Wilayah (WPP)",
    icon: "MapPin",
    routes: ["/staff/areas", "/admin/areas"],
    capabilities: {
      view: "Lihat peta interaktif WPPNRI & daftar zona perairan",
      create: "Tambah zona WPP baru & impor CSV wilayah",
      edit: "Perbarui kode, nama, dan deskripsi wilayah WPP",
      delete: "Hapus zona wilayah WPP",
    },
  },
];

/**
 * Rute portal familiar yang terikat ke domain masing-masing role (tidak disamaratakan).
 */
export const FIXED_ROLE_ROUTES: readonly RegisteredMenuRoute[] = [
  {
    url: "/admin",
    label: "Beranda Super Admin",
    category: "Admin",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan armada, tangkapan, kuota, dan log aktivitas",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/admin/quota",
    label: "Kuota & PNBP",
    category: "Admin",
    icon: "BarChart3",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat alokasi kuota kapal, tarif PNBP, dan proyeksi AI",
      create: "Menetapkan alokasi kuota tahunan kapal",
      edit: "Menyesuaikan kuota kapal & konfigurasi tarif PNBP",
      delete: null,
    },
  },
  {
    url: "/admin/blockchain",
    label: "Blockchain",
    category: "Admin",
    icon: "Link2",
    isRbacManaged: false,
    capabilities: {
      view: "Memeriksa rantai blok, detail transaksi tangkapan, & status validasi",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/admin/iot-devices",
    label: "Perangkat IoT",
    category: "Admin",
    icon: "Cpu",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar perangkat Smart Scale IoT & kunci API",
      create: "Mendaftarkan perangkat timbangan IoT baru",
      edit: "Memperbarui identitas perangkat & status aktif",
      delete: "Menghapus perangkat IoT",
    },
  },
  {
    url: "/admin/users",
    label: "Manajemen Pengguna",
    category: "Admin",
    icon: "Users",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar staf, regulator, pemilik kapal, & nahkoda",
      create: "Mendaftarkan akun staf/petugas, pemilik, & nahkoda",
      edit: "Mengaktifkan, mengedit profil, & memperbarui akun pengguna",
      delete: "Menghapus akun pengguna",
    },
  },
  {
    url: "/admin/roles",
    label: "Peran & Hak Akses",
    category: "Admin",
    icon: "KeyRound",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar peran, menu navigasi, & hak akses RBAC",
      create: "Membuat peran, menu, atau menetapkan hak akses baru",
      edit: "Memperbarui peran, menu, & izin akses peran",
      delete: "Menghapus peran, menu, atau relasi hak akses",
    },
  },
  {
    url: "/staff",
    label: "Dashboard Staf",
    category: "Staf",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan operasional lapangan & log dermaga",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/regulator",
    label: "Beranda Regulator",
    category: "Regulator",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan kepatuhan kuota nasional & armada",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/regulator/audit",
    label: "Audit Kuota",
    category: "Regulator",
    icon: "FileCheck",
    isRbacManaged: false,
    capabilities: {
      view: "Mengaudit penggunaan kuota kapal & riwayat pendaratan",
      create: "Menetapkan kuota tahunan awal kapal",
      edit: "Menyesuaikan kuota manual kapal",
      delete: null,
    },
  },
  {
    url: "/regulator/predict-quota",
    label: "Prediksi Kuota AI",
    category: "Regulator",
    icon: "Brain",
    isRbacManaged: false,
    capabilities: {
      view: "Menjalankan proyeksi & simulasi batas kuota AI per kapal",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/regulator/verify",
    label: "Verifikasi Blockchain",
    category: "Regulator",
    icon: "Link2",
    isRbacManaged: false,
    capabilities: {
      view: "Memverifikasi catatan transaksi & blok ledger blockchain",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/owner",
    label: "Beranda Pemilik Kapal",
    category: "Pemilik",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan armada, kuota, dan tangkapan milik sendiri",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/owner/fleet",
    label: "Armada Kapal",
    category: "Pemilik",
    icon: "Ship",
    isRbacManaged: false,
    capabilities: {
      view: "Daftar kapal, spesifikasi & sisa kuota milik sendiri",
      create: "Mendaftarkan kapal baru milik sendiri",
      edit: "Memperbarui data kapal & menugaskan nahkoda",
      delete: "Menghapus kapal dari armada sendiri",
    },
  },
  {
    url: "/owner/captains",
    label: "Nahkoda Armada",
    category: "Pemilik",
    icon: "Anchor",
    isRbacManaged: false,
    capabilities: {
      view: "Daftar & penugasan nahkoda khusus di kapal milik sendiri",
      create: "Menambahkan akun/profil nahkoda armada sendiri",
      edit: "Memperbarui data & lisensi nahkoda armada",
      delete: "Menghapus nahkoda armada",
    },
  },
  {
    url: "/owner/catches",
    label: "Laporan Tangkapan Pemilik",
    category: "Pemilik",
    icon: "ClipboardList",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat log laporan tangkapan & tagihan PNBP armada sendiri",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/captain",
    label: "Beranda Nahkoda",
    category: "Nahkoda",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat status kuota kapal tugas & aktivitas melaut",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/captain/catches",
    label: "Riwayat Tangkapan Nahkoda",
    category: "Nahkoda",
    icon: "ClipboardList",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat riwayat laporan tangkapan kapal yang dipimpin",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/captain/ship",
    label: "Kapal Saya",
    category: "Nahkoda",
    icon: "Ship",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat spesifikasi teknis, kuota, & status kapal tugas",
      create: null,
      edit: null,
      delete: null,
    },
  },
];

export const REGISTERED_MENU_ROUTES: readonly RegisteredMenuRoute[] = [
  ...RBAC_MODULES.flatMap((mod) =>
    mod.routes.map((routeUrl) => ({
      url: routeUrl,
      label: `${mod.label} (${routeUrl.startsWith("/staff") ? "Staf" : routeUrl.startsWith("/regulator") ? "Regulator" : "Admin"})`,
      category: "Modul RBAC" as const,
      icon: mod.icon,
      isRbacManaged: true,
    })),
  ),
  ...FIXED_ROLE_ROUTES,
];
