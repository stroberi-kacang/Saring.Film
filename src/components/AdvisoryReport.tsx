import React from 'react';
import {
  ArrowUpRight,
  Clock,
  ExternalLink,
  Film,
  Globe,
  SearchCheck,
} from 'lucide-react';
import type {
  CategoryAssessment,
  ChildAgeProfile,
  MovieAdvisoryReport,
} from '../types/advisory';
import { MovieRatingsPanel } from './MovieRatingsPanel';
import { SeverityIndicator, getVerdictStyle } from './SeverityBadge';

interface AdvisoryReportProps {
  report: MovieAdvisoryReport;
  onSelectDisambiguation: (title: string, year?: string) => void;
}

const AGE_PROFILE_LABELS: Record<ChildAgeProfile, string> = {
  under_7: 'Balita (< 7 tahun)',
  age_7_12: 'Anak (7–12 tahun)',
  age_13_16: 'Remaja (13–16 tahun)',
  all_minors: 'Keluarga dengan Anak di Bawah Umur',
};

interface CategoryCardProps {
  title: string;
  subtitle: string;
  assessment: CategoryAssessment;
}

const CategoryCard: React.FC<CategoryCardProps> = ({
  title,
  subtitle,
  assessment,
}) => {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          </div>
          <SeverityIndicator severity={assessment.severity} />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">
          {assessment.summary}
        </p>

        {assessment.details.length > 0 && (
          <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
            {assessment.details.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span
                  className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {assessment.contextNote && (
        <div className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Konteks: </span>
          {assessment.contextNote}
        </div>
      )}
    </article>
  );
};

export const AdvisoryReport: React.FC<AdvisoryReportProps> = ({
  report,
  onSelectDisambiguation,
}) => {
  const [posterFailed, setPosterFailed] = React.useState(false);

  React.useEffect(() => {
    setPosterFailed(false);
  }, [report.id, report.movieInfo.posterUrl]);

  const verdictStyle = getVerdictStyle(report.familyVerdict.verdictCode);
  const VerdictIcon = verdictStyle.Icon;

  const metaParts: string[] = [];
  if (report.movieInfo.releaseYear) metaParts.push(report.movieInfo.releaseYear);
  if (report.movieInfo.ageRating) metaParts.push(`Klasifikasi: ${report.movieInfo.ageRating}`);
  if (report.movieInfo.genres.length > 0) metaParts.push(report.movieInfo.genres.join(', '));
  if (report.movieInfo.runtime) metaParts.push(report.movieInfo.runtime);
  if (report.movieInfo.director && report.movieInfo.director !== 'Tidak diketahui') {
    metaParts.push(`Sutradara: ${report.movieInfo.director}`);
  }

  return (
    <section
      aria-label="Hasil Pemeriksaan Konten Film"
      className="space-y-6 sm:space-y-8"
    >
      {/* Disambiguation bar if alternative films exist */}
      {report.otherPossibleMatches.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
          <span className="text-slate-600">
            Menampilkan hasil untuk <strong className="text-slate-900">{report.movieInfo.title}</strong>
            {report.movieInfo.releaseYear ? ` (${report.movieInfo.releaseYear})` : ''}. Apakah maksud Anda judul lain?
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {report.otherPossibleMatches.map((opt, idx) => (
              <button
                key={`${opt.title}-${idx}`}
                type="button"
                onClick={() => onSelectDisambiguation(opt.title, opt.year || undefined)}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                {opt.title} {opt.year ? `(${opt.year})` : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Verdict & Movie Summary */}
      <div className={`rounded-xl border p-5 sm:p-8 ${verdictStyle.container}`}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
          <div className="flex min-w-0 max-w-3xl items-start gap-4 sm:gap-5">
            {report.movieInfo.posterUrl && !posterFailed && (
              <div className="hidden sm:block w-24 shrink-0 overflow-hidden rounded-lg border border-slate-900/10 bg-slate-100">
                <img
                  src={report.movieInfo.posterUrl}
                  alt={`Poster film ${report.movieInfo.title}`}
                  referrerPolicy="no-referrer"
                  onError={() => setPosterFailed(true)}
                  className="aspect-[2/3] w-full object-cover"
                />
              </div>
            )}
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
                <div className="flex items-center gap-2">
                  <VerdictIcon className={`h-5 w-5 shrink-0 ${verdictStyle.titleColor}`} aria-hidden="true" />
                  <span className={verdictStyle.titleColor}>{report.familyVerdict.label}</span>
                </div>
                <span aria-hidden="true" className="hidden sm:inline text-slate-400">·</span>
                <span className="text-xs font-normal text-slate-600">
                  Profil: {AGE_PROFILE_LABELS[report.ageProfile]}
                </span>
              </div>

              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance break-words">
                {report.movieInfo.title}
                {report.movieInfo.originalTitle &&
                  report.movieInfo.originalTitle.toLowerCase() !==
                    report.movieInfo.title.toLowerCase() && (
                    <span className="ml-2 text-lg font-medium text-slate-500">
                      ({report.movieInfo.originalTitle})
                    </span>
                  )}
              </h2>

              {metaParts.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-600 tabular-nums">
                  {metaParts.map((part, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <span aria-hidden="true" className="text-slate-400">·</span>}
                      <span>{part}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}

              {report.familyVerdict.headline && (
                <p className={`pt-1 text-sm sm:text-base font-medium leading-relaxed ${verdictStyle.subColor}`}>
                  {report.familyVerdict.headline}
                </p>
              )}

              {report.familyVerdict.recommendation && (
                <p className="text-sm leading-relaxed text-slate-700">
                  {report.familyVerdict.recommendation}
                </p>
              )}

              {report.movieInfo.synopsis && (
                <p className="border-t border-slate-900/10 pt-3 text-sm leading-relaxed text-slate-600">
                  <span className="font-medium text-slate-800">Sinopsis singkat: </span>
                  {report.movieInfo.synopsis}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-slate-200/80 rounded-lg border border-slate-900/10 bg-white/80 text-xs text-slate-600 lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:gap-2 lg:divide-x-0 lg:p-4">
            <div className="flex flex-col gap-0.5 p-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-0">
              <span className="text-[11px] sm:text-xs">Tautan</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {report.crawledSources.length} sumber
              </span>
            </div>
            <div className="flex flex-col gap-0.5 p-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-0">
              <span className="text-[11px] sm:text-xs">Basis Data</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {report.sourceBreakdown.length} indeks
              </span>
            </div>
            <div className="flex flex-col gap-0.5 p-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:border-t lg:border-slate-200/80 lg:p-0 lg:pt-2">
              <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs">
                <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>Waktu</span>
              </span>
              <span className="font-mono text-slate-800 tabular-nums">
                {new Date(report.checkedAt).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5-Platform Ratings Showcase */}
      <MovieRatingsPanel
        ratings={report.ratings}
        movieTitle={report.movieInfo.title}
      />

      {/* 4 Core Categories */}
      <div>
        <div className="mb-3 sm:mb-4 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Rincian Empat Kategori Sensitif
          </h3>
          <span className="text-xs text-slate-500">
            Hasil sintesis lintas sumber panduan orang tua
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-4">
          <CategoryCard
            title="Sexual Content"
            subtitle="Adegan intim, dialog dewasa, dan muatan seksual"
            assessment={report.categories.sexualContent}
          />
          <CategoryCard
            title="Nudity"
            subtitle="Ketelanjangan parsial, penuh, atau tampilan eksplisit"
            assessment={report.categories.nudity}
          />
          <CategoryCard
            title="Sexual Violence"
            subtitle="Kekerasan seksual, pelecehan, atau pemaksaan"
            assessment={report.categories.sexualViolence}
          />
          <CategoryCard
            title="LGBTQ+"
            subtitle="Tema, karakter, hubungan, atau referensi LGBTQ+"
            assessment={
              report.categories.lgbtqContent ?? {
                severity: 'UNKNOWN',
                detected: false,
                summary:
                  'Riwayat ini diperiksa sebelum fitur deteksi LGBTQ+ ditambahkan. Periksa ulang judul film untuk memindai kategori ini.',
                details: [],
                contextNote: 'Data riwayat lama.',
              }
            }
          />
        </div>
      </div>

      {/* Source Comparison (Mobile Stack + Desktop Table) */}
      {report.sourceBreakdown.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3.5 sm:px-6 sm:py-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Perbandingan Temuan per Sumber Kredibel
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Ringkasan catatan dari basis data panduan orang tua dan lembaga klasifikasi film
            </p>
          </div>

          {/* Mobile Stack (< md) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {report.sourceBreakdown.map((src, idx) => (
              <div key={`m-${src.sourceName}-${idx}`} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{src.sourceName}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {src.credibilityType}
                      {src.domain ? ` · ${src.domain}` : ''}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                    {src.ratingLabel}
                  </span>
                </div>

                <dl className="space-y-2 border-t border-slate-100 pt-2.5 text-xs">
                  <div>
                    <dt className="font-semibold text-slate-700">Sexual Content</dt>
                    <dd className="mt-0.5 leading-relaxed text-slate-600">{src.sexualContentNote}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-700">Nudity</dt>
                    <dd className="mt-0.5 leading-relaxed text-slate-600">{src.nudityNote}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-700">Sexual Violence</dt>
                    <dd className="mt-0.5 leading-relaxed text-slate-600">{src.sexualViolenceNote}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-700">LGBTQ+</dt>
                    <dd className="mt-0.5 leading-relaxed text-slate-600">
                      {src.lgbtqNote ?? 'Tidak tercatat pada pemeriksaan sebelumnya.'}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Sumber</th>
                  <th className="px-4 py-3">Rating / Skor</th>
                  <th className="px-4 py-3">Sexual Content</th>
                  <th className="px-4 py-3">Nudity</th>
                  <th className="px-4 py-3">Sexual Violence</th>
                  <th className="px-6 py-3">LGBTQ+</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {report.sourceBreakdown.map((src, idx) => (
                  <tr key={`${src.sourceName}-${idx}`} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5 align-top">
                      <div className="font-semibold text-slate-900">{src.sourceName}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {src.credibilityType}
                        {src.domain ? ` · ${src.domain}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {src.ratingLabel}
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs leading-relaxed text-slate-600">
                      {src.sexualContentNote}
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs leading-relaxed text-slate-600">
                      {src.nudityNote}
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs leading-relaxed text-slate-600">
                      {src.sexualViolenceNote}
                    </td>
                    <td className="px-6 py-3.5 align-top text-xs leading-relaxed text-slate-600">
                      {src.lgbtqNote ?? 'Tidak tercatat pada pemeriksaan sebelumnya.'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Crawled Web Sources & Verification Queries */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Tautan Sumber yang Dipindai ({report.crawledSources.length})
              </h3>
            </div>
            <span className="text-xs text-slate-500">Ketuk untuk verifikasi</span>
          </div>

          {report.crawledSources.length === 0 ? (
            <p className="pt-4 text-sm text-slate-500">
              Tidak ada tautan eksternal langsung yang tercatat untuk kueri ini.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 pt-1">
              {report.crawledSources.map((link, idx) => (
                <li key={`${link.url}-${idx}`}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-h-[48px] items-center justify-between gap-4 rounded-md py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-900 group-hover:underline">
                        {link.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span className="truncate">{link.sourceLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate font-mono">{link.domain}</span>
                      </div>
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <SearchCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              Cek Cepat Panduan Komunitas
            </h3>
          </div>
          {report.quickVerifyLinks && report.quickVerifyLinks.length > 0 ? (
            <ul className="divide-y divide-slate-100 pt-1">
              {report.quickVerifyLinks.map((qLink, idx) => (
                <li key={`${qLink.url}-${idx}`}>
                  <a
                    href={qLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-h-[44px] items-center justify-between gap-3 py-2 text-xs sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    <span className="font-medium text-slate-800 group-hover:underline">
                      {qLink.sourceLabel}
                    </span>
                    <ExternalLink
                      className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-900"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pt-4 text-xs text-slate-500">
              Pencarian otomatis dijalankan untuk judul &ldquo;{report.queryTitle}&rdquo;.
            </p>
          )}
          <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
            <Film className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              Selalu periksa kesesuaian tahun rilis apabila judul film memiliki versi daur ulang (remake).
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
