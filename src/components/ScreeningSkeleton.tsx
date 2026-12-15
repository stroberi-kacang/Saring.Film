import React from 'react';

interface ScreeningSkeletonProps {
  queryTitle: string;
}

export const ScreeningSkeleton: React.FC<ScreeningSkeletonProps> = ({ queryTitle }) => {
  return (
    <section aria-busy="true" aria-label="Memindai sumber kredibel" className="space-y-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              Menelusuri sumber kredibel untuk &ldquo;{queryTitle}&rdquo;...
            </p>
            <p className="text-xs text-slate-500">
              Memeriksa BBFC, Wikipedia, Wikidata, serta rating IMDb, Letterboxd, Rotten Tomatoes, TMDb, dan Metacritic secara langsung.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
            Memindai web langsung
          </span>
        </div>

        <div className="mt-6 space-y-3 animate-pulse">
          <div className="h-7 w-2/3 rounded-md bg-slate-200/70" />
          <div className="h-4 w-1/2 rounded-md bg-slate-100" />
          <div className="h-4 w-5/6 rounded-md bg-slate-100" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5 animate-pulse">
        {['IMDb', 'Letterboxd', 'Rotten Tomatoes', 'TMDb', 'Metacritic'].map((platform) => (
          <div key={platform} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-md bg-slate-200/70" />
              <div className="h-4 w-20 rounded bg-slate-200/70" />
            </div>
            <div className="my-4 h-7 w-16 rounded bg-slate-200/70" />
            <div className="h-1.5 w-full rounded-full bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-4 animate-pulse">
        {['Sexual Content', 'Nudity', 'Sexual Violence', 'LGBTQ+'].map((label) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="h-5 w-32 rounded bg-slate-200/70" />
              <div className="h-6 w-20 rounded bg-slate-100" />
            </div>
            <div className="mt-4 space-y-2.5">
              <div className="h-3.5 w-full rounded bg-slate-100" />
              <div className="h-3.5 w-5/6 rounded bg-slate-100" />
              <div className="h-3.5 w-4/6 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
