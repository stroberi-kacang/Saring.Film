import type { PlatformRating } from '../src/types/advisory.ts';

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const CURL_UA = 'curl/8.5.0';

function normalizeStr(input: string): string {
  return input
    .toLowerCase()
    .replace(/\(\d{4}\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function slugifyHyphen(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function slugifyUnderscore(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function formatCountId(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  }
  return count.toLocaleString('id-ID');
}

function extractAllJsonLd(html: string): Array<Record<string, unknown>> {
  const results: Array<Record<string, unknown>> = [];
  const matches = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const m of matches) {
    try {
      const cleaned = m[1]
        .replace(/\/\*\s*<!\[CDATA\[\s*\*\//g, '')
        .replace(/\/\*\s*\]\]>\s*\*\//g, '')
        .trim();
      const parsed = JSON.parse(cleaned) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === 'object') {
            results.push(item as Record<string, unknown>);
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        results.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Ignore invalid JSON-LD blocks
    }
  }
  return results;
}

async function fetchImdbRating(
  title: string,
  imdbId?: string
): Promise<PlatformRating> {
  const fallbackUrl = `https://www.imdb.com/find/?q=${encodeURIComponent(title)}&s=tt`;
  if (!imdbId) {
    return {
      id: 'imdb',
      name: 'IMDb',
      domain: 'imdb.com',
      available: false,
      url: fallbackUrl,
      scoreText: 'N/A',
      scaleText: '/ 10',
      normalizedPercent: null,
      sentimentLabel: 'ID film belum terdeteksi',
    };
  }

  const pageUrl = `https://www.imdb.com/title/${imdbId}/`;
  try {
    const endpoint = `https://p.media-imdb.com/static-content/documents/v1/title/${encodeURIComponent(
      imdbId
    )}/ratings%3Fjsonp=imdb.rating.run:imdb.api.title.ratings/data.json`;
    const res = await fetch(endpoint, {
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const raw = await res.text();
    const jsonMatch = raw.match(/imdb\.rating\.run\(([\s\S]*)\)\s*;?\s*$/);
    if (!jsonMatch) throw new Error('Invalid JSONP');

    const payload = JSON.parse(jsonMatch[1]) as {
      resource?: { rating?: number; ratingCount?: number };
    };
    const rating = payload.resource?.rating;
    const count = payload.resource?.ratingCount;

    if (typeof rating !== 'number' || Number.isNaN(rating)) {
      throw new Error('No rating');
    }

    return {
      id: 'imdb',
      name: 'IMDb',
      domain: 'imdb.com',
      available: true,
      url: pageUrl,
      scoreText: rating.toFixed(1),
      scaleText: '/ 10',
      normalizedPercent: Math.min(100, Math.max(0, Math.round(rating * 10))),
      voteCountText:
        typeof count === 'number' && count > 0
          ? `${formatCountId(count)} suara`
          : undefined,
      sentimentLabel:
        rating >= 7.5
          ? 'Sangat Tinggi'
          : rating >= 6.0
            ? 'Cukup Baik'
            : 'Kurang Memuaskan',
    };
  } catch {
    return {
      id: 'imdb',
      name: 'IMDb',
      domain: 'imdb.com',
      available: false,
      url: pageUrl,
      scoreText: 'N/A',
      scaleText: '/ 10',
      normalizedPercent: null,
      sentimentLabel: 'Skor belum tersedia',
    };
  }
}

async function fetchLetterboxdRating(
  title: string,
  year?: string,
  imdbId?: string
): Promise<{
  rating: PlatformRating;
  discoveredTmdbId?: string;
  discoveredPoster?: string;
}> {
  const candidates: string[] = [];
  if (imdbId) {
    candidates.push(`https://letterboxd.com/imdb/${encodeURIComponent(imdbId)}/`);
  }
  const slug = slugifyHyphen(title);
  if (year && slug) {
    candidates.push(`https://letterboxd.com/film/${slug}-${year}/`);
  }
  if (slug) {
    candidates.push(`https://letterboxd.com/film/${slug}/`);
  }

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' },
        signal: AbortSignal.timeout(5500),
      });
      if (!res.ok) continue;

      const html = await res.text();
      const blocks = extractAllJsonLd(html);
      const movieBlock = blocks.find(
        (b) => b['@type'] === 'Movie' || b.aggregateRating
      );
      if (!movieBlock) continue;

      // If guessing slug without IMDb redirect, check year matches roughly
      if (!url.includes('/imdb/') && year) {
        const created = String(movieBlock.dateCreated ?? '');
        const createdYear = created.slice(0, 4);
        if (
          createdYear &&
          /^\d{4}$/.test(createdYear) &&
          Math.abs(Number(createdYear) - Number(year)) > 1
        ) {
          continue;
        }
      }

      const tmdbMatch = html.match(/themoviedb\.org\/movie\/(\d+)/);
      const discoveredTmdbId = tmdbMatch?.[1];
      const discoveredPoster =
        typeof movieBlock.image === 'string' ? movieBlock.image : undefined;

      const agg = movieBlock.aggregateRating as
        | { ratingValue?: number | string; ratingCount?: number | string }
        | undefined;
      const val = agg?.ratingValue !== undefined ? Number(agg.ratingValue) : NaN;
      const count = agg?.ratingCount !== undefined ? Number(agg.ratingCount) : 0;

      if (!Number.isNaN(val) && val > 0) {
        const canonicalUrl =
          typeof movieBlock['@id'] === 'string' ? movieBlock['@id'] : res.url;
        return {
          discoveredTmdbId,
          discoveredPoster,
          rating: {
            id: 'letterboxd',
            name: 'Letterboxd',
            domain: 'letterboxd.com',
            available: true,
            url: canonicalUrl,
            scoreText: val.toFixed(2),
            scaleText: '/ 5',
            normalizedPercent: Math.min(
              100,
              Math.max(0, Math.round((val / 5) * 100))
            ),
            voteCountText:
              count > 0 ? `${formatCountId(count)} rating` : undefined,
            sentimentLabel:
              val >= 3.8
                ? 'Favorit Komunitas'
                : val >= 3.2
                  ? 'Positif'
                  : 'Beragam',
          },
        };
      }
    } catch {
      // Try next candidate
    }
  }

  return {
    rating: {
      id: 'letterboxd',
      name: 'Letterboxd',
      domain: 'letterboxd.com',
      available: false,
      url: `https://letterboxd.com/search/${encodeURIComponent(title)}/`,
      scoreText: 'N/A',
      scaleText: '/ 5',
      normalizedPercent: null,
      sentimentLabel: 'Skor belum tersedia',
    },
  };
}

async function fetchRottenTomatoesRating(
  title: string,
  year?: string
): Promise<PlatformRating> {
  const normTarget = normalizeStr(title);
  const targetYear = year ? Number(year) : undefined;
  const candidateUrls: string[] = [];

  try {
    const searchUrl = `https://www.rottentomatoes.com/search?search=${encodeURIComponent(
      title
    )}`;
    const sRes = await fetch(searchUrl, {
      headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' },
      signal: AbortSignal.timeout(5500),
    });
    if (sRes.ok) {
      const sHtml = await sRes.text();
      const rows =
        sHtml.match(/<search-page-media-row[\s\S]*?<\/search-page-media-row>/g) ??
        [];

      let bestUrl: string | undefined;
      let bestScore = -999;

      for (const row of rows) {
        const hrefMatch = row.match(/href="(https:\/\/www\.rottentomatoes\.com\/m\/[^"]+)"/);
        if (!hrefMatch) continue;
        const href = hrefMatch[1];

        const titleMatch = row.match(/data-qa="info-name"[^>]*>([\s\S]*?)<\/a>/i);
        const rowTitle = titleMatch
          ? titleMatch[1].replace(/<[^>]+>/g, '').trim()
          : '';
        const normRowTitle = normalizeStr(rowTitle);

        const yrMatch = row.match(/release-year="(\d{4})"/);
        const rowYear = yrMatch ? Number(yrMatch[1]) : undefined;

        let score = 0;
        if (normRowTitle === normTarget) score += 120;
        else if (
          normRowTitle.includes(normTarget) ||
          normTarget.includes(normRowTitle)
        ) {
          score += 45;
        } else {
          continue;
        }

        if (targetYear && rowYear) {
          const diff = Math.abs(targetYear - rowYear);
          if (diff === 0) score += 90;
          else if (diff === 1) score += 50;
          else if (diff <= 2) score += 10;
          else score -= 60;
        }

        if (row.includes('tomatometer-score="')) score += 10;

        if (score > bestScore) {
          bestScore = score;
          bestUrl = href;
        }
      }

      if (bestUrl && bestScore >= 40) {
        candidateUrls.push(bestUrl);
      }
    }
  } catch {
    // Fallback to direct slug guesses
  }

  const underSlug = slugifyUnderscore(title);
  if (underSlug) {
    if (year) candidateUrls.push(`https://www.rottentomatoes.com/m/${underSlug}_${year}`);
    candidateUrls.push(`https://www.rottentomatoes.com/m/${underSlug}`);
  }

  for (const url of [...new Set(candidateUrls)]) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' },
        signal: AbortSignal.timeout(5500),
      });
      if (!res.ok) continue;
      const html = await res.text();
      const blocks = extractAllJsonLd(html);
      const movieBlock = blocks.find((b) => b['@type'] === 'Movie');
      if (!movieBlock) continue;

      if (year && typeof movieBlock.datePublished === 'string') {
        const pubYear = movieBlock.datePublished.slice(0, 4);
        if (
          /^\d{4}$/.test(pubYear) &&
          Math.abs(Number(pubYear) - Number(year)) > 2
        ) {
          continue;
        }
      }

      const agg = movieBlock.aggregateRating as
        | { ratingValue?: string | number; ratingCount?: number }
        | undefined;
      const tomatometer =
        agg?.ratingValue !== undefined ? Number(agg.ratingValue) : NaN;
      const reviewCount =
        typeof agg?.ratingCount === 'number' ? agg.ratingCount : 0;

      const audMatch =
        html.match(/"audienceScore":\{[^}]*"scorePercent":"(\d{1,3})%"/i) ??
        html.match(/slot="audienceScore"[^>]*>\s*(\d{1,3})%/i);
      const audienceScore = audMatch ? Number(audMatch[1]) : undefined;
      const isCertified =
        /certified["']?\s*[:=]\s*true/i.test(html) ||
        /criticsScore[^>]*certified/i.test(html) ||
        /certified_fresh/i.test(html);

      if (!Number.isNaN(tomatometer)) {
        const sentiment =
          isCertified && tomatometer >= 75
            ? 'Certified Fresh'
            : tomatometer >= 60
              ? 'Fresh'
              : 'Rotten';

        return {
          id: 'rotten_tomatoes',
          name: 'Rotten Tomatoes',
          domain: 'rottentomatoes.com',
          available: true,
          url,
          scoreText: `${tomatometer}%`,
          scaleText: 'Tomatometer',
          normalizedPercent: Math.min(100, Math.max(0, tomatometer)),
          voteCountText:
            reviewCount > 0 ? `${formatCountId(reviewCount)} ulasan` : undefined,
          sentimentLabel: sentiment,
          secondaryLabel:
            audienceScore !== undefined ? 'Popcornmeter' : undefined,
          secondaryValue:
            audienceScore !== undefined ? `${audienceScore}%` : undefined,
        };
      }
    } catch {
      // Try next candidate
    }
  }

  return {
    id: 'rotten_tomatoes',
    name: 'Rotten Tomatoes',
    domain: 'rottentomatoes.com',
    available: false,
    url: `https://www.rottentomatoes.com/search?search=${encodeURIComponent(
      title
    )}`,
    scoreText: 'N/A',
    scaleText: 'Tomatometer',
    normalizedPercent: null,
    sentimentLabel: 'Skor belum tersedia',
  };
}

async function fetchTmdbRating(
  title: string,
  year?: string,
  tmdbId?: string
): Promise<{ rating: PlatformRating; posterUrl?: string }> {
  const candidateUrls: string[] = [];
  if (tmdbId) {
    candidateUrls.push(`https://www.themoviedb.org/movie/${tmdbId}?language=en-US`);
  }

  if (candidateUrls.length === 0) {
    try {
      const searchUrl = `https://www.themoviedb.org/search/movie?query=${encodeURIComponent(
        title
      )}&language=en-US`;
      const sRes = await fetch(searchUrl, {
        headers: { 'User-Agent': CURL_UA, 'Accept-Language': 'en-US,en;q=0.9' },
        signal: AbortSignal.timeout(5500),
      });
      if (sRes.ok) {
        const sHtml = await sRes.text();
        const cards = sHtml.match(/<div class="card v4 tight">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g) ?? [];
        const normTarget = normalizeStr(title);
        const targetYear = year ? Number(year) : undefined;
        let bestHref: string | undefined;
        let bestScore = -999;

        for (const card of cards) {
          const hrefMatch = card.match(/href="(\/movie\/\d+[^"]*)"/);
          const titleMatch = card.match(/<h2>([^<]+)<\/h2>/);
          const dateMatch = card.match(/release_date[^>]*>([^<]+)</);
          if (!hrefMatch) continue;
          const cTitle = titleMatch ? titleMatch[1].trim() : '';
          const normCard = normalizeStr(cTitle);
          const yrMatch = dateMatch?.[1]?.match(/(\d{4})/);
          const cYear = yrMatch ? Number(yrMatch[1]) : undefined;

          let score = 0;
          if (normCard === normTarget) score += 100;
          else if (normCard.includes(normTarget) || normTarget.includes(normCard)) score += 40;
          else continue;

          if (targetYear && cYear) {
            const diff = Math.abs(targetYear - cYear);
            if (diff === 0) score += 80;
            else if (diff === 1) score += 40;
            else score -= 50;
          }

          if (score > bestScore) {
            bestScore = score;
            bestHref = hrefMatch[1];
          }
        }

        if (bestHref) {
          const cleanPath = bestHref.split('?')[0];
          candidateUrls.push(`https://www.themoviedb.org${cleanPath}?language=en-US`);
        } else {
          const firstLink = sHtml.match(/href="(\/movie\/\d+[^"]*)"/);
          if (firstLink) {
            const cleanPath = firstLink[1].split('?')[0];
            candidateUrls.push(`https://www.themoviedb.org${cleanPath}?language=en-US`);
          }
        }
      }
    } catch {
      // Ignore TMDb search error
    }
  }

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': CURL_UA, 'Accept-Language': 'en-US,en;q=0.9' },
        signal: AbortSignal.timeout(5500),
      });
      if (!res.ok) continue;
      const html = await res.text();
      const blocks = extractAllJsonLd(html);
      const movieBlock = blocks.find((b) => b['@type'] === 'Movie');
      const agg = movieBlock?.aggregateRating as
        | { ratingValue?: number; ratingCount?: number }
        | undefined;

      const pctMatch = html.match(/data-percent="([\d.]+)"/);
      const rawRating =
        typeof agg?.ratingValue === 'number' ? agg.ratingValue : undefined;
      const pct = pctMatch
        ? Math.round(Number(pctMatch[1]))
        : rawRating !== undefined
          ? Math.round(rawRating * 10)
          : NaN;

      const count =
        typeof agg?.ratingCount === 'number' ? agg.ratingCount : 0;
      const canonicalUrl =
        typeof movieBlock?.url === 'string'
          ? movieBlock.url
          : url.replace('?language=en-US', '');
      const posterUrl =
        typeof movieBlock?.image === 'string' ? movieBlock.image : undefined;

      if (!Number.isNaN(pct) && pct > 0) {
        return {
          posterUrl,
          rating: {
            id: 'tmdb',
            name: 'TheMovieDB',
            domain: 'themoviedb.org',
            available: true,
            url: canonicalUrl,
            scoreText: `${pct}%`,
            scaleText: 'User Score',
            normalizedPercent: Math.min(100, Math.max(0, pct)),
            voteCountText:
              count > 0 ? `${formatCountId(count)} suara` : undefined,
            sentimentLabel:
              pct >= 75
                ? 'Sangat Disukai'
                : pct >= 60
                  ? 'Disukai'
                  : 'Campuran',
            secondaryLabel: rawRating ? 'Skala 10' : undefined,
            secondaryValue: rawRating ? `${rawRating.toFixed(1)}/10` : undefined,
          },
        };
      }
    } catch {
      // Ignore TMDb detail fetch failure
    }
  }

  return {
    rating: {
      id: 'tmdb',
      name: 'TheMovieDB',
      domain: 'themoviedb.org',
      available: false,
      url: `https://www.themoviedb.org/search/movie?query=${encodeURIComponent(
        title
      )}`,
      scoreText: 'N/A',
      scaleText: 'User Score',
      normalizedPercent: null,
      sentimentLabel: 'Skor belum tersedia',
    },
  };
}

async function fetchMetacriticRating(
  title: string,
  year?: string
): Promise<PlatformRating> {
  const normTarget = normalizeStr(title);
  const targetYear = year ? Number(year) : undefined;
  const candidateSlugs: string[] = [];

  try {
    const apiUrl = `https://backend.metacritic.com/finder/metacritic/search/${encodeURIComponent(
      title
    )}/web?apiKey=1MOZgmNFxvmljaQR1X9KAij9Mo4xAY3u&mcoTypeId=2&limit=8`;
    const sRes = await fetch(apiUrl, {
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(4500),
    });
    if (sRes.ok) {
      const sJson = (await sRes.json()) as {
        data?: {
          items?: Array<{
            title?: string;
            slug?: string;
            releaseDate?: string;
            criticScoreSummary?: { score?: number | null };
          }>;
        };
      };
      const items = sJson.data?.items ?? [];
      let bestSlug: string | undefined;
      let bestScore = -999;

      for (const it of items) {
        if (!it.slug || !it.title) continue;
        const normItem = normalizeStr(it.title);
        const itemYear = it.releaseDate
          ? Number(it.releaseDate.slice(0, 4))
          : undefined;

        let score = 0;
        if (normItem === normTarget) score += 120;
        else if (normItem.includes(normTarget) || normTarget.includes(normItem)) {
          score += 40;
        } else {
          continue;
        }

        if (targetYear && itemYear) {
          const diff = Math.abs(targetYear - itemYear);
          if (diff === 0) score += 90;
          else if (diff === 1) score += 50;
          else score -= 60;
        }

        if (typeof it.criticScoreSummary?.score === 'number') score += 15;

        if (score > bestScore) {
          bestScore = score;
          bestSlug = it.slug;
        }
      }

      if (bestSlug && bestScore >= 40) {
        candidateSlugs.push(bestSlug);
      }
    }
  } catch {
    // Fallback to direct slug guesses
  }

  const slug = slugifyHyphen(title);
  if (slug) {
    if (year) candidateSlugs.push(`${slug}-${year}`);
    candidateSlugs.push(slug);
  }

  for (const s of [...new Set(candidateSlugs)]) {
    const url = `https://www.metacritic.com/movie/${s}/`;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' },
        signal: AbortSignal.timeout(5500),
      });
      if (!res.ok) continue;
      const html = await res.text();
      const blocks = extractAllJsonLd(html);
      const movieBlock = blocks.find((b) => b['@type'] === 'Movie');
      if (!movieBlock) continue;

      if (year && typeof movieBlock.datePublished === 'string') {
        const pubYear = movieBlock.datePublished.slice(0, 4);
        if (
          /^\d{4}$/.test(pubYear) &&
          Math.abs(Number(pubYear) - Number(year)) > 2
        ) {
          continue;
        }
      }

      const agg = movieBlock.aggregateRating as
        | { ratingValue?: number; reviewCount?: number }
        | undefined;
      const metascore =
        typeof agg?.ratingValue === 'number' ? Math.round(agg.ratingValue) : NaN;
      const reviewCount =
        typeof agg?.reviewCount === 'number' ? agg.reviewCount : 0;

      const userMatch = html.match(
        /(?:aria-label|title)="User score ([\d.]+) out of 10"/i
      );
      const userScore = userMatch ? Number(userMatch[1]) : undefined;

      if (!Number.isNaN(metascore) && metascore > 0) {
        return {
          id: 'metacritic',
          name: 'Metacritic',
          domain: 'metacritic.com',
          available: true,
          url,
          scoreText: `${metascore}`,
          scaleText: '/ 100',
          normalizedPercent: Math.min(100, Math.max(0, metascore)),
          voteCountText:
            reviewCount > 0 ? `${formatCountId(reviewCount)} kritikus` : undefined,
          sentimentLabel:
            metascore >= 61
              ? 'Umumnya Positif'
              : metascore >= 40
                ? 'Beragam'
                : 'Negatif',
          secondaryLabel:
            userScore !== undefined && userScore > 0 ? 'User Score' : undefined,
          secondaryValue:
            userScore !== undefined && userScore > 0
              ? `${userScore.toFixed(1)}/10`
              : undefined,
        };
      }
    } catch {
      // Try next slug
    }
  }

  return {
    id: 'metacritic',
    name: 'Metacritic',
    domain: 'metacritic.com',
    available: false,
    url: `https://www.metacritic.com/search/${encodeURIComponent(title)}/`,
    scoreText: 'N/A',
    scaleText: '/ 100',
    normalizedPercent: null,
    sentimentLabel: 'Skor belum tersedia',
  };
}

export async function fetchAllMovieRatings(
  title: string,
  year?: string,
  imdbId?: string
): Promise<{ ratings: PlatformRating[]; posterUrl?: string }> {
  const [imdbRating, letterboxdRes, rtRating, mcRating] = await Promise.all([
    fetchImdbRating(title, imdbId),
    fetchLetterboxdRating(title, year, imdbId),
    fetchRottenTomatoesRating(title, year),
    fetchMetacriticRating(title, year),
  ]);

  const tmdbRes = await fetchTmdbRating(
    title,
    year,
    letterboxdRes.discoveredTmdbId
  );

  return {
    ratings: [
      imdbRating,
      letterboxdRes.rating,
      rtRating,
      tmdbRes.rating,
      mcRating,
    ],
    posterUrl: tmdbRes.posterUrl ?? letterboxdRes.discoveredPoster,
  };
}
