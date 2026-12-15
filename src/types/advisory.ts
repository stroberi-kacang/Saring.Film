export type ChildAgeProfile =
  | 'under_7'
  | 'age_7_12'
  | 'age_13_16'
  | 'all_minors';

export type SeverityLevel = 'NONE' | 'MILD' | 'MODERATE' | 'SEVERE' | 'UNKNOWN';

export type VerdictCode = 'SAFE' | 'CAUTION' | 'UNSAFE' | 'UNKNOWN';

export interface CategoryAssessment {
  severity: SeverityLevel;
  detected: boolean;
  summary: string;
  details: string[];
  contextNote: string;
}

export interface SourceFinding {
  sourceName: string;
  domain: string;
  ratingLabel: string;
  sexualContentNote: string;
  nudityNote: string;
  sexualViolenceNote: string;
  lgbtqNote?: string;
  credibilityType: string;
}

export interface CrawledSourceLink {
  title: string;
  url: string;
  domain: string;
  sourceLabel: string;
}

export interface DisambiguationOption {
  title: string;
  year: string;
  note: string;
}

export type PlatformRatingId =
  | 'imdb'
  | 'letterboxd'
  | 'rotten_tomatoes'
  | 'tmdb'
  | 'metacritic';

export interface PlatformRating {
  id: PlatformRatingId;
  name: string;
  domain: string;
  available: boolean;
  url: string;
  scoreText: string;
  scaleText: string;
  normalizedPercent: number | null;
  voteCountText?: string;
  sentimentLabel?: string;
  secondaryLabel?: string;
  secondaryValue?: string;
}

export interface MovieAdvisoryReport {
  id: string;
  checkedAt: string;
  queryTitle: string;
  ageProfile: ChildAgeProfile;
  movieFound: boolean;
  movieInfo: {
    title: string;
    originalTitle: string;
    releaseYear: string;
    director: string;
    genres: string[];
    ageRating: string;
    runtime: string;
    synopsis: string;
    posterUrl?: string;
  };
  familyVerdict: {
    verdictCode: VerdictCode;
    safeForFamilyWithMinors: boolean;
    label: string;
    headline: string;
    recommendation: string;
  };
  categories: {
    sexualContent: CategoryAssessment;
    nudity: CategoryAssessment;
    sexualViolence: CategoryAssessment;
    lgbtqContent?: CategoryAssessment;
  };
  ratings?: PlatformRating[];
  sourceBreakdown: SourceFinding[];
  crawledSources: CrawledSourceLink[];
  quickVerifyLinks: CrawledSourceLink[];
  searchQueriesExecuted: string[];
  otherPossibleMatches: DisambiguationOption[];
}
