import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Film, Loader2, Search, ShieldCheck } from 'lucide-react';
import { AdvisoryReport } from './components/AdvisoryReport';
import { EditorialSections } from './components/EditorialSections';
import { HistorySection } from './components/HistorySection';
import { ScreeningSkeleton } from './components/ScreeningSkeleton';
import { MobileBottomNav, TopBar } from './components/TopBar';
import type { ChildAgeProfile, MovieAdvisoryReport } from './types/advisory';

const HISTORY_STORAGE_KEY = 'saringfilm_history_v1';
const HERO_IMAGE_PATH = '/src/assets/images/family_cinema_screening_1795418733536.jpg';

const AGE_PROFILES: { id: ChildAgeProfile; label: string }[] = [
  { id: 'all_minors', label: 'Semua Usia Anak' },
  { id: 'under_7', label: 'Balita (< 7 th)' },
  { id: 'age_7_12', label: 'Anak (7–12 th)' },
  { id: 'age_13_16', label: 'Remaja (13–16 th)' },
];

const QUICK_EXAMPLES: { title: string; year: string }[] = [
  { title: 'Inside Out 2', year: '2024' },
  { title: 'Lightyear', year: '2022' },
  { title: 'Oppenheimer', year: '2023' },
  { title: 'Titanic', year: '1997' },
];

export default function App() {
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [ageProfile, setAgeProfile] = useState<ChildAgeProfile>('all_minors');
  const [isLoading, setIsLoading] = useState(false);
  const [activeQueryLabel, setActiveQueryLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<MovieAdvisoryReport | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const [history, setHistory] = useState<MovieAdvisoryReport[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? (parsed as MovieAdvisoryReport[]) : [];
    } catch {
      return [];
    }
  });

  const titleInputRef = useRef<HTMLInputElement>(null);
  const reportAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const focusSearchInput = () => {
    titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 200);
  };

  const runMovieCheck = async (
    targetTitle: string,
    targetYear?: string,
    targetProfile: ChildAgeProfile = ageProfile
  ) => {
    const cleanTitle = targetTitle.trim();
    const cleanYear = targetYear?.trim() ?? '';

    if (!cleanTitle) {
      setErrorMessage('Masukkan judul film yang ingin diperiksa terlebih dahulu.');
      titleInputRef.current?.focus();
      return;
    }
    if (cleanYear && !/^\d{4}$/.test(cleanYear)) {
      setErrorMessage('Tahun rilis harus berupa 4 digit angka (contoh: 2024).');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);
    setActiveQueryLabel(cleanYear ? `${cleanTitle} (${cleanYear})` : cleanTitle);

    setTimeout(() => {
      reportAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);

    try {
      const res = await fetch('/api/check-movie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: cleanTitle,
          year: cleanYear || undefined,
          ageProfile: targetProfile,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Gagal memeriksa judul film.');
      }

      const report = data as MovieAdvisoryReport;
      setActiveReport(report);
      setHistory((prev) => {
        const deduped = prev.filter(
          (item) =>
            !(
              item.movieInfo.title.toLowerCase() === report.movieInfo.title.toLowerCase() &&
              item.movieInfo.releaseYear === report.movieInfo.releaseYear &&
              item.ageProfile === report.ageProfile
            )
        );
        return [report, ...deduped].slice(0, 30);
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan jaringan saat memeriksa film.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runMovieCheck(title, year, ageProfile);
  };

  const handleQuickExample = (exampleTitle: string, exampleYear: string) => {
    setTitle(exampleTitle);
    setYear(exampleYear);
    void runMovieCheck(exampleTitle, exampleYear, ageProfile);
  };

  const handleDisambiguation = (altTitle: string, altYear?: string) => {
    setTitle(altTitle);
    setYear(altYear ?? '');
    void runMovieCheck(altTitle, altYear, ageProfile);
  };

  const handleSelectHistory = (report: MovieAdvisoryReport) => {
    setActiveReport(report);
    setErrorMessage(null);
    setTitle(report.movieInfo.title);
    setYear(report.movieInfo.releaseYear);
    setAgeProfile(report.ageProfile);
    reportAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeReport?.id === id) {
      setActiveReport(null);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-0">
      <TopBar onFocusSearch={focusSearchInput} />

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:space-y-14 sm:px-6 sm:py-12">
        {/* Hero & Screening Console */}
        <section
          id="pemeriksa"
          className="scroll-mt-16 grid grid-cols-1 items-stretch gap-6 sm:gap-8 lg:grid-cols-12"
        >
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-500">
                Penyaring Kelayakan Tontonan Keluarga
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
                Periksa konten sensitif film sebelum diputar bersama anak
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:mt-3 sm:text-base">
                Menelusuri sumber panduan orang tua kredibel di internet untuk mendeteksi{' '}
                <strong className="font-semibold text-slate-900">Sexual Content</strong>,{' '}
                <strong className="font-semibold text-slate-900">Nudity</strong>,{' '}
                <strong className="font-semibold text-slate-900">Sexual Violence</strong>, dan{' '}
                <strong className="font-semibold text-slate-900">LGBTQ+</strong> secara faktual sebelum Anda menekan tombol putar.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4 sm:mt-7 sm:space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-9">
                  <label
                    htmlFor="movie-title-input"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Judul Film
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      ref={titleInputRef}
                      id="movie-title-input"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Contoh: Inside Out 2, Oppenheimer..."
                      maxLength={200}
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="movie-year-input"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Tahun (Opsional)
                  </label>
                  <input
                    id="movie-year-input"
                    type="text"
                    inputMode="numeric"
                    value={year}
                    onChange={(e) => setYear(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
                    placeholder="2024"
                    maxLength={4}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Profil Penonton Anak di Rumah
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 sm:flex sm:flex-wrap">
                  {AGE_PROFILES.map((profile) => (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => setAgeProfile(profile.id)}
                      className={`min-h-[44px] sm:min-h-[36px] flex-1 rounded-md px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        ageProfile === profile.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {profile.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex min-h-[48px] sm:min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Menelusuri Sumber...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Periksa Kelayakan Film</span>
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>Uji cepat:</span>
                  {QUICK_EXAMPLES.map((ex) => (
                    <button
                      key={ex.title}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleQuickExample(ex.title, ex.year)}
                      className="inline-flex min-h-[36px] items-center px-1 font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-slate-900 hover:decoration-slate-900 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      {ex.title}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>

          {/* Right Column Editorial Media Frame */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 lg:col-span-5 min-h-[190px] sm:min-h-[240px]">
            {!imageFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Suasana ruang keluarga yang nyaman saat bersiap menonton film bersama anak"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[190px] sm:min-h-[240px] flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-6 text-center text-slate-200">
                <Film className="h-10 w-10 text-slate-400" aria-hidden="true" />
                <p className="mt-3 font-display text-base font-semibold">
                  Perlindungan Tontonan Keluarga
                </p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
            <div className="relative flex h-full min-h-[190px] sm:min-h-[240px] flex-col justify-end p-5 sm:p-6 text-white">
              <p className="font-mono text-[11px] sm:text-xs text-slate-300 tabular-nums">
                BBFC Official · Wikidata MPA/FSK · Wikipedia · IMDb Index
              </p>
              <p className="mt-1.5 sm:mt-2 font-display text-base sm:text-lg font-semibold leading-snug text-white">
                Verifikasi lintas basis data sebelum menonton agar momen keluarga tetap aman untuk anak di bawah umur.
              </p>
            </div>
          </div>
        </section>

        {/* Results / Loading / Error Area */}
        <div ref={reportAnchorRef} className="scroll-mt-20 space-y-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Pemeriksaan tidak dapat diselesaikan</p>
                  <p className="mt-0.5 text-red-800">{errorMessage}</p>
                </div>
              </div>
              {title.trim() && (
                <button
                  type="button"
                  onClick={() => void runMovieCheck(title, year, ageProfile)}
                  className="self-start rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap shrink-0 sm:self-center"
                >
                  Coba Lagi
                </button>
              )}
            </div>
          )}

          {isLoading && <ScreeningSkeleton queryTitle={activeQueryLabel} />}

          {!isLoading && activeReport && (
            <AdvisoryReport
              report={activeReport}
              onSelectDisambiguation={handleDisambiguation}
            />
          )}
        </div>

        {/* Local Screening History */}
        <HistorySection
          history={history}
          activeReportId={activeReport?.id}
          onSelectReport={handleSelectHistory}
          onDeleteReport={handleDeleteHistory}
          onClearHistory={handleClearHistory}
        />

        {/* Credible Sources & Age Matrix */}
        <EditorialSections />
      </main>

      <footer className="mt-12 sm:mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="font-medium text-slate-700">
            SaringFilm — Pemeriksa Kelayakan Konten Film Keluarga
          </span>
          <span>
            Verifikasi langsung melalui penelusuran web ke basis data panduan orang tua dan lembaga klasifikasi resmi.
          </span>
        </div>
      </footer>

      <MobileBottomNav onFocusSearch={focusSearchInput} />
    </div>
  );
}
