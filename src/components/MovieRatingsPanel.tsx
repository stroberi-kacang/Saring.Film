import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { PlatformRating, PlatformRatingId } from '../types/advisory';

interface MovieRatingsPanelProps {
  ratings?: PlatformRating[];
  movieTitle: string;
}

const PlatformEmblem: React.FC<{ id: PlatformRatingId; percent: number | null }> = ({
  id,
  percent,
}) => {
  switch (id) {
    case 'imdb':
      return (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-400/15 text-amber-600"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
            <path d="M12 2.4l2.83 5.74 6.34.92-4.58 4.47 1.08 6.31L12 16.86l-5.67 2.98 1.08-6.31L2.83 9.06l6.34-.92L12 2.4z" />
          </svg>
        </span>
      );
    case 'letterboxd':
      return (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 px-1"
          aria-hidden="true"
        >
          <svg viewBox="0 0 30 12" className="h-2.5 w-5">
            <circle cx="6" cy="6" r="4.2" fill="#FF8000" />
            <circle cx="15" cy="6" r="4.2" fill="#00E054" />
            <circle cx="24" cy="6" r="4.2" fill="#40BCF4" />
          </svg>
        </span>
      );
    case 'rotten_tomatoes': {
      const isFresh = percent === null || percent >= 60;
      return (
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
            isFresh ? 'bg-rose-500/10 text-rose-600' : 'bg-lime-600/10 text-lime-700'
          }`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
            <path d="M12 5.2c1.1-1.3 2.5-2 4.1-2-.2 1.2-.8 2.1-1.7 2.7 1 .3 1.9.9 2.6 1.7-1.1.3-2.2.3-3.2 0-.6.9-1.1 1.1-1.8 1.1s-1.2-.2-1.8-1.1c-1 .3-2.1.3-3.2 0 .7-.8 1.6-1.4 2.6-1.7-.9-.6-1.5-1.5-1.7-2.7 1.6 0 3 .7 4.1 2z" />
            <circle cx="12" cy="14" r="6.8" />
          </svg>
        </span>
      );
    }
    case 'tmdb':
      return (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#032541] text-[#01B4E4]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4">
            <circle cx="12" cy="12" r="7.5" fill="none" stroke="#1E3A5F" strokeWidth="3" />
            <circle
              cx="12"
              cy="12"
              r="7.5"
              fill="none"
              stroke="#21D07A"
              strokeWidth="3"
              strokeDasharray="36 48"
              strokeLinecap="round"
              transform="rotate(-90 12 12)"
            />
          </svg>
        </span>
      );
    case 'metacritic':
      return (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 font-display text-xs font-extrabold text-amber-400"
          aria-hidden="true"
        >
          M
        </span>
      );
  }
};

const TmdbRadialGauge: React.FC<{ percent: number | null }> = ({ percent }) => {
  const safePct = percent ?? 0;
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePct / 100) * circumference;
  const strokeColor =
    percent === null
      ? '#CBD5E1'
      : safePct >= 70
        ? '#16A34A'
        : safePct >= 50
          ? '#D97706'
          : '#DC2626';

  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="3.5"
        />
        {percent !== null && (
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        )}
      </svg>
      <span className="absolute font-mono text-[11px] font-bold text-slate-900 tabular-nums">
        {percent !== null ? `${safePct}` : '—'}
      </span>
    </div>
  );
};

const MetacriticTile: React.FC<{ scoreText: string; percent: number | null }> = ({
  scoreText,
  percent,
}) => {
  const tileStyle =
    percent === null
      ? 'bg-slate-100 text-slate-500 border border-slate-200'
      : percent >= 61
        ? 'bg-emerald-600 text-white'
        : percent >= 40
          ? 'bg-amber-500 text-white'
          : 'bg-rose-600 text-white';

  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-mono text-lg font-bold tabular-nums ${tileStyle}`}
      aria-hidden="true"
    >
      {percent !== null ? scoreText : '—'}
    </div>
  );
};

function getBarColor(id: PlatformRatingId, percent: number | null): string {
  if (percent === null) return 'bg-slate-200';
  switch (id) {
    case 'imdb':
      return 'bg-amber-500';
    case 'letterboxd':
      return 'bg-emerald-500';
    case 'rotten_tomatoes':
      return percent >= 60 ? 'bg-rose-600' : 'bg-lime-600';
    case 'tmdb':
      return percent >= 70 ? 'bg-emerald-600' : percent >= 50 ? 'bg-amber-500' : 'bg-rose-600';
    case 'metacritic':
      return percent >= 61 ? 'bg-emerald-600' : percent >= 40 ? 'bg-amber-500' : 'bg-rose-600';
  }
}

export const MovieRatingsPanel: React.FC<MovieRatingsPanelProps> = ({
  ratings,
  movieTitle,
}) => {
  if (!ratings || ratings.length === 0) {
    return null;
  }

  const scored = ratings.filter(
    (r) => r.available && typeof r.normalizedPercent === 'number'
  );
  const consensusAverage =
    scored.length > 0
      ? Math.round(
          scored.reduce((sum, item) => sum + (item.normalizedPercent ?? 0), 0) /
            scored.length
        )
      : null;

  return (
    <section aria-label={`Penilaian film ${movieTitle}`}>
      <div className="mb-3 sm:mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Penilaian &amp; Rating Lintas Platform
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Skor kritikus dan penonton dari IMDb, Letterboxd, Rotten Tomatoes, TMDb, dan Metacritic
          </p>
        </div>
        {consensusAverage !== null && (
          <span className="font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap shrink-0">
            Konsensus {scored.length} sumber · Rata-rata {consensusAverage}/100
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
        {ratings.map((item) => {
          const fillWidth =
            item.available && item.normalizedPercent !== null
              ? `${Math.max(6, item.normalizedPercent)}%`
              : '0%';

          return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-[132px] flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 sm:p-5 transition-all duration-150 hover:border-slate-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {/* Top Platform Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <PlatformEmblem id={item.id} percent={item.normalizedPercent} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 group-hover:underline">
                      {item.name}
                    </div>
                    <div className="truncate font-mono text-[11px] text-slate-400">
                      {item.domain}
                    </div>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900"
                  aria-hidden="true"
                />
              </div>

              {/* Score Focal Display */}
              <div className="my-4">
                {item.id === 'tmdb' ? (
                  <div className="flex items-center gap-3">
                    <TmdbRadialGauge percent={item.normalizedPercent} />
                    <div className="min-w-0">
                      <div className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums leading-none">
                        {item.scoreText}
                      </div>
                      <div className="mt-1 text-xs font-medium text-slate-500">
                        {item.scaleText}
                      </div>
                    </div>
                  </div>
                ) : item.id === 'metacritic' ? (
                  <div className="flex items-center gap-3">
                    <MetacriticTile
                      scoreText={item.scoreText}
                      percent={item.normalizedPercent}
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-lg font-bold tracking-tight text-slate-900 tabular-nums leading-none">
                        {item.available ? `${item.scoreText} ${item.scaleText}` : 'N/A'}
                      </div>
                      <div className="mt-1 text-xs font-medium text-slate-500">
                        Metascore
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 tabular-nums leading-none">
                        {item.scoreText}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {item.scaleText}
                      </span>
                    </div>
                    <div
                      className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${getBarColor(
                          item.id,
                          item.normalizedPercent
                        )}`}
                        style={{ width: fillWidth }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Unboxed Metadata & Subscore */}
              <div className="space-y-1 border-t border-slate-100 pt-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 text-slate-600">
                  <span className="truncate font-medium text-slate-700">
                    {item.sentimentLabel ?? (item.available ? 'Tersedia' : 'Belum tersedia')}
                  </span>
                  {item.voteCountText && (
                    <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                      {item.voteCountText}
                    </span>
                  )}
                </div>

                {item.secondaryLabel && item.secondaryValue && (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{item.secondaryLabel}</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {item.secondaryValue}
                    </span>
                  </div>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
};
