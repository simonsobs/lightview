export type FluxStatistic = 'median_30d' | 'median_all_time' | 'latest';

export type FluxFilter = {
  flux_frequency: number;
  flux_statistic?: FluxStatistic;
  min_flux_mjy?: number;
  max_flux_mjy?: number;
};

export type FluxSummary = {
  median_mjy: number;
  all_time_median_mjy: number;
  latest_flux_mjy: number;
  all_time_sample_count: number;
  window_end: string;
  sample_count: number;
};

type SourceBase<Coordinate extends number | null = number> = {
  source_id: string;
  ra: Coordinate;
  dec: Coordinate;
};

export type SkyPosition = { ra: number; dec: number };

export function hasPosition<
  T extends { ra: number | null; dec: number | null },
>(source: T): source is T & SkyPosition {
  return Number.isFinite(source.ra) && Number.isFinite(source.dec);
}

export const SourceStatuses = [
  'unmatched',
  'merged',
  'external_match',
  'novel',
  'noise',
] as const;
type SourceStatus = (typeof SourceStatuses)[number];

export type SourceResponse<Coordinate extends number | null = number> =
  SourceBase<Coordinate> & {
    name: string;
    variable: boolean;
    extra?: {
      cross_matches?: { name: string }[];
      flags?: string[];
      simulation_scenario?: string | null;
      reference_name?: string | null;
      simulation_seed?: number | null;
    } | null;
    properties?: {
      median_flux: Record<string, number>;
      flux_summaries?: Record<string, FluxSummary>;
    };
  } & Partial<SourceReview>;

/** External catalog evidence for a match or the target source ID for a merge. */
export type ReviewMetadata = {
  target_source_id?: string;
  external_evidence?: {
    identifier: string;
    object_type?: string | null;
    ra?: number | null;
    dec?: number | null;
    separation_arcmin?: number | null;
    queried_at?: string;
  };
};

type SourceReview = {
  /** times are Date strings */
  first_seen: string;
  last_seen: string;
  reviewed_at?: string | null;
  status: SourceStatus;
  version: number; // should be an integer
  reviewed_by?: string | null;
  review_metadata?: ReviewMetadata | null;
};

export type UnassignedSourceResponse = SourceResponse<number | null> &
  SourceReview;

export type UnassignedSourceData = {
  source: UnassignedSourceResponse;
  flux: UnassignedFluxMeasurement[];
  position: SkyPosition | null;
  in_radius: UnassignedSourceResponse[];
  nearbyPositions: SkyPosition[];
};

/** One row of the TAP response to buildSimbadConeQueryUrl's query, whose columns are
 * [dist, main_id, ra, dec, otype, refcount]. */
export type SimbadConeMatchRow = [
  distanceDeg: number | null,
  identifier: string | null,
  ra: number | null,
  dec: number | null,
  objectType: string | null,
  referenceCount: number | null,
];

export type SimbadConeResponse = { data: SimbadConeMatchRow[] };

/** A SIMBAD cone-search match, normalized from a raw SimbadConeMatchRow into named fields.
 * ra/dec/separationArcmin stay nullable since SIMBAD can return a match without a position -
 * such a match is still valid to display/select, just not plottable on the sky map. */
export type SimbadMatch = {
  identifier: string;
  objectType: string | null;
  ra: number | null;
  dec: number | null;
  separationArcmin: number | null;
};

/** Request and response types for candidate reviews. LightServe records the reviewer
 * from the authenticated session. */
export type ReviewOutcome = 'external_match' | 'novel' | 'noise';

export type ExternalMatchEvidence = {
  identifier: string;
  object_type?: string | null;
  ra?: number | null;
  dec?: number | null;
  separation_arcmin?: number | null;
  /** ISO 8601 - required by the server's `datetime` field. */
  queried_at: string;
};

export type CandidateMergeCommand = {
  source_id: string;
  target_source_id: string;
  expected_version: number;
  reason?: string | null;
};

export type CandidateMerge = {
  source_id: string;
  target_source_id: string;
};

export type CandidateDecisionCommand = {
  source_id: string;
  expected_version: number;
  outcome: ReviewOutcome;
  external_evidence?: ExternalMatchEvidence | null;
  novel_name?: string | null;
};

export type CandidateReviewDecision = {
  source_id: string;
  outcome: ReviewOutcome;
};

export type SourcesFeedItem = SourceBase & {
  source_name: string;
  /** time is sent as a Date string */
  time: string[];
  flux: number[];
  nanoplot?: string; // added by the client, not in response
};

export type SourcesFeedResponse = {
  start: number;
  stop: number;
  frequency: number;
  total_number_of_sources: number;
  items: SourcesFeedItem[];
};

export type SourceStatistics = {
  source_id: string;
  module: string;
  frequency: number;
  /** times are sent as a Date string */
  start_time: string;
  end_time: string;
  measurement_count: number;
  min_flux: number | null;
  max_flux: number | null;
  mean_flux: number | null;
  stddev_flux: number | null;
  median_flux: number | null;
  weighted_mean_flux: number | null;
  weighted_error_on_mean_flux: number | null;
};

export type SourceSummary = Record<string, SourceStatistics>;

export type UnassignedFluxMeasurement = {
  measurement_id: string;
  frequency: number;
  module: string;
  source_id: string;
  time: string;
  ra: number;
  dec: number;
  ra_uncertainty?: number;
  dec_uncertainty?: number;
  flux: number;
  flux_err: number;
  flags: number;
  flag_overrides: number;
  extra?: {
    flags: string[];
    map_id?: string;
    simulation_scenaior?: string;
  } | null;
};

type ExtraDictionary = {
  flags: string[];
} | null;

export type BaseLightcurveMeasurements = {
  frequency: number;
  source_id: string;
  measurement_id: string[];
  /** time is sent as a Date string */
  time: string[];
  ra: number[];
  ra_uncertainty: number[];
  dec: number[];
  dec_uncertainty: number[];
  flux: number[];
  flux_err: number[];
  flags: number[];
  flag_overrides: number[];
  extra: ExtraDictionary[];
};

export type FrequencyLightcurveMeasurements = BaseLightcurveMeasurements & {
  module: string[];
};

export type InstrumentLightcurveMeasurements = BaseLightcurveMeasurements & {
  module: string;
};

type BaseLightcurveData = {
  source_id: string;
  binning_strategy: '1 day' | '7 days' | '30 days' | 'none';
};

export type BinningStrategy = BaseLightcurveData['binning_strategy'];

export type SelectionStrategy = 'frequency' | 'instrument';

export type FrequencyLightcurveData = BaseLightcurveData & {
  selection_strategy: Extract<SelectionStrategy, 'frequency'>;
  lightcurves: Record<string, FrequencyLightcurveMeasurements>;
};

export type InstrumentLightcurveData = BaseLightcurveData & {
  selection_strategy: Extract<SelectionStrategy, 'instrument'>;
  lightcurves: Record<string, InstrumentLightcurveMeasurements>;
};

/** A binned lightcurve's per-key entry is an aggregate over a time window, not a raw measurement:
 * unlike FrequencyLightcurveMeasurements/InstrumentLightcurveMeasurements, there's no
 * measurement_id, module, cutout, or extra/flags */
export type BinnedLightcurveMeasurements = {
  frequency: number;
  source_id: string;
  time: string[];
  ra: number[];
  dec: number[];
  flux: number[];
  flux_err: number[];
  binning_strategy: Exclude<BinningStrategy, 'none'>;
  start_time: string;
  end_time: string;
};

export type BinnedLightcurveData = {
  source_id: string;
  selection_strategy: SelectionStrategy;
  binning_strategy: Exclude<BinningStrategy, 'none'>;
  lightcurves: Record<string, BinnedLightcurveMeasurements>;
  start_time: string;
  end_time: string;
};

/** Literal type of possible cutout file extensions */
export type CutoutFileExtensions = 'fits' | 'png' | 'hdf5';

/** Literal type of possible light curve data file extensions */
export type DataFileExtensions = 'csv' | 'hdf5' | 'parquet';

export function isFrequencyLightcurveData(
  obj: unknown
): obj is FrequencyLightcurveData {
  if (typeof obj !== 'object' || obj === null) return false;

  if ('selection_strategy' in obj && obj.selection_strategy === 'frequency')
    return true;
  else {
    return false;
  }
}

export interface SkySource {
  sourceId: string;
  ra: number;
  dec: number;
  name: string;
  properties?: {
    median_flux: Record<string, number>;
    flux_summaries?: Record<string, FluxSummary>;
  };
}
