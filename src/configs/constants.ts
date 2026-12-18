import type { FluxStatistic, FluxSummary } from '../types';
import { BinningStrategy } from '../types';

export const DEFAULT_NEARBY_SOURCE_RADIUS = 1.5;

export const DEFAULT_NANOPLOT_LAYOUT = {
  width: 400,
  height: 250,
  staticPlot: true,
  xaxis: {
    showticklabels: false,
    showgrid: false,
  },
  yaxis: {
    showticklabels: false,
    showgrid: false,
  },
};

export const DEFAULT_NANOPLOT_X_TRANSFORM = 0.8;
export const DEFAULT_NANOPLOT_Y_TRANSFORM = 0.75;

export const DEFAULT_SOURCES_PER_PAGE = Number(
  import.meta.env.VITE_DEFAULT_SOURCES_PER_PAGE
);

export const CUTOUT_EXT_OPTIONS = ['png', 'fits', 'hdf5'];

export const DATA_EXT_OPTIONS = ['parquet', 'hdf5', 'csv'];

export const BINNING_STRATEGY_OPTIONS: Exclude<BinningStrategy, 'none'>[] = [
  '1 day',
  '7 days',
  '30 days',
];

export const DEFAULT_BINNING_STRATEGY: Exclude<BinningStrategy, 'none'> =
  '7 days';

export const DEFAULT_PLOT_LAYOUT = {
  width: 1280,
  height: 500,
};

export const DEFAULT_HOMEPAGE_PLOT_LAYOUT = {
  width: DEFAULT_PLOT_LAYOUT.width * 0.75,
  height: DEFAULT_PLOT_LAYOUT.height * 0.75,
};

/** Horizontal FOV (degrees) the all-sky map zooms to after a "Search by catalog via SIMBAD" lookup */
export const CATALOG_SEARCH_FOV_DEG = 10;

/** Radius of the SIMBAD cone search linked out to from a catalog-search result's map popup. */
export const CATALOG_SEARCH_CONE_RADIUS_ARCMIN = 5;

/** How much wider than the cone's diameter the all-sky map's shorter side is zoomed to after a
 * cone search, so the drawn cone has some breathing room inside the view. */
export const CONE_SEARCH_FOV_MARGIN = 1.25;

/** How long to wait on each SIMBAD host before moving on to the next one. Kept short because a
 * host that's down tends to hang rather than refuse the connection. */
export const SIMBAD_HOST_TIMEOUT_MS = 8000;

/** Search/beam radius used for unassigned-source cross-matching (SIMBAD cone search, nearby
 * unassigned sources, and the sky plot's dashed beam circle). */
export const UNASSIGNED_BEAM_RADIUS_ARCMIN = 2.0;

export const APP_TITLE_CONFIG: {
  orgName: string | undefined;
  appName: string;
} = {
  orgName: (import.meta.env.VITE_ORGANIZATION_NAME as string) ?? undefined,
  appName: (import.meta.env.VITE_APP_NAME as string) ?? 'Light Curve Viewer',
};

export const IS_AUTH_ENABLED: boolean =
  (import.meta.env.VITE_AUTH_ENABLED as string) === 'true';
export const IS_CROSSMATCH_ENABLED: boolean =
  (import.meta.env.VITE_CROSSMATCH_ENABLED as string) === 'true';

export const CONTACT_EMAIL =
  (import.meta.env.VITE_CONTACT_EMAIL as string) ?? 'noop';

export const FLUX_STATISTICS = {
  median_30d: { label: '30-day median flux', field: 'median_mjy' },
  median_all_time: {
    label: 'All-time median flux',
    field: 'all_time_median_mjy',
  },
  latest: { label: 'Latest flux measurement', field: 'latest_flux_mjy' },
} satisfies Record<FluxStatistic, { label: string; field: keyof FluxSummary }>;
