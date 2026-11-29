import { lazy, Suspense } from "react";

const AuthOceanScene = lazy(() =>
  import("../AuthOceanScene").then((m) => ({ default: m.AuthOceanScene })),
);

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
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 1,
              pointerEvents: "none",
              background:
                "linear-gradient(180deg, #091a3e 0%, #173a7a 46%, #1f4f94 64%, #0b2452 100%)",
            }}
          />
        }
      >
        <AuthOceanScene currentView={currentView} />
      </Suspense>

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
