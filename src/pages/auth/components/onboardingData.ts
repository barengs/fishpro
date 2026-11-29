import {
  Anchor,
  BarChart3,
  Building2,
  Cpu,
  Link2,
  ShieldCheck,
  Zap,
} from "lucide-react";

export interface PillarCard {
  id: string;
  category: string;
  title: string;
  desc: string;
  badge: string;
  gradient: string;
  accentColor: string;
  icon: typeof ShieldCheck;
  metric: string;
  metricLabel: string;
}

export const pillarCards: PillarCard[] = [
  {
    id: "iot",
    category: "Dermaga Pelabuhan",
    title: "Timbangan Digital Pelabuhan",
    desc: "Setiap kali ikan ditimbang saat bongkar muat, angka berat masuk ke FishPro tanpa rekap kertas.",
    badge: "IoT Dermaga",
    gradient: "from-blue-600 to-indigo-700",
    accentColor: "#1A56DB",
    icon: Cpu,
    metric: "0.2 detik",
    metricLabel: "Waktu pencatatan",
  },
  {
    id: "blockchain",
    category: "Keamanan Data",
    title: "Data Anti-Ubah",
    desc: "Setiap laporan timbangan dikunci dengan blockchain agar angka berat dan tanggalnya tidak bisa diubah sepihak.",
    badge: "Blockchain",
    gradient: "from-emerald-600 to-teal-700",
    accentColor: "#059669",
    icon: Link2,
    metric: "100%",
    metricLabel: "Anti-manipulasi",
  },
  {
    id: "ai-quota",
    category: "Kuota Kapal",
    title: "Rekomendasi Kuota Kapal",
    desc: "Perhitungan kuota membaca riwayat tangkapan sebelumnya agar batas tangkap tetap aman.",
    badge: "Prediksi AI",
    gradient: "from-purple-600 to-fuchsia-700",
    accentColor: "#7C3AED",
    icon: BarChart3,
    metric: "94.5%",
    metricLabel: "Akurasi model",
  },
  {
    id: "pnbp",
    category: "Tagihan PNBP",
    title: "Hitung PNBP Otomatis",
    desc: "Tarif PNBP dihitung dari berat ikan dan GT kapal sesuai aturan KKP.",
    badge: "PNBP",
    gradient: "from-amber-500 to-orange-600",
    accentColor: "#D97706",
    icon: Zap,
    metric: "Otomatis",
    metricLabel: "Dari berat timbangan",
  },
  {
    id: "fleet",
    category: "Manajemen Armada",
    title: "Kelola Kapal & Nahkoda",
    desc: "Pantau sisa kuota tangkap, masa berlaku izin berlayar, dan riwayat bongkar muat armada.",
    badge: "Armada Kapal",
    gradient: "from-cyan-600 to-blue-700",
    accentColor: "#0891B2",
    icon: Anchor,
    metric: "1.280+",
    metricLabel: "Kapal aktif",
  },
];

export const roleCards = [
  {
    role: "Nahkoda",
    slug: "captain",
    title: "Nahkoda",
    subtitle: "Untuk Nahkoda & Awak Kapal",
    summary:
      "Cek sisa kuota tangkap tahun ini, lihat bukti timbangan pelabuhan, dan pastikan izin berlayar kapal masih aktif dari ponsel.",
    icon: Anchor,
    tag: "Di Laut",
    features: [
      "Pantau sisa kuota tangkap kapal",
      "Lihat rincian hasil timbangan tiap selesai bongkar muat",
      "Cek nomor izin dan masa berlaku dokumen kapal",
    ],
  },
  {
    role: "Pemilik",
    slug: "owner",
    title: "Pemilik Kapal",
    subtitle: "Untuk Pengusaha & Pengelola Armada",
    summary:
      "Pantau pergerakan armada, atur nahkoda yang bertugas, dan cek perkiraan tagihan PNBP sebelum kapal bersandar.",
    icon: Building2,
    tag: "Usaha Kapal",
    features: [
      "Pantau kapal yang sedang melaut maupun bersandar",
      "Lihat perkiraan tagihan PNBP sebelum pelunasan",
      "Atur penugasan nahkoda untuk tiap kapal",
    ],
  },
  {
    role: "Pengawas",
    slug: "regulator",
    title: "Pengawas Perikanan",
    subtitle: "Untuk Syahbandar & Dinas Kelautan",
    summary:
      "Awasi kepatuhan kuota kapal di pelabuhan, periksa hasil timbangan di dermaga, dan cegah pelanggaran batas muatan.",
    icon: ShieldCheck,
    tag: "Pengawasan",
    features: [
      "Dapat peringatan saat kuota hampir habis",
      "Pantau berat ikan dari timbangan dermaga",
      "Cek keaslian laporan lewat verifikasi blockchain",
    ],
  },
];

export const onboardingFaqs = [
  {
    q: "Bagaimana alur penimbangan ikan di pelabuhan?",
    a: "Petugas menimbang ikan di timbangan digital pelabuhan. Angka beratnya masuk ke FishPro, lalu PNBP dan sisa kuota ikut menyesuaikan.",
  },
  {
    q: "Apakah data timbangan bisa diubah setelah masuk?",
    a: "Tidak. Data yang sudah masuk dikunci dengan blockchain. Bila ada salah input, petugas membuat catatan koreksi baru dengan waktu dan nama petugas.",
  },
  {
    q: "Bagaimana cara sistem memperkirakan kuota tangkapan?",
    a: "FishPro membaca riwayat tangkapan bulan-bulan sebelumnya bersama batas WPP untuk menyusun rekomendasi kuota tangkap.",
  },
  {
    q: "Bagaimana cara mendaftar akun FishPro?",
    a: "Klik Daftar, pilih peran Pemilik Kapal atau Nahkoda, lalu isi data kapal. Akun pengawas dan petugas pelabuhan dibuat oleh administrator dinas.",
  },
];
