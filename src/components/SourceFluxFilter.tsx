import { memo, useState } from 'react';
import FluxFilterMenu from './FluxFilterMenu';
import TooltipButton from './TooltipButton';
import type { FluxFilter } from '../types';
import './styles/flux-filter.css';

interface SourceFluxFilterProps {
  totalCount: number;
  bands: Set<string>;
  visibleCount: number;
  filter: FluxFilter | null;
  onApply: (filter: FluxFilter) => void;
  onClear: () => void;
}

/**
 * Header controls for filtering the all-sky map's sources by frequency band + median flux
 * range: the source count and filter status, the button that opens the filter menu,
 * and the menu itself.
 */
function SourceFluxFilter({
  totalCount,
  bands,
  visibleCount,
  filter,
  onApply,
  onClear,
}: SourceFluxFilterProps) {
  const [showFluxFilter, setShowFluxFilter] = useState(false);
  const clearFilter = () => {
    onClear();
    setShowFluxFilter(false);
  };

  return (
    <>
      <div className="flux-filter-header">
        <div className="filter-details-container">
          {/* Counts sources across the whole sky. The number depends only on the filter, unlike the table's
          count below the map, which follows the map's view */}
          <p className="active-filter-count">
            {filter
              ? `${visibleCount.toLocaleString()} of ${totalCount.toLocaleString()} sources match`
              : `${totalCount.toLocaleString()} sources`}
          </p>
          {/* Always rendered, so the header keeps its height when a filter is applied or cleared */}
          <div className="active-filter-subtitle-container">
            {filter ? (
              <>
                <p className="active-filter-details subtitle-text">
                  {filter.flux_frequency} GHz median flux
                  {filter.min_flux_mjy !== undefined &&
                    ` ≥ ${filter.min_flux_mjy} mJy`}
                  {filter.max_flux_mjy !== undefined &&
                    ` ≤ ${filter.max_flux_mjy} mJy`}
                  {' · '}
                  {filter.flux_start && filter.flux_end
                    ? `${filter.flux_start.slice(0, 10)} to ${filter.flux_end.slice(0, 10)} UTC (end excluded)`
                    : '30 days ending at last usable observation'}
                </p>
                <TooltipButton
                  buttonClassName="clear-filter-btn"
                  tooltipClassName="clear-filter-btn-tooltip"
                  tooltipText="Clear filter"
                  ariaLabel="Clear filter"
                  onClick={clearFilter}
                >
                  ❌
                </TooltipButton>
              </>
            ) : (
              <p className="active-filter-details subtitle-text">
                No filter applied
              </p>
            )}
          </div>
        </div>
        <div className="flux-filter-controls">
          <div className="flux-filter-btn-container">
            <TooltipButton
              buttonClassName="flux-filter-btn"
              tooltipClassName="flux-filter-btn-tooltip"
              tooltipText="Open the filter menu"
              onClick={() => setShowFluxFilter(true)}
            >
              Filter by median flux
            </TooltipButton>
          </div>
        </div>
      </div>
      {showFluxFilter && (
        <FluxFilterMenu
          bands={bands}
          initialFilter={filter}
          onApply={onApply}
          onClear={clearFilter}
          onClose={() => setShowFluxFilter(false)}
        />
      )}
    </>
  );
}

export default memo(SourceFluxFilter);
