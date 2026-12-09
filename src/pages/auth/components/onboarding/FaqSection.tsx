import { useEffect, useRef, useState } from "react";
import { usePageTransition } from "../../../../components/layout/usePageTransition";

export function FaqSection() {
  const { navigateWithTransition } = usePageTransition();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.16 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggleFaq = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section
      ref={sectionRef}
      className={`onboarding-section ${isRevealed ? "is-revealed" : ""}`}
      id="tanya"
      aria-labelledby="tanya-title"
    >
      <div className="onboarding-wrap faqs-layout">
        <div className="section-intro-clean">
          <h2 id="tanya-title">
            Pertanyaan umum
          </h2>
        </div>
        <div className="glass-panel faq-list-glass" id="faq">
          <div className={`faq-item ${openIndex === 0 ? "open" : ""}`}>
            <button
              type="button"
              className="faq-btn"
              aria-expanded={openIndex === 0}
              onClick={() => toggleFaq(0)}
            >
              Bagaimana alur penimbangan ikan di pelabuhan?
              <svg
                className="faq-chevron"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <div className="ans-grid">
              <div className="ans-inner">
                <p>
                  Petugas menimbang ikan di timbangan digital pelabuhan. Angka beratnya masuk ke
                  FishPro, lalu PNBP dan sisa kuota ikut menyesuaikan.
                </p>
              </div>
            </div>
          </div>

          <div className={`faq-item ${openIndex === 1 ? "open" : ""}`}>
            <button
              type="button"
              className="faq-btn"
              aria-expanded={openIndex === 1}
              onClick={() => toggleFaq(1)}
            >
              Apakah data timbangan bisa diubah setelah masuk?
              <svg
                className="faq-chevron"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <div className="ans-grid">
              <div className="ans-inner">
                <p>
                  Tidak. Data yang sudah masuk dikunci dengan blockchain. Bila ada salah input,
                  petugas membuat catatan koreksi baru dengan waktu dan nama petugas.
                </p>
              </div>
            </div>
          </div>

          <div className={`faq-item ${openIndex === 2 ? "open" : ""}`}>
            <button
              type="button"
              className="faq-btn"
              aria-expanded={openIndex === 2}
              onClick={() => toggleFaq(2)}
            >
              Bagaimana sisa kuota tangkap kapal diperbarui?
              <svg
                className="faq-chevron"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <div className="ans-grid">
              <div className="ans-inner">
                <p>
                  Kuota kapal berkurang otomatis sesuai berat ikan saat bongkar muat. Sisa kuota
                  tampil untuk nahkoda, pemilik kapal, dan pengawas.
                </p>
              </div>
            </div>
          </div>

          <div className={`faq-item ${openIndex === 3 ? "open" : ""}`}>
            <button
              type="button"
              className="faq-btn"
              aria-expanded={openIndex === 3}
              onClick={() => toggleFaq(3)}
            >
              Bagaimana cara mendaftar akun FishPro?
              <svg
                className="faq-chevron"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <div className="ans-grid">
              <div className="ans-inner">
                <p>
                  Klik Daftar, pilih peran Pemilik Kapal atau Nahkoda, lalu isi data kapal. Akun
                  pengawas dan petugas pelabuhan dibuat oleh administrator dinas.{" "}
                  <button
                    type="button"
                    className="role-link"
                    onClick={() => navigateWithTransition("/register")}
                  >
                    Daftar di sini
                  </button>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
