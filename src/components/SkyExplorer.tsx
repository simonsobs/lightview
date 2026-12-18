import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router';
import { ColumnDef, InitialTableState } from '@tanstack/react-table';
import AllSkyMap from './AllSkyMap';
import SourceFluxFilter from './SourceFluxFilter';
import { frequencyKey } from '../configs/socolors';
import {
  SkySource,
  DataFileExtensions,
  FluxFilter,
  hasPosition,
} from '../types';
import { DATA_EXT_OPTIONS, FLUX_STATISTICS } from '../configs/constants';
import { Table } from './Table';
import { DownloadIcon } from './icons/DownloadIcon';
import { LinkOutIcon } from './icons/LinkOutIcon';
import { prefersReducedMotion } from '../utils/prefersReducedMotion';
import { lightcurveApi } from '../api/client';
import { useSkyTarget } from '../contexts/SkyTargetContext';
import { AladinLoadStatus } from '../utils/initAladin';
import { coneSearchResultsPath, isWithinCone } from '../utils/coneSearch';
import './styles/sky-explorer.css';

export interface SkyExplorerProps {
  sources: SkySource[];
  bands: Set<string>;
  onSourceClick: (id: string) => void;
  title?: string;
  subtitle?: string;
  height?: number;
}

const EMPTY_SOURCES: SkySource[] = [];

// At the default all-sky zoom every source is in view.
const TABLE_INITIAL_STATE: InitialTableState = {
  pagination: { pageSize: 25 },
};

// Name isn't here since its cell needs SkyExplorer's preview handler; see `columns` below.
const POSITION_COLUMNS: ColumnDef<SkySource>[] = [
  {
    header: 'RA (deg)',
    accessorFn: (row) => row.ra,
    cell: ({ row }) => (
      <span title={String(row.original.ra)}>{row.original.ra.toFixed(3)}</span>
    ),
    size: 100,
  },
  {
    header: 'Dec (deg)',
    accessorFn: (row) => row.dec,
    cell: ({ row }) => (
      <span title={String(row.original.dec)}>
        {row.original.dec.toFixed(3)}
      </span>
    ),
    size: 100,
  },
];

/**
 * Renders the all-sky map and, below it, a table of the sources that are both within the map's
 * current field of view and pass its active flux filter. Owns the state shared between the two so
 * that map interactions only re-render this subtree, not the rest of the home page (Main.tsx).
 */
export function SkyExplorer({
  sources,
  bands,
  onSourceClick,
  title = 'Sources by position',
  subtitle = "Click a source's marker to preview its light curve",
  height,
}: SkyExplorerProps) {
  const [fluxFilter, setFluxFilter] = useState<FluxFilter | null>(null);
  const [filterResult, setFilterResult] = useState<{
    filter: FluxFilter;
    sources: SkySource[];
    error?: string;
  } | null>(null);
  useEffect(() => {
    if (!fluxFilter) return;
    let active = true;
    lightcurveApi.getSources(fluxFilter).then(
      (rows) => {
        if (!active) return;
        setFilterResult({
          filter: fluxFilter,
          sources: rows.filter(hasPosition).map((row) => ({
            sourceId: row.source_id,
            name: row.name,
            ra: row.ra,
            dec: row.dec,
            properties: row.properties,
          })),
        });
      },
      (error: unknown) => {
        if (active)
          setFilterResult({
            filter: fluxFilter,
            sources: [],
            error: error instanceof Error ? error.message : String(error),
          });
      }
    );
    return () => {
      active = false;
    };
  }, [fluxFilter]);
  const frequency = fluxFilter?.flux_frequency;
  const statistic = fluxFilter?.flux_statistic ?? 'median_30d';
  const { label: fluxLabel, field: fluxField } = FLUX_STATISTICS[statistic];
  const appliedBand = frequency === undefined ? '' : frequencyKey(frequency);
  const clearFilter = useCallback(() => setFluxFilter(null), []);
  const visibleSources = fluxFilter
    ? filterResult?.filter === fluxFilter
      ? filterResult.sources
      : EMPTY_SOURCES
    : sources;

  const mapSources = useMemo(() => {
    if (visibleSources === sources || !visibleSources.length) return sources;
    const known = new Set(sources.map((source) => source.sourceId));
    const added = visibleSources.filter(
      (source) => !known.has(source.sourceId)
    );
    return added.length ? [...sources, ...added] : sources;
  }, [sources, visibleSources]);

  // Ids of every source (filtered or not) within the map's current field of view, reported by
  // AllSkyMap once the camera settles after a pan/zoom/resize. null until Aladin has
  // initialized, meaning "treat every source as in view".
  const [inViewIds, setInViewIds] = useState<Set<string> | null>(null);
  const [dataDownloadExt, setDataDownloadExt] = useState(DATA_EXT_OPTIONS[0]);

  // A cone search normally moves the map, which then filters the table by its field of view.
  // When the map couldn't load, nothing would visibly happen, so the table is filtered by the
  // cone itself instead, until the user clears it. If Aladin finishes loading late, the map takes
  // the search over again (see AllSkyMap's skyTarget effect) and this switches itself off.
  const [mapStatus, setMapStatus] = useState<AladinLoadStatus>('loading');
  const { skyTarget } = useSkyTarget();
  const [clearedConeRequestId, setClearedConeRequestId] = useState<
    number | null
  >(null);
  const fallbackCone =
    mapStatus === 'failed' &&
    skyTarget?.kind === 'cone' &&
    skyTarget.requestId !== clearedConeRequestId
      ? skyTarget
      : null;

  const sourcesInView = useMemo(() => {
    if (fallbackCone) {
      return visibleSources.filter((s) => isWithinCone(s, fallbackCone));
    }
    return inViewIds
      ? visibleSources.filter((s) => inViewIds.has(s.sourceId))
      : visibleSources;
  }, [visibleSources, inViewIds, fallbackCone]);

  // Lets React render the (possibly large) table update at a lower priority than the map, so
  // re-sorting/re-rendering rows never blocks interacting with Aladin.
  const deferredSourcesInView = useDeferredValue(sourcesInView);

  const mapRef = useRef<HTMLDivElement>(null);

  // Opens the same lightcurve preview a map marker click does, then scrolls the map back into
  // view; makes clear to the user that the lightcurve preview has opened
  const handlePreview = useCallback(
    (sourceId: string) => {
      onSourceClick(sourceId);
      mapRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [onSourceClick]
  );

  // Only changes when a filter is applied/cleared or when download extension
  // selector changes; handlePreview is stable, since Main's onSourceClick is
  const columns = useMemo<ColumnDef<SkySource>[]>(() => {
    return [
      {
        header: 'Name',
        accessorFn: (row) => row.name,
        cell: ({ row }) => (
          <button
            type="button"
            className="source-name-btn text-so-blue"
            title="Preview light curve"
            onClick={() => handlePreview(row.original.sourceId)}
          >
            {row.original.name}
          </button>
        ),
        size: 100,
        enableSorting: false,
      },
      ...POSITION_COLUMNS,
      {
        header:
          frequency === undefined
            ? 'Flux'
            : `${fluxLabel}, ${frequency} GHz (mJy)`,
        accessorFn: (row) => {
          const summary = row.properties?.flux_summaries?.[appliedBand];
          return (
            summary?.[fluxField] ??
            (statistic === 'median_30d'
              ? row.properties?.median_flux[appliedBand]
              : undefined)
          );
        },
        cell: ({ row, getValue }) => {
          const flux = getValue<number | undefined>();
          const windowEnd =
            row.original.properties?.flux_summaries?.[appliedBand]?.window_end;
          return flux == null ? (
            'No data'
          ) : (
            <span
              title={
                windowEnd ? `Latest usable observation ${windowEnd}` : undefined
              }
            >
              {flux.toFixed(3)}
            </span>
          );
        },
        enableSorting: appliedBand === '' ? false : true,
      },
      {
        id: 'sourcePage',
        header: 'Source Page',
        cell: ({ row }) => (
          <Link
            className="text-so-blue"
            target="_blank"
            to={`/source/${row.original.sourceId}`}
            aria-label={`Open ${row.original.name} source page in a new tab`}
            title="Open source page in a new tab"
          >
            <LinkOutIcon width={14} height={14} />
          </Link>
        ),
        size: 60,
        enableSorting: false,
      },
      {
        id: 'download',
        header: () => (
          <label className="main-table-download">
            Download as{' '}
            <select
              className="select-data-format"
              value={dataDownloadExt}
              onChange={(e) => setDataDownloadExt(e.target.value)}
            >
              {DATA_EXT_OPTIONS.map((ext) => (
                <option key={ext} value={ext}>
                  {ext.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
        ),
        cell: ({ row }) => (
          <button
            type="button"
            className="table-download-btn main-page-table"
            aria-label={`Download ${row.original.name} data as ${dataDownloadExt}`}
            onClick={() =>
              void lightcurveApi.downloadTableData(
                row.original.sourceId,
                dataDownloadExt as DataFileExtensions
              )
            }
          >
            <DownloadIcon width={12} height={12} />
          </button>
        ),
        size: 100,
        enableSorting: false,
      },
    ];
  }, [
    appliedBand,
    frequency,
    fluxLabel,
    fluxField,
    statistic,
    handlePreview,
    dataDownloadExt,
  ]);

  return (
    <>
      <div ref={mapRef}>
        <div className="all-sky-header">
          <div className="title-container">
            <p className="title-text">{title}</p>
            {mapStatus !== 'failed' && (
              <p className="subtitle-text">{subtitle}</p>
            )}
          </div>
          <SourceFluxFilter
            totalCount={mapSources.length}
            bands={bands}
            visibleCount={visibleSources.length}
            filter={fluxFilter}
            onApply={setFluxFilter}
            onClear={clearFilter}
          />
        </div>
        <AllSkyMap
          sources={mapSources}
          height={height}
          onSourceClick={onSourceClick}
          appliedBand={appliedBand}
          visibleSources={visibleSources}
          setInViewIds={setInViewIds}
          onLoadStatusChange={setMapStatus}
        />
      </div>
      {fluxFilter && filterResult?.filter !== fluxFilter && (
        <p role="status">Applying flux filter…</p>
      )}
      {fluxFilter &&
        filterResult?.filter === fluxFilter &&
        filterResult.error && <p role="alert">{filterResult.error}</p>}
      {fallbackCone && (
        <div className="all-sky-cone-fallback" role="status">
          <p>
            The sky map is unavailable, so this table is filtered to sources
            within {fallbackCone.radiusDeg}° of RA {fallbackCone.ra}°, Dec{' '}
            {fallbackCone.dec}°.
          </p>
          <div className="all-sky-cone-fallback-actions">
            <Link
              className="all-sky-cone-fallback-link"
              to={coneSearchResultsPath(fallbackCone)}
              target="_blank"
            >
              Open results table
              <LinkOutIcon width={12} height={12} />
            </Link>
            <button
              type="button"
              className="all-sky-cone-fallback-clear"
              onClick={() => setClearedConeRequestId(fallbackCone.requestId)}
            >
              Show all sources
            </button>
          </div>
        </div>
      )}
      {/* Helps differentiate the table's count vs the map's filtered count */}
      <p className="all-sky-table-caption">
        {fallbackCone ? 'Sources in cone' : 'Sources in view'}:{' '}
        {deferredSourcesInView.length.toLocaleString()}
        {appliedBand !== '' && (
          <span className="all-sky-table-caption-note"> (matching filter)</span>
        )}
      </p>
      <Table
        data={deferredSourcesInView}
        columns={columns}
        initialState={TABLE_INITIAL_STATE}
        paginationControlsPosition="bottom"
        className="all-sky-table-wrapper themed-table"
        paginationClassName="all-sky-pagination"
        customNoResultsMsg={
          fallbackCone
            ? 'No sources within the cone search'
            : "No sources detected in the map's field of view"
        }
      />
    </>
  );
}
