import type {
  CategoryAssessment,
  ChildAgeProfile,
  CrawledSourceLink,
  DisambiguationOption,
  MovieAdvisoryReport,
  SeverityLevel,
  SourceFinding,
  VerdictCode,
} from '../src/types/advisory.ts';
import { fetchAllMovieRatings } from './ratings.ts';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

interface ImdbSuggestionItem {
  id?: string;
  l?: string;
  q?: string;
  qid?: string;
  s?: string;
  y?: number;
}

interface BbfcSearchResult {
  id?: string;
  title?: string;
  classification?: string | null;
  shortFormInsight?: string | null;
  slug?: string | null;
  type?: string | null;
}

interface BbfcAdviceItem {
  title?: string | null;
  description?: string | null;
  strength?: number | null;
}

interface BbfcReleaseDetail {
  title?: string;
  shortFormInsight?: string | null;
  synopsis?: string | null;
  genre?: string[];
  durationSeconds?: number | null;
  directors?: string[];
  releaseYear?: string | null;
  classification?: string | null;
  visualAdviceLayer?: {
    overview?: BbfcAdviceItem[];
    details?: BbfcAdviceItem[];
  };
}

interface WikidataRatings {
  mpaa?: string;
  fsk?: string;
  ausClass?: string;
  bbfc?: string;
  imdbId?: string;
  lgbtqTags: string[];
}

const WIKIDATA_MPAA_MAP: Record<string, string> = {
  Q18665331: 'G',
  Q18665334: 'PG',
  Q18665339: 'PG-13',
  Q18665344: 'R',
  Q18665347: 'NC-17',
  Q22980338: 'Approved',
  Q23772115: 'Unrated',
};

const WIKIDATA_FSK_MAP: Record<string, string> = {
  Q14919937: 'FSK 0',
  Q14919938: 'FSK 6',
  Q14919939: 'FSK 12',
  Q14919940: 'FSK 16',
  Q14919941: 'FSK 18',
};

const WIKIDATA_AUS_MAP: Record<string, string> = {
  Q4824115: 'G',
  Q22049674: 'PG',
  Q16984514: 'M',
  Q22049678: 'MA 15+',
  Q22049682: 'R 18+',
};

const WIKIDATA_BBFC_MAP: Record<string, string> = {
  Q20645873: 'U',
  Q20645874: 'PG',
  Q20645876: '12A',
  Q20645877: '12',
  Q20645878: '15',
  Q20645879: '18',
};

const WIKIDATA_LGBTQ_MAP: Record<string, string> = {
  Q20442589: 'Genre Film Terkait LGBTQ',
  Q6636: 'Topik Homoseksualitas',
  Q6649: 'Topik Lesbianisme',
  Q17884: 'Topik LGBT',
  Q43200: 'Topik Biseksualitas',
  Q1052281: 'Topik Transgender',
  Q17148251: 'Topik Pernikahan Sesama Jenis',
  Q189125: 'Karakter/Subjek Transgender',
  Q207469: 'Tema Coming Out',
  Q51415: 'Topik Queer',
  Q48270: 'Topik Identitas Gender',
  Q1726563: 'Tema Hubungan Sesama Jenis',
};

const SEVERITY_RANK: Record<SeverityLevel, number> = {
  UNKNOWN: 0,
  NONE: 1,
  MILD: 2,
  MODERATE: 3,
  SEVERE: 4,
};

function maxSeverity(a: SeverityLevel, b: SeverityLevel): SeverityLevel {
  return SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b;
}

function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .replace(/\(\d{4}\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function strengthToSeverity(strength: number | null | undefined): SeverityLevel {
  if (typeof strength !== 'number' || Number.isNaN(strength)) return 'UNKNOWN';
  if (strength <= 0) return 'NONE';
  if (strength <= 2) return 'MILD';
  if (strength === 3) return 'MODERATE';
  return 'SEVERE';
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\r?\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12 && s.length <= 420);
}

async function resolveImdbSuggestions(
  title: string,
  year?: string
): Promise<{
  top?: { id: string; title: string; year?: string; cast?: string };
  alternatives: DisambiguationOption[];
}> {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const firstChar = slug.charAt(0) || 'a';
  const url = `https://v3.sg.media-imdb.com/suggestion/${encodeURIComponent(firstChar)}/${encodeURIComponent(slug)}.json`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return { alternatives: [] };
    const json = (await res.json()) as { d?: ImdbSuggestionItem[] };
    const items = (json.d ?? []).filter(
      (item) =>
        item.id &&
        item.id.startsWith('tt') &&
        item.l &&
        (item.qid === 'movie' ||
          item.qid === 'tvMovie' ||
          item.qid === 'tvSeries' ||
          item.qid === 'tvMiniSeries' ||
          item.q === 'feature' ||
          !item.qid)
    );

    if (items.length === 0) return { alternatives: [] };

    let bestIdx = 0;
    if (year) {
      const exactYearIdx = items.findIndex((i) => String(i.y ?? '') === year);
      if (exactYearIdx !== -1) bestIdx = exactYearIdx;
    }

    const best = items[bestIdx];
    const alternatives = items
      .filter((_, idx) => idx !== bestIdx)
      .slice(0, 4)
      .map((alt) => ({
        title: alt.l ?? '',
        year: alt.y ? String(alt.y) : '',
        note: alt.q ?? 'Judul serupa di IMDb',
      }))
      .filter((alt) => alt.title.length > 0);

    return {
      top: best?.id && best.l
        ? {
            id: best.id,
            title: best.l,
            year: best.y ? String(best.y) : undefined,
            cast: best.s,
          }
        : undefined,
      alternatives,
    };
  } catch {
    return { alternatives: [] };
  }
}

async function fetchWikipediaData(
  title: string,
  year?: string
): Promise<{
  pageTitle?: string;
  pageUrl?: string;
  idPageUrl?: string;
  idSummary?: string;
  extract?: string;
  categories: string[];
  wikidataId?: string;
}> {
  const queries = year
    ? [`${title} (${year} film)`, `${title} ${year} film`, `${title} film`]
    : [`${title} film`, title];

  let chosenTitle: string | undefined;
  for (const q of queries) {
    try {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        q
      )}&srlimit=3&format=json`;
      const res = await fetch(searchUrl, { signal: AbortSignal.timeout(4500) });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        query?: { search?: Array<{ title?: string; snippet?: string }> };
      };
      const hits = json.query?.search ?? [];
      const normTarget = normalizeTitle(title);
      const best =
        hits.find((h) => {
          const t = (h.title ?? '').toLowerCase();
          const normHit = normalizeTitle(h.title ?? '');
          const hasFilmHint = t.includes('film') || (h.snippet ?? '').toLowerCase().includes('film');
          const matchesYear = !year || t.includes(year) || (h.snippet ?? '').includes(year);
          return (normHit.includes(normTarget) || normTarget.includes(normHit)) && hasFilmHint && matchesYear;
        }) ?? hits[0];

      if (best?.title) {
        chosenTitle = best.title;
        break;
      }
    } catch {
      // Try next query
    }
  }

  let extract: string | undefined;
  let wikidataId: string | undefined;
  let pageUrl: string | undefined;
  let categories: string[] = [];

  if (chosenTitle) {
    try {
      const detailUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageprops|categories&cllimit=500&explaintext=1&titles=${encodeURIComponent(
        chosenTitle
      )}&format=json`;
      const res = await fetch(detailUrl, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json = (await res.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                title?: string;
                extract?: string;
                pageprops?: { wikibase_item?: string };
                categories?: Array<{ title?: string }>;
              }
            >;
          };
        };
        const page = Object.values(json.query?.pages ?? {})[0];
        if (page?.extract) {
          extract = page.extract;
          wikidataId = page.pageprops?.wikibase_item;
          categories = (page.categories ?? [])
            .map((c) => (c.title ?? '').replace(/^Category:/i, '').trim())
            .filter(Boolean);
          pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(
            (page.title ?? chosenTitle).replace(/\s+/g, '_')
          )}`;
        }
      }
    } catch {
      // Ignore Wikipedia detail fetch errors
    }
  }

  let idSummary: string | undefined;
  let idPageUrl: string | undefined;
  try {
    const idSearchUrl = `https://id.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      year ? `${title} ${year} film` : `${title} film`
    )}&srlimit=2&format=json`;
    const idRes = await fetch(idSearchUrl, { signal: AbortSignal.timeout(4000) });
    if (idRes.ok) {
      const idJson = (await idRes.json()) as {
        query?: { search?: Array<{ title?: string }> };
      };
      const idHit = idJson.query?.search?.[0]?.title;
      if (idHit && normalizeTitle(idHit).includes(normalizeTitle(title).slice(0, 5))) {
        const exUrl = `https://id.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&titles=${encodeURIComponent(
          idHit
        )}&format=json`;
        const exRes = await fetch(exUrl, { signal: AbortSignal.timeout(4000) });
        if (exRes.ok) {
          const exJson = (await exRes.json()) as {
            query?: { pages?: Record<string, { title?: string; extract?: string }> };
          };
          const p = Object.values(exJson.query?.pages ?? {})[0];
          if (p?.extract) {
            const firstTwo = splitSentences(p.extract).slice(0, 2).join(' ');
            if (firstTwo) {
              idSummary = firstTwo;
              idPageUrl = `https://id.wikipedia.org/wiki/${encodeURIComponent(
                (p.title ?? idHit).replace(/\s+/g, '_')
              )}`;
            }
          }
        }
      }
    }
  } catch {
    // Optional Indonesian Wikipedia lookup
  }

  return {
    pageTitle: chosenTitle,
    pageUrl,
    idPageUrl,
    idSummary,
    extract,
    categories,
    wikidataId,
  };
}

async function fetchWikidataRatings(qid: string): Promise<WikidataRatings> {
  try {
    const url = `https://www.wikidata.org/wiki/Special:EntityData/${encodeURIComponent(qid)}.json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return { lgbtqTags: [] };
    const json = (await res.json()) as {
      entities?: Record<
        string,
        {
          claims?: Record<
            string,
            Array<{ mainsnak?: { datavalue?: { value?: { id?: string } | string } } }>
          >;
        }
      >;
    };
    const claims = json.entities?.[qid]?.claims ?? {};
    const getClaimId = (prop: string): string | undefined => {
      const val = claims[prop]?.[0]?.mainsnak?.datavalue?.value;
      return typeof val === 'object' && val !== null ? val.id : undefined;
    };
    const getClaimIds = (prop: string): string[] => {
      return (claims[prop] ?? [])
        .map((c) => {
          const val = c.mainsnak?.datavalue?.value;
          return typeof val === 'object' && val !== null ? val.id : undefined;
        })
        .filter((id): id is string => Boolean(id));
    };
    const getClaimString = (prop: string): string | undefined => {
      const val = claims[prop]?.[0]?.mainsnak?.datavalue?.value;
      return typeof val === 'string' ? val : undefined;
    };

    const mpaaId = getClaimId('P1657');
    const fskId = getClaimId('P1981');
    const ausId = getClaimId('P3156');
    const bbfcId = getClaimId('P2629');

    const subjectAndGenreIds = [...getClaimIds('P136'), ...getClaimIds('P921')];
    const lgbtqTags = Array.from(
      new Set(
        subjectAndGenreIds
          .map((id) => WIKIDATA_LGBTQ_MAP[id])
          .filter((label): label is string => Boolean(label))
      )
    );

    return {
      mpaa: mpaaId ? WIKIDATA_MPAA_MAP[mpaaId] : undefined,
      fsk: fskId ? WIKIDATA_FSK_MAP[fskId] : undefined,
      ausClass: ausId ? WIKIDATA_AUS_MAP[ausId] : undefined,
      bbfc: bbfcId ? WIKIDATA_BBFC_MAP[bbfcId] : undefined,
      imdbId: getClaimString('P345'),
      lgbtqTags,
    };
  } catch {
    return { lgbtqTags: [] };
  }
}

async function fetchBbfcReport(
  title: string,
  targetYear?: number
): Promise<{
  release?: BbfcReleaseDetail;
  releaseUrl?: string;
  matchedLabel?: string;
}> {
  const candidates: BbfcSearchResult[] = [];
  const normTarget = normalizeTitle(title);

  for (let page = 1; page <= 2; page++) {
    try {
      const searchUrl = `https://www.bbfc.co.uk/search?q=${encodeURIComponent(
        title
      )}&mediaType=Film&page=${page}`;
      const res = await fetch(searchUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) break;
      const html = await res.text();
      const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      if (!match) break;
      const nextData = JSON.parse(match[1]) as {
        props?: { pageProps?: { searchResults?: { results?: BbfcSearchResult[] } } };
      };
      const items = nextData.props?.pageProps?.searchResults?.results ?? [];
      candidates.push(...items);

      const hasStrong = items.some((it) => {
        const itNorm = normalizeTitle(it.title ?? '');
        const yrMatch = (it.title ?? '').match(/\((\d{4})\)/);
        const itYear = yrMatch ? Number(yrMatch[1]) : undefined;
        const closeYear = !targetYear || !itYear || Math.abs(itYear - targetYear) <= 1;
        return itNorm === normTarget && closeYear && Boolean(it.classification);
      });
      if (hasStrong || items.length < 10) break;
    } catch {
      break;
    }
  }

  if (candidates.length === 0) return {};

  let bestItem: BbfcSearchResult | undefined;
  let bestScore = -999;

  for (const item of candidates) {
    if (!item.slug || !item.title) continue;
    const itNorm = normalizeTitle(item.title);
    const yrMatch = item.title.match(/\((\d{4})\)/);
    const itYear = yrMatch ? Number(yrMatch[1]) : undefined;
    const lowerTitle = item.title.toLowerCase();

    let score = 0;
    if (itNorm === normTarget) {
      score += 120;
    } else if (itNorm.startsWith(normTarget) || normTarget.startsWith(itNorm)) {
      score += 35;
    } else if (itNorm.includes(normTarget)) {
      score += 15;
    } else {
      continue;
    }

    if (targetYear && itYear) {
      const diff = Math.abs(itYear - targetYear);
      if (diff === 0) score += 60;
      else if (diff === 1) score += 45;
      else if (diff === 2) score += 15;
      else score -= 45;
    }

    if (item.classification) score += 15;
    if (item.shortFormInsight) score += 20;
    if (
      (lowerTitle.includes('real story') ||
        lowerTitle.includes('making of') ||
        lowerTitle.includes('musical')) &&
      !title.toLowerCase().includes('real story') &&
      !title.toLowerCase().includes('musical')
    ) {
      score -= 40;
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (!bestItem?.slug || bestScore < 40) return {};

  const releaseUrl = `https://www.bbfc.co.uk${bestItem.slug}`;
  try {
    const relRes = await fetch(releaseUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(5000),
    });
    if (!relRes.ok) {
      return {
        releaseUrl,
        matchedLabel: bestItem.title ?? undefined,
        release: {
          title: bestItem.title ?? undefined,
          classification: bestItem.classification,
          shortFormInsight: bestItem.shortFormInsight,
        },
      };
    }
    const relHtml = await relRes.text();
    const relMatch = relHtml.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!relMatch) {
      return {
        releaseUrl,
        matchedLabel: bestItem.title ?? undefined,
        release: {
          title: bestItem.title ?? undefined,
          classification: bestItem.classification,
          shortFormInsight: bestItem.shortFormInsight,
        },
      };
    }
    const relNext = JSON.parse(relMatch[1]) as {
      props?: { pageProps?: { release?: BbfcReleaseDetail } };
    };
    return {
      release: relNext.props?.pageProps?.release,
      releaseUrl,
      matchedLabel: bestItem.title ?? undefined,
    };
  } catch {
    return {
      releaseUrl,
      matchedLabel: bestItem.title ?? undefined,
      release: {
        title: bestItem.title ?? undefined,
        classification: bestItem.classification,
        shortFormInsight: bestItem.shortFormInsight,
      },
    };
  }
}

const LGBTQ_TEXT_REGEX =
  /\b(lgbtq?\+?|lesbian\w*|same[- ]sex(?:\s+(?:kiss|couple|marriage|relationship|romance|attraction|parents?|partner))?|queer|bisexual\w*|transgender\w*|homosexual\w*|non[- ]binary|coming out|openly gay|gay (?:man|men|woman|women|couple|character|characters|relationship|romance|marriage|theme|themes|pride|rights|community|kiss|lover|partner|identity)|(?:is|was|as|being|are|were) gay)\b/i;

function analyzeBbfcSignals(release?: BbfcReleaseDetail): {
  sexualContent: { severity: SeverityLevel; notes: string[] };
  nudity: { severity: SeverityLevel; notes: string[] };
  sexualViolence: { severity: SeverityLevel; notes: string[] };
  lgbtqContent: { severity: SeverityLevel; notes: string[] };
  hasExplicitData: boolean;
} {
  const sexualNotes: string[] = [];
  const nudityNotes: string[] = [];
  const svNotes: string[] = [];
  const lgbtqNotes: string[] = [];

  let sexSev: SeverityLevel = 'UNKNOWN';
  let nuditySev: SeverityLevel = 'UNKNOWN';
  let svSev: SeverityLevel = 'UNKNOWN';
  let lgbtqSev: SeverityLevel = 'UNKNOWN';
  let hasExplicitData = false;

  if (!release) {
    return {
      sexualContent: { severity: 'UNKNOWN', notes: [] },
      nudity: { severity: 'UNKNOWN', notes: [] },
      sexualViolence: { severity: 'UNKNOWN', notes: [] },
      lgbtqContent: { severity: 'UNKNOWN', notes: [] },
      hasExplicitData: false,
    };
  }

  const adviceItems =
    release.visualAdviceLayer?.details ?? release.visualAdviceLayer?.overview ?? [];

  if (adviceItems.length > 0) {
    hasExplicitData = true;
    sexSev = 'NONE';
    nuditySev = 'NONE';
    svSev = 'NONE';
    lgbtqSev = 'NONE';
  }

  for (const item of adviceItems) {
    const tag = (item.title ?? '').toLowerCase().trim();
    const desc = (item.description ?? '').trim();
    const descLower = desc.toLowerCase();
    const strength = item.strength ?? 0;

    if (tag === 'sex' || tag.includes('sexual content')) {
      const sev = strengthToSeverity(strength);
      sexSev = maxSeverity(sexSev, sev);
      if (desc) sexualNotes.push(`BBFC (${tag}, intensitas ${strength}/5): "${desc}"`);
    }

    if (tag === 'nudity' || /\b(nude|nudity|naked|breast|buttock|genital|topless)\b/i.test(descLower)) {
      let nudSev = tag === 'nudity' ? strengthToSeverity(strength) : 'MILD';
      if (/\b(full frontal|graphic nudity|strong nudity|genital)\b/i.test(descLower)) {
        nudSev = 'SEVERE';
      } else if (/\b(breast|buttock|butt|nudity)\b/i.test(descLower) && strength >= 3) {
        nudSev = maxSeverity(nudSev, 'MODERATE');
      }
      nuditySev = maxSeverity(nuditySev, nudSev);
      if (desc && !nudityNotes.some((n) => n.includes(desc))) {
        nudityNotes.push(`BBFC (${tag || 'nudity'}): "${desc}"`);
      }
    }

    if (
      tag.includes('sexual violence') ||
      tag.includes('sexual threat') ||
      /\b(sexual violence|sexual assault|sexually assault|rape|molest|non-consensual|sexual abuse|forced sex|sexual threat)\b/i.test(
        descLower
      )
    ) {
      let localSv: SeverityLevel =
        tag.includes('sexual violence') ? maxSeverity(strengthToSeverity(strength), 'MODERATE') : 'MODERATE';
      if (strength >= 4 || /\b(rape|sexual assault|graphic|explicit)\b/i.test(descLower)) {
        localSv = 'SEVERE';
      }
      svSev = maxSeverity(svSev, localSv);
      if (desc) {
        svNotes.push(`BBFC (${tag}): "${desc}"`);
      }
    }

    if (LGBTQ_TEXT_REGEX.test(desc)) {
      const localLgbtq: SeverityLevel = strength >= 3 ? 'MODERATE' : 'MILD';
      lgbtqSev = maxSeverity(lgbtqSev, localLgbtq);
      lgbtqNotes.push(`BBFC (${tag}): "${desc}"`);
    }
  }

  const insight = (release.shortFormInsight ?? '').trim();
  if (insight) {
    hasExplicitData = true;
    if (sexSev === 'UNKNOWN') sexSev = 'NONE';
    if (nuditySev === 'UNKNOWN') nuditySev = 'NONE';
    if (svSev === 'UNKNOWN') svSev = 'NONE';
    if (lgbtqSev === 'UNKNOWN') lgbtqSev = 'NONE';

    const lowerInsight = insight.toLowerCase();
    if (/\b(sexual violence|rape|sexual assault|sexual threat)\b/i.test(lowerInsight)) {
      const sev: SeverityLevel =
        release.classification === '18' || lowerInsight.includes('strong') ? 'SEVERE' : 'MODERATE';
      svSev = maxSeverity(svSev, sev);
      svNotes.push(`Ringkasan klasifikasi BBFC (${release.classification}): "${insight}"`);
    }
    if (/\b(nudity|nude)\b/i.test(lowerInsight)) {
      const sev: SeverityLevel = lowerInsight.includes('strong')
        ? 'SEVERE'
        : lowerInsight.includes('mild')
          ? 'MILD'
          : 'MODERATE';
      nuditySev = maxSeverity(nuditySev, sev);
      if (nudityNotes.length === 0) {
        nudityNotes.push(`Ringkasan klasifikasi BBFC (${release.classification}): "${insight}"`);
      }
    }
    if (/\b(sex|sex references|sexual content|sexualised)\b/i.test(lowerInsight)) {
      let sev: SeverityLevel = 'MILD';
      if (lowerInsight.includes('strong sex') || release.classification === '18') sev = 'SEVERE';
      else if (
        lowerInsight.includes('moderate sex') ||
        (lowerInsight.includes('sex') && !lowerInsight.includes('mild') && !lowerInsight.includes('references'))
      ) {
        sev = release.classification === '15' ? 'MODERATE' : 'MILD';
      }
      sexSev = maxSeverity(sexSev, sev);
      if (sexualNotes.length === 0) {
        sexualNotes.push(`Ringkasan klasifikasi BBFC (${release.classification}): "${insight}"`);
      }
    }
    if (LGBTQ_TEXT_REGEX.test(insight)) {
      lgbtqSev = maxSeverity(lgbtqSev, 'MILD');
      if (lgbtqNotes.length === 0) {
        lgbtqNotes.push(`Ringkasan klasifikasi BBFC (${release.classification}): "${insight}"`);
      }
    }
  }

  return {
    sexualContent: { severity: sexSev, notes: sexualNotes },
    nudity: { severity: nuditySev, notes: nudityNotes },
    sexualViolence: { severity: svSev, notes: svNotes },
    lgbtqContent: { severity: lgbtqSev, notes: lgbtqNotes },
    hasExplicitData,
  };
}

function analyzeWikipediaText(
  extract?: string,
  categories: string[] = []
): {
  mpaReason?: string;
  sexualContent: { severity: SeverityLevel; sentences: string[] };
  nudity: { severity: SeverityLevel; sentences: string[] };
  sexualViolence: { severity: SeverityLevel; sentences: string[] };
  lgbtqContent: { severity: SeverityLevel; sentences: string[]; matchedCategories: string[] };
  hasPlotOrRating: boolean;
} {
  const matchedCategories = categories.filter((c) =>
    /\b(lgbtq?\+?|gay|lesbian|queer|bisexual|transgender|same[- ]sex|homosexual)\b/i.test(c)
  );

  if (!extract && matchedCategories.length === 0) {
    return {
      sexualContent: { severity: 'UNKNOWN', sentences: [] },
      nudity: { severity: 'UNKNOWN', sentences: [] },
      sexualViolence: { severity: 'UNKNOWN', sentences: [] },
      lgbtqContent: { severity: 'UNKNOWN', sentences: [], matchedCategories: [] },
      hasPlotOrRating: false,
    };
  }

  const sentences = extract ? splitSentences(extract) : [];
  const mpaMatch = extract?.match(
    /(?:rated|rating of)\s+(G|PG-13|PG|NC-17|R)\b[^.]{0,120}\bfor\s+([^.]+)/i
  );
  const mpaReason = mpaMatch ? `Rated ${mpaMatch[1].toUpperCase()} for ${mpaMatch[2].trim()}` : undefined;

  const sexSentences: string[] = [];
  const nuditySentences: string[] = [];
  const svSentences: string[] = [];
  const lgbtqSentences: string[] = [];

  let sexSev: SeverityLevel = 'NONE';
  let nuditySev: SeverityLevel = 'NONE';
  let svSev: SeverityLevel = 'NONE';
  let lgbtqSev: SeverityLevel = 'NONE';

  const svRegex =
    /\b(sexual assault\w*|sexually assault\w*|rape[sd]?|raping|sexual violence|sexual abuse[sd]?|sexually abus\w*|molest\w*|non-consensual|sexual harassment|sexually harass\w*|sexual coercion|forced sex|sex trafficking|sexual exploitation|attempted rape)\b/i;
  const nudityRegex =
    /\b(nude|nudity|naked|topless|full frontal|full-frontal|brief nudity|graphic nudity|exposed breasts?|exposed buttocks?|genitals?|undress(?:es|ed|ing)?|strips? naked)\b/i;
  const sexRegex =
    /\b(sex scene\w*|sexual scene\w*|sexual intercourse|have sex|has sex|had sex|making love|erotic|sexuality|sexual content|sexual humor|sexual references|sexual innuendo|orgy|masturbat\w*|prostitut\w*|strip club|brothel|intimate scene\w*|seduces)\b/i;

  for (const s of sentences) {
    if (svRegex.test(s) && svSentences.length < 3) {
      svSentences.push(s);
      svSev = maxSeverity(
        svSev,
        /\b(rape|sexual assault|gang rape|sexual violence|graphic)\b/i.test(s)
          ? 'SEVERE'
          : 'MODERATE'
      );
    }
    if (nudityRegex.test(s) && nuditySentences.length < 3) {
      nuditySentences.push(s);
      nuditySev = maxSeverity(
        nuditySev,
        /\b(full frontal|graphic nudity|explicit)\b/i.test(s)
          ? 'SEVERE'
          : /\b(brief nudity|non-sexual)\b/i.test(s)
            ? 'MILD'
            : 'MODERATE'
      );
    }
    if (sexRegex.test(s) && sexSentences.length < 3) {
      sexSentences.push(s);
      sexSev = maxSeverity(
        sexSev,
        /\b(strong sexual content|explicit|graphic|orgy|erotic)\b/i.test(s)
          ? 'SEVERE'
          : /\b(mild|brief|references|humor|innuendo)\b/i.test(s)
            ? 'MILD'
            : 'MODERATE'
      );
    }
    if (LGBTQ_TEXT_REGEX.test(s) && lgbtqSentences.length < 3) {
      lgbtqSentences.push(s);
    }
  }

  // Determine LGBTQ+ severity from categories + sentences
  const hasBriefCue = lgbtqSentences.some((s) =>
    /\b(brief|kiss|short|cameo|secondary|minor|blink-and-you)\b/i.test(s)
  );
  const hasCentralCue =
    matchedCategories.some((c) => /drama|romance|coming-of-age|themed|biographical/i.test(c)) ||
    matchedCategories.length >= 4 ||
    lgbtqSentences.some((s) =>
      /\b(lgbtq-themed|gay-themed|explores|homosexuality|central|protagonist|romance|love story|coming out|transgender)\b/i.test(
        s
      )
    );

  if (matchedCategories.length > 0 || lgbtqSentences.length > 0) {
    if (hasCentralCue && !hasBriefCue) {
      lgbtqSev = 'MODERATE';
    } else if (matchedCategories.length >= 2 && lgbtqSentences.length >= 2 && !hasBriefCue) {
      lgbtqSev = 'MODERATE';
    } else {
      lgbtqSev = 'MILD';
    }
  }

  return {
    mpaReason,
    sexualContent: { severity: sexSev, sentences: sexSentences },
    nudity: { severity: nuditySev, sentences: nuditySentences },
    sexualViolence: { severity: svSev, sentences: svSentences },
    lgbtqContent: {
      severity: lgbtqSev,
      sentences: lgbtqSentences,
      matchedCategories,
    },
    hasPlotOrRating: sentences.length >= 4 || matchedCategories.length > 0,
  };
}

function buildCategoryAssessment(
  categoryName: 'Sexual Content' | 'Nudity' | 'Sexual Violence' | 'LGBTQ+',
  severity: SeverityLevel,
  primaryNotes: string[],
  wikiSentences: string[],
  mpaReason: string | undefined,
  hasVerifiedSource: boolean
): CategoryAssessment {
  const details: string[] = [...primaryNotes];
  for (const s of wikiSentences) {
    details.push(`Kutipan konteks Wikipedia: "${s}"`);
  }
  if (mpaReason && (categoryName === 'Sexual Content' || categoryName === 'Nudity')) {
    const lowerMpa = mpaReason.toLowerCase();
    if (
      (categoryName === 'Sexual Content' && /\b(sex|sexuality|sexual)\b/.test(lowerMpa)) ||
      (categoryName === 'Nudity' && /\b(nudity|nude)\b/.test(lowerMpa))
    ) {
      details.push(`Alasan klasifikasi MPA: "${mpaReason}"`);
    }
  }

  const detected = severity === 'MILD' || severity === 'MODERATE' || severity === 'SEVERE';

  if (severity === 'UNKNOWN' || (!hasVerifiedSource && details.length === 0)) {
    return {
      severity: 'UNKNOWN',
      detected: false,
      summary: `Belum ditemukan catatan terverifikasi untuk kategori ${categoryName} dari sumber yang dipindai. Periksa tautan panduan orang tua di bawah sebelum memutar film.`,
      details,
      contextNote: 'Data spesifik tidak tersedia pada basis data terbuka.',
    };
  }

  if (severity === 'NONE') {
    return {
      severity: 'NONE',
      detected: false,
      summary: `Tidak ditemukan indikasi ${categoryName} pada catatan klasifikasi resmi, kategori ensiklopedia, maupun ringkasan alur film yang dipindai.`,
      details,
      contextNote: 'Bersih berdasarkan sumber yang dipindai.',
    };
  }

  const labelIdMap: Record<'MILD' | 'MODERATE' | 'SEVERE', string> = {
    MILD: 'ringan / adegan atau referensi terbatas',
    MODERATE: 'sedang dan cukup jelas',
    SEVERE: 'berat atau sentral disertai konten dewasa',
  };

  const contextMap: Record<'MILD' | 'MODERATE' | 'SEVERE', string> = {
    SEVERE:
      categoryName === 'LGBTQ+'
        ? 'Tema LGBTQ+ sentral disertai konten dewasa tingkat sedang/berat.'
        : 'Berisiko tinggi bagi penonton anak dan remaja.',
    MODERATE:
      categoryName === 'LGBTQ+'
        ? 'Tema, karakter utama, atau romansa LGBTQ+ teridentifikasi dalam alur cerita.'
        : 'Tidak layak untuk anak di bawah umur.',
    MILD:
      categoryName === 'LGBTQ+'
        ? 'Terdapat adegan singkat, karakter pendukung, atau referensi LGBTQ+.'
        : 'Perlu pertimbangan usia anak sebelum memutar.',
  };

  return {
    severity,
    detected,
    summary: `Terdeteksi unsur ${categoryName} tingkat ${labelIdMap[severity]} berdasarkan sumber referensi dan basis data film.`,
    details,
    contextNote: contextMap[severity],
  };
}

function evaluateVerdict(
  sexual: SeverityLevel,
  nudity: SeverityLevel,
  sv: SeverityLevel,
  lgbtq: SeverityLevel,
  ageProfile: ChildAgeProfile,
  combinedRating: string
): {
  verdictCode: VerdictCode;
  safeForFamilyWithMinors: boolean;
  label: string;
  headline: string;
  recommendation: string;
} {
  const allUnknown =
    sexual === 'UNKNOWN' &&
    nudity === 'UNKNOWN' &&
    sv === 'UNKNOWN' &&
    lgbtq === 'UNKNOWN';
  if (allUnknown) {
    return {
      verdictCode: 'UNKNOWN',
      safeForFamilyWithMinors: false,
      label: 'Data Belum Mencukupi',
      headline:
        'Sumber terbuka belum memiliki rincian cukup untuk memastikan keamanan film ini bagi anak.',
      recommendation:
        'Sebaiknya buka tautan IMDb Parents Guide atau Common Sense Media di bagian bawah terlebih dahulu sebelum menonton bersama anak.',
    };
  }

  if (
    sexual === 'SEVERE' ||
    nudity === 'SEVERE' ||
    sv === 'SEVERE' ||
    sv === 'MODERATE' ||
    lgbtq === 'SEVERE'
  ) {
    return {
      verdictCode: 'UNSAFE',
      safeForFamilyWithMinors: false,
      label: 'Tidak Disarankan untuk Anak',
      headline:
        'Film ini mengandung konten dewasa/sensitif tingkat sedang hingga berat yang tidak layak ditonton bersama anak di bawah umur.',
      recommendation:
        'Hindari memutar film ini di ruang keluarga saat ada anak-anak atau remaja.',
    };
  }

  if (sv === 'MILD') {
    return {
      verdictCode: 'UNSAFE',
      safeForFamilyWithMinors: false,
      label: 'Tidak Disarankan untuk Anak',
      headline:
        'Ditemukan indikasi atau referensi terkait kekerasan/pelecehan seksual pada sumber referensi.',
      recommendation:
        'Tidak disarankan ditonton bersama anak di bawah umur tanpa peninjauan langsung oleh orang tua.',
    };
  }

  if (lgbtq === 'MODERATE') {
    return {
      verdictCode: 'UNSAFE',
      safeForFamilyWithMinors: false,
      label: 'Tidak Disarankan (Tema LGBTQ+)',
      headline:
        'Film ini mengangkat tema, tokoh utama, atau hubungan romantis LGBTQ+ yang teridentifikasi di sumber referensi.',
      recommendation:
        'Tidak disarankan untuk ditonton bersama anak di bawah umur sesuai preferensi penyaringan keluarga Anda.',
    };
  }

  if (sexual === 'MODERATE' || nudity === 'MODERATE') {
    if (ageProfile === 'age_13_16') {
      return {
        verdictCode: 'CAUTION',
        safeForFamilyWithMinors: false,
        label: 'Perlu Pengawasan Ketat',
        headline:
          'Film mengandung konten seksual atau ketelanjangan tingkat sedang yang kurang sesuai untuk anak.',
        recommendation:
          'Untuk remaja 13–16 tahun tetap memerlukan pertimbangan orang tua; tidak disarankan jika ada anak yang lebih kecil.',
      };
    }
    return {
      verdictCode: 'UNSAFE',
      safeForFamilyWithMinors: false,
      label: 'Tidak Disarankan untuk Anak',
      headline:
        'Terdeteksi konten seksual atau ketelanjangan tingkat sedang yang tidak sesuai bagi anak di bawah umur.',
      recommendation:
        'Pilih film keluarga lain apabila menonton bersama anak usia sekolah atau balita.',
    };
  }

  if (lgbtq === 'MILD') {
    return {
      verdictCode: 'CAUTION',
      safeForFamilyWithMinors: false,
      label: 'Perlu Pengawasan (Unsur LGBTQ+ Ringan)',
      headline:
        'Terdeteksi adegan singkat, karakter pendukung, atau referensi LGBTQ+ pada film ini.',
      recommendation:
        'Meskipun berating anak/keluarga, periksa kutipan temuan di kartu LGBTQ+ sebelum memutarnya bersama anak.',
    };
  }

  if (sexual === 'MILD' || nudity === 'MILD') {
    return {
      verdictCode: 'CAUTION',
      safeForFamilyWithMinors: false,
      label: 'Perlu Pengawasan Orang Tua',
      headline:
        'Terdapat muatan seksual atau ketelanjangan ringan pada film ini.',
      recommendation:
        ageProfile === 'under_7' || ageProfile === 'all_minors'
          ? 'Berhubung ada anak usia dini/campuran, sebaiknya tinjau catatan detail di bawah sebelum memutar.'
          : 'Dapat ditonton dengan pendampingan orang tua sesuai kedewasaan anak.',
    };
  }

  const adultNonSexual = /\b(18|15|R|NC-17|MA 15\+|FSK 16|FSK 18)\b/i.test(combinedRating);
  if (adultNonSexual) {
    return {
      verdictCode: 'CAUTION',
      safeForFamilyWithMinors: false,
      label: 'Bebas 4 Kategori, Namun Rating Dewasa',
      headline:
        'Tidak ditemukan Sexual Content, Nudity, Sexual Violence, maupun LGBTQ+, tetapi film memiliki klasifikasi usia dewasa/remaja untuk unsur lain.',
      recommendation:
        'Aman dari 4 kategori sensitif yang diperiksa, namun periksa alasan rating usia (kemungkinan kekerasan fisik, horor, atau bahasa kasar) sebelum ditonton anak.',
    };
  }

  return {
    verdictCode: 'SAFE',
    safeForFamilyWithMinors: true,
    label: 'Aman untuk Keluarga',
    headline:
      'Tidak ditemukan Sexual Content, Nudity, Sexual Violence, maupun unsur LGBTQ+ pada sumber kredibel yang dipindai.',
    recommendation:
      'Layak dipertimbangkan untuk ditonton bersama keluarga dan anak di bawah umur.',
  };
}

export async function checkMovieWithoutAI(
  title: string,
  year: string | undefined,
  ageProfile: ChildAgeProfile
): Promise<MovieAdvisoryReport> {
  const searchQueriesExecuted: string[] = [];

  searchQueriesExecuted.push(
    `IMDb Suggestion API: "${title}"`,
    `Wikipedia API (Extract + Categories): "${year ? `${title} ${year} film` : `${title} film`}"`
  );

  const [imdbInfo, wikiInfo] = await Promise.all([
    resolveImdbSuggestions(title, year),
    fetchWikipediaData(title, year),
  ]);

  const resolvedTitle =
    imdbInfo.top?.title ?? wikiInfo.pageTitle?.replace(/\s*\([^)]*film\)/i, '') ?? title;
  const resolvedYear = year ?? imdbInfo.top?.year;
  const numericYear = resolvedYear ? Number(resolvedYear) : undefined;

  searchQueriesExecuted.push(
    `BBFC Classification Search: "${resolvedTitle}"`,
    `Rating Platforms: IMDb, Letterboxd, Rotten Tomatoes, TMDb, Metacritic`,
    ...(wikiInfo.wikidataId ? [`Wikidata Entity: ${wikiInfo.wikidataId}`] : [])
  );

  const [bbfcResult, wikidataRatings, ratingsBundle] = await Promise.all([
    fetchBbfcReport(resolvedTitle, numericYear),
    wikiInfo.wikidataId
      ? fetchWikidataRatings(wikiInfo.wikidataId)
      : Promise.resolve({ lgbtqTags: [] } as WikidataRatings),
    fetchAllMovieRatings(resolvedTitle, resolvedYear, imdbInfo.top?.id),
  ]);

  const bbfcAnalysis = analyzeBbfcSignals(bbfcResult.release);
  const wikiAnalysis = analyzeWikipediaText(wikiInfo.extract, wikiInfo.categories);

  const sexualSeverity = maxSeverity(
    bbfcAnalysis.sexualContent.severity,
    wikiAnalysis.sexualContent.severity
  );
  const nuditySeverity = maxSeverity(
    bbfcAnalysis.nudity.severity,
    wikiAnalysis.nudity.severity
  );
  const svSeverity = maxSeverity(
    bbfcAnalysis.sexualViolence.severity,
    wikiAnalysis.sexualViolence.severity
  );

  let lgbtqSeverity = maxSeverity(
    bbfcAnalysis.lgbtqContent.severity,
    wikiAnalysis.lgbtqContent.severity
  );
  if (wikidataRatings.lgbtqTags.length > 0) {
    lgbtqSeverity = maxSeverity(lgbtqSeverity, 'MODERATE');
  }
  if (
    (lgbtqSeverity === 'MODERATE' || lgbtqSeverity === 'MILD') &&
    (sexualSeverity === 'SEVERE' || nuditySeverity === 'SEVERE' || (sexualSeverity === 'MODERATE' && lgbtqSeverity === 'MODERATE'))
  ) {
    lgbtqSeverity = 'SEVERE';
  }

  const hasVerifiedSource = bbfcAnalysis.hasExplicitData || wikiAnalysis.hasPlotOrRating;

  const lgbtqPrimaryNotes: string[] = [...bbfcAnalysis.lgbtqContent.notes];
  if (wikidataRatings.lgbtqTags.length > 0) {
    lgbtqPrimaryNotes.push(`Klasifikasi topik/genre Wikidata: ${wikidataRatings.lgbtqTags.join(', ')}.`);
  }
  if (wikiAnalysis.lgbtqContent.matchedCategories.length > 0) {
    lgbtqPrimaryNotes.push(
      `Kategori Wikipedia: ${wikiAnalysis.lgbtqContent.matchedCategories.slice(0, 4).join(', ')}.`
    );
  }

  const sexualContent = buildCategoryAssessment(
    'Sexual Content',
    sexualSeverity,
    bbfcAnalysis.sexualContent.notes,
    wikiAnalysis.sexualContent.sentences,
    wikiAnalysis.mpaReason,
    hasVerifiedSource
  );
  const nudity = buildCategoryAssessment(
    'Nudity',
    nuditySeverity,
    bbfcAnalysis.nudity.notes,
    wikiAnalysis.nudity.sentences,
    wikiAnalysis.mpaReason,
    hasVerifiedSource
  );
  const sexualViolence = buildCategoryAssessment(
    'Sexual Violence',
    svSeverity,
    bbfcAnalysis.sexualViolence.notes,
    wikiAnalysis.sexualViolence.sentences,
    wikiAnalysis.mpaReason,
    hasVerifiedSource
  );
  const lgbtqContent = buildCategoryAssessment(
    'LGBTQ+',
    lgbtqSeverity,
    lgbtqPrimaryNotes,
    wikiAnalysis.lgbtqContent.sentences,
    undefined,
    hasVerifiedSource
  );

  const ratingBadges: string[] = [];
  if (bbfcResult.release?.classification) {
    ratingBadges.push(`BBFC ${bbfcResult.release.classification}`);
  } else if (wikidataRatings.bbfc) {
    ratingBadges.push(`BBFC ${wikidataRatings.bbfc}`);
  }
  if (wikidataRatings.mpaa) {
    ratingBadges.push(`MPA ${wikidataRatings.mpaa}`);
  }
  if (wikidataRatings.ausClass) {
    ratingBadges.push(`Aus ${wikidataRatings.ausClass}`);
  }
  if (wikidataRatings.fsk) {
    ratingBadges.push(wikidataRatings.fsk);
  }
  const combinedRating = ratingBadges.join(' / ') || 'Belum terverifikasi';

  const familyVerdict = evaluateVerdict(
    sexualContent.severity,
    nudity.severity,
    sexualViolence.severity,
    lgbtqContent.severity,
    ageProfile,
    combinedRating
  );

  const sourceBreakdown: SourceFinding[] = [];
  if (bbfcResult.release) {
    sourceBreakdown.push({
      sourceName: 'BBFC (British Board of Film Classification)',
      domain: 'bbfc.co.uk',
      ratingLabel: bbfcResult.release.classification
        ? `BBFC ${bbfcResult.release.classification}`
        : 'Tercatat',
      sexualContentNote:
        bbfcAnalysis.sexualContent.notes[0] ??
        (bbfcAnalysis.hasExplicitData ? 'Tidak ada catatan konten seksual.' : 'Tidak tercatat'),
      nudityNote:
        bbfcAnalysis.nudity.notes[0] ??
        (bbfcAnalysis.hasExplicitData ? 'Tidak ada catatan ketelanjangan.' : 'Tidak tercatat'),
      sexualViolenceNote:
        bbfcAnalysis.sexualViolence.notes[0] ??
        (bbfcAnalysis.hasExplicitData ? 'Tidak ada catatan kekerasan seksual.' : 'Tidak tercatat'),
      lgbtqNote:
        bbfcAnalysis.lgbtqContent.notes[0] ??
        'Tidak ada catatan khusus LGBTQ+ pada deskripsi BBFC.',
      credibilityType: 'Lembaga Klasifikasi Resmi UK',
    });
  }

  if (
    wikidataRatings.mpaa ||
    wikidataRatings.fsk ||
    wikidataRatings.ausClass ||
    wikidataRatings.lgbtqTags.length > 0
  ) {
    sourceBreakdown.push({
      sourceName: 'Wikidata Classifications & Subject Graph',
      domain: 'wikidata.org',
      ratingLabel:
        [
          wikidataRatings.mpaa && `MPA ${wikidataRatings.mpaa}`,
          wikidataRatings.fsk,
          wikidataRatings.ausClass && `Aus ${wikidataRatings.ausClass}`,
        ]
          .filter(Boolean)
          .join(' · ') || 'Entitas Terverifikasi',
      sexualContentNote: wikiAnalysis.mpaReason ?? 'Lihat klasifikasi usia resmi.',
      nudityNote: wikiAnalysis.mpaReason ?? 'Lihat klasifikasi usia resmi.',
      sexualViolenceNote:
        wikiAnalysis.sexualViolence.sentences[0] ?? 'Tidak tercatat pada label rating.',
      lgbtqNote:
        wikidataRatings.lgbtqTags.length > 0
          ? wikidataRatings.lgbtqTags.join(', ')
          : 'Tidak ada tag subjek/genre LGBTQ+ di Wikidata.',
      credibilityType: 'Basis Data Klasifikasi Lintas Negara',
    });
  }

  if (wikiInfo.extract) {
    sourceBreakdown.push({
      sourceName: 'Wikipedia (Plot, Kategori & Catatan Rilis)',
      domain: 'en.wikipedia.org',
      ratingLabel: wikiAnalysis.mpaReason ? 'Memuat Alasan MPA' : 'Artikel Film',
      sexualContentNote:
        wikiAnalysis.sexualContent.sentences[0] ??
        'Tidak ditemukan frasa adegan seksual eksplisit di artikel.',
      nudityNote:
        wikiAnalysis.nudity.sentences[0] ??
        'Tidak ditemukan frasa ketelanjangan di artikel.',
      sexualViolenceNote:
        wikiAnalysis.sexualViolence.sentences[0] ??
        'Tidak ditemukan frasa kekerasan seksual di artikel.',
      lgbtqNote:
        wikiAnalysis.lgbtqContent.matchedCategories[0]
          ? `${wikiAnalysis.lgbtqContent.matchedCategories[0]}${
              wikiAnalysis.lgbtqContent.sentences[0]
                ? ` — ${wikiAnalysis.lgbtqContent.sentences[0]}`
                : ''
            }`
          : wikiAnalysis.lgbtqContent.sentences[0] ??
            'Tidak ditemukan kategori atau tema LGBTQ+ di artikel.',
      credibilityType: 'Ensiklopedia Terbuka & Kategori Film',
    });
  }

  const crawledSources: CrawledSourceLink[] = [];
  if (bbfcResult.releaseUrl) {
    crawledSources.push({
      title: `${bbfcResult.matchedLabel ?? resolvedTitle} — BBFC Classification & Advice`,
      url: bbfcResult.releaseUrl,
      domain: 'bbfc.co.uk',
      sourceLabel: 'BBFC (UK Classification)',
    });
  }
  if (wikiInfo.pageUrl) {
    crawledSources.push({
      title: `${wikiInfo.pageTitle ?? resolvedTitle} — Wikipedia`,
      url: wikiInfo.pageUrl,
      domain: 'en.wikipedia.org',
      sourceLabel: 'Wikipedia (EN)',
    });
  }
  if (wikiInfo.idPageUrl) {
    crawledSources.push({
      title: `${resolvedTitle} — Wikipedia Bahasa Indonesia`,
      url: wikiInfo.idPageUrl,
      domain: 'id.wikipedia.org',
      sourceLabel: 'Wikipedia (ID)',
    });
  }
  if (wikiInfo.wikidataId) {
    crawledSources.push({
      title: `${resolvedTitle} (${wikiInfo.wikidataId}) — Wikidata`,
      url: `https://www.wikidata.org/wiki/${wikiInfo.wikidataId}`,
      domain: 'wikidata.org',
      sourceLabel: 'Wikidata',
    });
  }

  const finalImdbId = imdbInfo.top?.id ?? wikidataRatings.imdbId;
  const encodedTitle = encodeURIComponent(resolvedTitle);
  const quickVerifyLinks: CrawledSourceLink[] = [
    {
      title: `${resolvedTitle} — IMDb Parents Guide`,
      url: finalImdbId
        ? `https://www.imdb.com/title/${finalImdbId}/parentalguide/`
        : `https://www.imdb.com/find/?q=${encodedTitle}`,
      domain: 'imdb.com',
      sourceLabel: 'IMDb Parents Guide',
    },
    {
      title: `Cari "${resolvedTitle}" di Common Sense Media`,
      url: `https://www.commonsensemedia.org/search/${encodedTitle}`,
      domain: 'commonsensemedia.org',
      sourceLabel: 'Common Sense Media',
    },
    {
      title: `Cari "${resolvedTitle}" di Kids-In-Mind`,
      url: `https://kids-in-mind.com/?s=${encodedTitle}`,
      domain: 'kids-in-mind.com',
      sourceLabel: 'Kids-In-Mind',
    },
    {
      title: `Cari "${resolvedTitle}" di DoesTheDogDie`,
      url: `https://www.doesthedogdie.com/dddsearch?q=${encodedTitle}`,
      domain: 'doesthedogdie.com',
      sourceLabel: 'DoesTheDogDie',
    },
  ];

  const runtimeMinutes = bbfcResult.release?.durationSeconds
    ? `${Math.round(bbfcResult.release.durationSeconds / 60)} menit`
    : '';

  const synopsis =
    wikiInfo.idSummary ??
    bbfcResult.release?.synopsis ??
    (wikiInfo.extract ? splitSentences(wikiInfo.extract).slice(0, 2).join(' ') : '');

  const movieFound = Boolean(
    imdbInfo.top || wikiInfo.extract || bbfcResult.release
  );

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    checkedAt: new Date().toISOString(),
    queryTitle: year ? `${title} (${year})` : title,
    ageProfile,
    movieFound,
    movieInfo: {
      title: resolvedTitle,
      originalTitle: '',
      releaseYear: resolvedYear ?? bbfcResult.release?.releaseYear ?? '',
      director: bbfcResult.release?.directors?.[0] ?? 'Tidak tercatat',
      genres: bbfcResult.release?.genre ?? [],
      ageRating: combinedRating,
      runtime: runtimeMinutes,
      synopsis,
      posterUrl: ratingsBundle.posterUrl,
    },
    familyVerdict,
    categories: {
      sexualContent,
      nudity,
      sexualViolence,
      lgbtqContent,
    },
    ratings: ratingsBundle.ratings,
    sourceBreakdown,
    crawledSources,
    quickVerifyLinks,
    searchQueriesExecuted,
    otherPossibleMatches: imdbInfo.alternatives,
  };
}
