import React from 'react';

const CREDIBLE_SOURCES = [
  {
    name: 'BBFC (British Board of Film Classification)',
    domain: 'bbfc.co.uk',
    focus: 'Lembaga klasifikasi resmi Inggris yang menyediakan rating usia serta rincian resmi untuk unsur Sex, Nudity, dan Sexual Violence beserta intensitasnya.',
  },
  {
    name: 'Wikidata & Klasifikasi MPA / FSK / Aus',
    domain: 'wikidata.org',
    focus: 'Graf pengetahuan terstruktur yang memuat klasifikasi resmi lintas negara (MPA, FSK, Australian Classification) serta tag subjek/genre LGBTQ+.',
  },
  {
    name: 'Wikipedia (EN & ID)',
    domain: 'en.wikipedia.org · id.wikipedia.org',
    focus: 'Memindai ringkasan alur cerita, kategori film (termasuk kategori LGBTQ+), catatan sensor, serta alasan rating MPA resmi.',
  },
  {
    name: 'IMDb Suggestion & Parents Guide',
    domain: 'imdb.com',
    focus: 'Resolusi identitas film resmi (ID IMDb, tahun rilis, disambiguasi remake) serta tautan langsung menuju halaman IMDb Parents Guide.',
  },
  {
    name: 'Panduan Komunitas Eksternal',
    domain: 'commonsensemedia.org · kids-in-mind.com · doesthedogdie.com',
    focus: 'Disediakan sebagai tautan verifikasi cepat 1-klik untuk pemeriksaan tambahan berbasis komunitas orang tua.',
  },
  {
    name: 'Penilaian & Rating Film Lintas Platform',
    domain: 'imdb.com · letterboxd.com · rottentomatoes.com · themoviedb.org · metacritic.com',
    focus: 'Mengambil skor kritikus dan penonton secara langsung (Tomatometer, Popcornmeter, Metascore, skor komunitas Letterboxd, TMDb, dan IMDb).',
  },
];

const AGE_MATRIX = [
  {
    severity: 'Tidak Ada (None)',
    under7: 'Aman ditonton',
    age7to12: 'Aman ditonton',
    age13to16: 'Aman ditonton',
    meaning: 'Tidak ditemukan muatan seksual, ketelanjangan, kekerasan seksual, maupun unsur LGBTQ+ pada sumber.',
  },
  {
    severity: 'Ringan (Mild)',
    under7: 'Perlu pengawasan / Hindari',
    age7to12: 'Perlu pengawasan orang tua',
    age13to16: 'Perlu pengawasan orang tua',
    meaning: 'Misalnya ciuman singkat, dialog romantis ringan, atau karakter/adegan LGBTQ+ sekilas tanpa visual eksplisit.',
  },
  {
    severity: 'Sedang (Moderate)',
    under7: 'Tidak disarankan',
    age7to12: 'Tidak disarankan',
    age13to16: 'Tidak disarankan / Pengawasan ketat',
    meaning: 'Terdapat adegan intim non-eksplisit, ketelanjangan parsial, rujukan kekerasan seksual, atau tema sentral LGBTQ+.',
  },
  {
    severity: 'Berat (Severe)',
    under7: 'Dilarang untuk anak',
    age7to12: 'Dilarang untuk anak',
    age13to16: 'Tidak disarankan',
    meaning: 'Menampilkan aktivitas seksual eksplisit, ketelanjangan penuh, kekerasan seksual, atau tema LGBTQ+ disertai konten dewasa.',
  },
];

export const EditorialSections: React.FC = () => {
  return (
    <>
      <section id="sumber-kredibel" className="scroll-mt-20 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
            Sumber Kredibel yang Dipindai
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Setiap pencarian judul film menelusuri basis data panduan orang tua dan otoritas sensor resmi secara langsung agar keputusan menonton tidak bergantung pada tebakan.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CREDIBLE_SOURCES.map((src, idx) => (
            <div
              key={src.name}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="font-mono text-xs text-slate-400 tabular-nums">
                0{idx + 1}. {src.domain}
              </div>
              <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                {src.name}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {src.focus}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="panduan-usia" className="scroll-mt-20 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
            Matriks Keputusan Kelayakan Usia Anak
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Acuan standar bagaimana tingkat temuan Sexual Content, Nudity, Sexual Violence, dan LGBTQ+ dipetakan terhadap usia anak dalam keluarga.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* Mobile Stack (< md) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {AGE_MATRIX.map((row) => (
              <div key={`m-${row.severity}`} className="space-y-3 p-4">
                <div className="text-sm font-bold text-slate-900">{row.severity}</div>
                <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <div className="text-[11px] font-medium text-slate-500">&lt; 7 th</div>
                    <div className="mt-0.5 font-medium text-slate-800">{row.under7}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <div className="text-[11px] font-medium text-slate-500">7–12 th</div>
                    <div className="mt-0.5 font-medium text-slate-800">{row.age7to12}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <div className="text-[11px] font-medium text-slate-500">13–16 th</div>
                    <div className="mt-0.5 font-medium text-slate-800">{row.age13to16}</div>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{row.meaning}</p>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3.5">Tingkat Temuan</th>
                  <th className="px-4 py-3.5 tabular-nums">Balita (&lt; 7 th)</th>
                  <th className="px-4 py-3.5 tabular-nums">Anak (7–12 th)</th>
                  <th className="px-4 py-3.5 tabular-nums">Remaja (13–16 th)</th>
                  <th className="px-6 py-3.5">Contoh Konteks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {AGE_MATRIX.map((row) => (
                  <tr key={row.severity} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {row.severity}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{row.under7}</td>
                    <td className="px-4 py-3.5 text-slate-700">{row.age7to12}</td>
                    <td className="px-4 py-3.5 text-slate-700">{row.age13to16}</td>
                    <td className="px-6 py-3.5 text-slate-600">{row.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
};
