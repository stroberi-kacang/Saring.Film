import React, { useMemo, useState } from 'react';
import { History, Search, Trash2 } from 'lucide-react';
import type { MovieAdvisoryReport, VerdictCode } from '../types/advisory';
import { SeverityIndicator } from './SeverityBadge';

interface HistorySectionProps {
  history: MovieAdvisoryReport[];
  activeReportId?: string;
  onSelectReport: (report: MovieAdvisoryReport) => void;
  onDeleteReport: (id: string) => void;
  onClearHistory: () => void;
}

type FilterTab = 'ALL' | VerdictCode;

const VERDICT_LABEL: Record<VerdictCode, string> = {
  SAFE: 'Aman',
  CAUTION: 'Perlu Pengawasan',
  UNSAFE: 'Tidak Disarankan',
  UNKNOWN: 'Belum Terverifikasi',
};

const VERDICT_TEXT_CLASS: Record<VerdictCode, string> = {
  SAFE: 'text-emerald-700',
  CAUTION: 'text-amber-700',
  UNSAFE: 'text-red-700',
  UNKNOWN: 'text-slate-600',
};

export const HistorySection: React.FC<HistorySectionProps> = ({
  history,
  activeReportId,
  onSelectReport,
  onDeleteReport,
  onClearHistory,
}) => {
  const [filterTab, setFilterTab] = useState<FilterTab>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (filterTab !== 'ALL' && item.familyVerdict.verdictCode !== filterTab) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          item.movieInfo.title.toLowerCase().includes(q) ||
          item.queryTitle.toLowerCase().includes(q) ||
          item.movieInfo.releaseYear.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [history, filterTab, searchTerm]);

  return (
    <section id="riwayat" className="scroll-mt-20 space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
            Riwayat Pemeriksaan Film
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Daftar film yang pernah Anda periksa disimpan secara lokal di peramban untuk akses cepat sebelum menonton.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hapus Semua Riwayat</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <History className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-900">
            Belum ada riwayat pemeriksaan film
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Film yang Anda periksa di panel atas akan otomatis tersimpan di sini beserta status Sexual Content, Nudity, Sexual Violence, dan LGBTQ+.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 sm:flex sm:flex-wrap sm:items-center">
              {(
                [
                  { id: 'ALL', label: 'Semua' },
                  { id: 'SAFE', label: 'Aman' },
                  { id: 'CAUTION', label: 'Waspada' },
                  { id: 'UNSAFE', label: 'Tidak Disarankan' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`min-h-[40px] sm:min-h-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filterTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 sm:h-3.5 sm:w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari di riwayat..."
                aria-label="Cari film di riwayat"
                className="min-h-[44px] sm:min-h-0 w-full rounded-lg border border-slate-200 bg-slate-50 py-2 sm:py-1.5 pl-9 sm:pl-8 pr-3 text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tidak ada film yang cocok dengan filter saat ini.
            </div>
          ) : (
            <>
              {/* Mobile Card List (< md) */}
              <div className="divide-y divide-slate-200 md:hidden">
                {filtered.map((item) => {
                  const isActive = item.id === activeReportId;
                  return (
                    <div
                      key={`m-${item.id}`}
                      className={`p-4 transition-colors ${isActive ? 'bg-slate-50' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectReport(item)}
                          className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                        >
                          <div className="text-sm font-bold text-slate-900">
                            {item.movieInfo.title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                            {item.movieInfo.releaseYear || 'Tahun tidak tercatat'} ·{' '}
                            {item.movieInfo.ageRating}
                          </div>
                          <div
                            className={`mt-1 text-xs font-semibold ${
                              VERDICT_TEXT_CLASS[item.familyVerdict.verdictCode]
                            }`}
                          >
                            {VERDICT_LABEL[item.familyVerdict.verdictCode]}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteReport(item.id)}
                          aria-label={`Hapus ${item.movieInfo.title} dari riwayat`}
                          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
                        <div>
                          <div className="mb-1 text-[11px] font-medium text-slate-500">
                            Sexual Content
                          </div>
                          <SeverityIndicator severity={item.categories.sexualContent.severity} />
                        </div>
                        <div>
                          <div className="mb-1 text-[11px] font-medium text-slate-500">
                            Nudity
                          </div>
                          <SeverityIndicator severity={item.categories.nudity.severity} />
                        </div>
                        <div>
                          <div className="mb-1 text-[11px] font-medium text-slate-500">
                            Sex. Violence
                          </div>
                          <SeverityIndicator severity={item.categories.sexualViolence.severity} />
                        </div>
                        <div>
                          <div className="mb-1 text-[11px] font-medium text-slate-500">
                            LGBTQ+
                          </div>
                          <SeverityIndicator
                            severity={item.categories.lgbtqContent?.severity ?? 'UNKNOWN'}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectReport(item)}
                        className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Lihat Detail Laporan
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="px-5 py-3">Judul Film</th>
                      <th className="px-4 py-3">Keputusan Keluarga</th>
                      <th className="px-4 py-3">Sexual Content</th>
                      <th className="px-4 py-3">Nudity</th>
                      <th className="px-4 py-3">Sexual Violence</th>
                      <th className="px-4 py-3">LGBTQ+</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filtered.map((item) => {
                      const isActive = item.id === activeReportId;
                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${
                            isActive ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => onSelectReport(item)}
                              className="text-left font-semibold text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                            >
                              {item.movieInfo.title}
                            </button>
                            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                              {item.movieInfo.releaseYear || 'Tahun tidak tercatat'} ·{' '}
                              {item.movieInfo.ageRating}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`text-xs font-semibold ${
                                VERDICT_TEXT_CLASS[item.familyVerdict.verdictCode]
                              }`}
                            >
                              {VERDICT_LABEL[item.familyVerdict.verdictCode]}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <SeverityIndicator severity={item.categories.sexualContent.severity} />
                          </td>
                          <td className="px-4 py-3.5">
                            <SeverityIndicator severity={item.categories.nudity.severity} />
                          </td>
                          <td className="px-4 py-3.5">
                            <SeverityIndicator severity={item.categories.sexualViolence.severity} />
                          </td>
                          <td className="px-4 py-3.5">
                            <SeverityIndicator
                              severity={item.categories.lgbtqContent?.severity ?? 'UNKNOWN'}
                            />
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onSelectReport(item)}
                                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
                              >
                                Lihat Detail
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteReport(item.id)}
                                aria-label={`Hapus ${item.movieInfo.title} dari riwayat`}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};
