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
 * Fitur-fitur operasional & data induk yang izinnya dikelola secara dinamis lewat pengaturan peran.
 * Awalan rute (/admin, /staff, /regulator) dipertahankan agar selaras dengan backend,
 * namun pencocokan izin memakai key fitur yang seragam agar tidak bentrok antar-peran.
 */
export const RBAC_MODULES: readonly RbacModuleDefinition[] = [
  {
    key: "scales",
    label: "Timbangan IoT",
    icon: "Scale",
    routes: ["/staff/scales", "/admin/scales", "/regulator/scales"],
    capabilities: {
      view: "Melihat berat hasil timbangan di dermaga secara langsung dan riwayat penimbangan",
      create: "Mencatat hasil timbang ke laporan tangkapan dan menguji alat timbangan",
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
      view: "Melihat seluruh riwayat tangkapan kapal, titik koordinat penangkapan, dan hitungan PNBP",
      create: "Membuat laporan tangkapan baru dan mengimpor data dari file CSV",
      edit: null,
      delete: "Menghapus catatan laporan tangkapan",
    },
  },
  {
    key: "ships",
    label: "Kapal",
    icon: "Ship",
    routes: ["/staff/ships", "/admin/ships"],
    capabilities: {
      view: "Melihat seluruh data kapal di sistem, rincian ukuran kapal, dan jatah kuota tahunan",
      create: "Mendaftarkan kapal baru secara bertahap",
      edit: "Mengubah data ukuran kapal, pemilik, dan pelabuhan pangkalan",
      delete: "Menghapus data kapal dari sistem",
    },
  },
  {
    key: "owners",
    label: "Pemilik Kapal",
    icon: "Building2",
    routes: ["/staff/owners", "/admin/owners"],
    capabilities: {
      view: "Melihat seluruh data pemilik kapal perorangan maupun perusahaan armada",
      create: "Menambahkan profil pemilik kapal baru",
      edit: "Memperbarui identitas, jenis usaha, dan kontak pemilik kapal",
      delete: "Menghapus data pemilik kapal",
    },
  },
  {
    key: "captains",
    label: "Nahkoda",
    icon: "Anchor",
    routes: ["/staff/captains", "/admin/captains"],
    capabilities: {
      view: "Melihat seluruh data nahkoda, nomor izin berlayar, dan penugasan kapal",
      create: "Menambahkan profil dan surat izin nahkoda baru",
      edit: "Memperbarui data surat izin dan pengalaman berlayar nahkoda",
      delete: "Menghapus data nahkoda",
    },
  },
  {
    key: "species",
    label: "Spesies Ikan",
    icon: "Fish",
    routes: ["/staff/species", "/admin/species"],
    capabilities: {
      view: "Melihat daftar jenis ikan tangkapan dan catatan sampel ikan",
      create: "Menambahkan jenis atau sampel ikan baru dan mengimpor file CSV",
      edit: "Memperbarui nama ilmiah, kelompok, dan keterangan jenis ikan",
      delete: "Menghapus data jenis atau sampel ikan",
    },
  },
  {
    key: "areas",
    label: "Wilayah (WPP)",
    icon: "MapPin",
    routes: ["/staff/areas", "/admin/areas"],
    capabilities: {
      view: "Melihat peta wilayah penangkapan ikan (WPPNRI) dan daftar zona perairan",
      create: "Menambahkan zona wilayah penangkapan baru dan mengimpor file CSV",
      edit: "Memperbarui kode, nama, dan keterangan zona wilayah penangkapan",
      delete: "Menghapus zona wilayah penangkapan",
    },
  },
];

/**
 * Rute halaman khusus yang terikat ke domain masing-masing peran (tidak disamaratakan).
 */
export const FIXED_ROLE_ROUTES: readonly RegisteredMenuRoute[] = [
  {
    url: "/admin",
    label: "Beranda Super Admin",
    category: "Admin",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan seluruh kapal, hasil tangkapan, kuota nasional, dan catatan aktivitas sistem",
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
      view: "Melihat pembagian kuota kapal, tarif PNBP, dan perkiraan kuota",
      create: "Menetapkan jatah kuota tahunan untuk setiap kapal",
      edit: "Menyesuaikan jatah kuota kapal dan pengaturan tarif PNBP",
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
      view: "Memeriksa catatan transaksi tangkapan digital dan status keaslian data",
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
      view: "Melihat daftar perangkat timbangan pintar di dermaga dan kode sambungannya",
      create: "Mendaftarkan perangkat timbangan dermaga baru",
      edit: "Memperbarui nama perangkat dan status aktifnya",
      delete: "Menghapus perangkat timbangan dari daftar",
    },
  },
  {
    url: "/admin/users",
    label: "Manajemen Pengguna",
    category: "Admin",
    icon: "Users",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar akun petugas, pengawas, pemilik kapal, dan nahkoda",
      create: "Mendaftarkan akun petugas, pemilik kapal, dan nahkoda baru",
      edit: "Mengaktifkan akun, mengubah profil, dan memperbarui data pengguna",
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
      view: "Melihat daftar peran pengguna, daftar menu, dan halaman yang boleh dibuka tiap peran",
      create: "Membuat peran baru, menambah menu, atau membuka akses halaman untuk peran",
      edit: "Mengubah keterangan peran, menu, dan izin akses halaman",
      delete: "Menghapus peran, menu, atau mencabut akses halaman dari peran",
    },
  },
  {
    url: "/staff",
    label: "Beranda Staf",
    category: "Staf",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan kerja harian petugas lapangan dan aktivitas penimbangan di dermaga",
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
      view: "Melihat halaman utama pengawas berisi ringkasan kepatuhan kuota nasional dan seluruh armada",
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
      view: "Memeriksa pemakaian kuota seluruh kapal dan riwayat pendaratan ikan",
      create: "Menetapkan batas kuota tahunan awal untuk kapal",
      edit: "Menyesuaikan kuota kapal secara manual saat audit",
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
      view: "Melihat perkiraan dan simulasi batas kuota penangkapan per kapal",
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
      view: "Memeriksa keaslian catatan transaksi tangkapan dan riwayat pencatatan digital",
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
      view: "Melihat halaman utama pemilik kapal berisi ringkasan armada, sisa kuota, dan tangkapan milik sendiri",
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
      view: "Melihat daftar kapal, rincian kapal, dan sisa kuota milik sendiri",
      create: "Mendaftarkan kapal baru milik sendiri",
      edit: "Memperbarui data kapal dan menugaskan nahkoda di kapal milik sendiri",
      delete: "Menghapus kapal dari daftar armada milik sendiri",
    },
  },
  {
    url: "/owner/captains",
    label: "Nahkoda Armada",
    category: "Pemilik",
    icon: "Anchor",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar dan penugasan nahkoda khusus pada kapal milik sendiri",
      create: "Menambahkan akun atau profil nahkoda untuk kapal milik sendiri",
      edit: "Memperbarui data dan surat izin nahkoda armada sendiri",
      delete: "Menghapus nahkoda dari daftar armada sendiri",
    },
  },
  {
    url: "/owner/catches",
    label: "Laporan Tangkapan Pemilik",
    category: "Pemilik",
    icon: "ClipboardList",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat riwayat hasil tangkapan dan tagihan PNBP untuk kapal milik sendiri",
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
      view: "Melihat halaman utama nahkoda berisi sisa kuota kapal yang dipimpin dan aktivitas melaut",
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
      view: "Melihat riwayat laporan hasil tangkapan dari kapal yang dipimpin",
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
      view: "Melihat data teknis, sisa kuota, dan status kapal yang sedang dipimpin",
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
      category: "Fitur Operasional" as const,
      icon: mod.icon,
      isRbacManaged: true,
    })),
  ),
  ...FIXED_ROLE_ROUTES,
];
