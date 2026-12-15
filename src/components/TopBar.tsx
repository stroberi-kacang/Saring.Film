import React from 'react';
import { BookOpen, Globe, History, Search } from 'lucide-react';

interface TopBarProps {
  onFocusSearch: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onFocusSearch }) => {
  return (
    <header className="md:sticky md:top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 md:gap-8 px-4 py-3 sm:px-6">
        <a
          href="#pemeriksa"
          className="flex flex-col shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900"
        >
          <span className="font-display text-lg font-bold leading-tight tracking-tight text-slate-900 whitespace-nowrap">
            SaringFilm
          </span>
          <span className="text-[11px] font-normal leading-tight text-slate-500 whitespace-nowrap">
            dibuat oleh: Apriadi Setiawan
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#pemeriksa"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Pemeriksa
          </a>
          <a
            href="#sumber-kredibel"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Sumber Kredibel
          </a>
          <a
            href="#riwayat"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Riwayat
          </a>
          <a
            href="#panduan-usia"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Panduan Usia
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onFocusSearch}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-slate-800 active:scale-[0.99] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Periksa Film</span>
          </button>
        </div>
      </div>
    </header>
  );
};

interface MobileBottomNavProps {
  onFocusSearch: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onFocusSearch }) => {
  return (
    <nav
      aria-label="Navigasi Cepat Seluler"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 items-center h-14">
        <button
          type="button"
          onClick={onFocusSearch}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-slate-900 active:bg-slate-100 transition-colors"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
            Periksa
          </span>
        </button>

        <a
          href="#riwayat"
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-slate-600 hover:text-slate-900 active:bg-slate-100 transition-colors"
        >
          <History className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
            Riwayat
          </span>
        </a>

        <a
          href="#sumber-kredibel"
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-slate-600 hover:text-slate-900 active:bg-slate-100 transition-colors"
        >
          <Globe className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
            Sumber
          </span>
        </a>

        <a
          href="#panduan-usia"
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-slate-600 hover:text-slate-900 active:bg-slate-100 transition-colors"
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
            Panduan
          </span>
        </a>
      </div>
    </nav>
  );
};
