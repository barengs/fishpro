import { AuthOceanArt2D } from "../AuthOceanArt2D";

interface AuthPanelSectionProps {
  currentView: "masuk" | "daftar" | "lupa";
  onNavigateTo: (path: string) => void;
}

export function AuthPanelSection({ currentView, onNavigateTo }: AuthPanelSectionProps) {
  return (
    <aside
      className="panel"
      id="panel"
      aria-label="Tentang FishPro"
    >
      <AuthOceanArt2D currentView={currentView} />

      <div className={`copy ${currentView === "masuk" ? "" : "off"}`} id="copy-masuk">
        <p className="quote">Timbangan, armada, dan izin kapal dalam satu sistem.</p>
        <p className="sub">
          Catat bongkar muat dari pelabuhan dan pantau izin kapal.
        </p>
      </div>

      <div className={`copy ${currentView === "daftar" ? "" : "off"}`} id="copy-daftar">
        <p className="quote">Akun aktif setelah pendaftaran selesai.</p>
        <p className="sub">
          Lengkapi data kapal saat mendaftar agar siap dipakai di pelabuhan. Sudah punya akun?
        </p>
        <button className="btn-ghost" type="button" onClick={() => onNavigateTo("/login")}>
          Masuk
        </button>
      </div>

      <div className={`copy ${currentView === "lupa" ? "" : "off"}`} id="copy-lupa">
        <p className="quote">Atur ulang kata sandi Anda.</p>
        <p className="sub">
          Tautan pemulihan hanya berlaku sementara demi keamanan akun.
        </p>
        <button className="btn-ghost" type="button" onClick={() => onNavigateTo("/login")}>
          Kembali ke halaman masuk
        </button>
      </div>
    </aside>
  );
}
