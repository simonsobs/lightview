import { useState } from 'react';
import { frequencyKey } from '../configs/socolors';
import { FLUX_STATISTICS } from '../configs/constants';
import type { FluxFilter, FluxStatistic } from '../types';

interface FluxFilterMenuProps {
  bands: Set<string>;
  initialFilter: FluxFilter | null;
  onApply: (filter: FluxFilter) => void;
  onClear: () => void;
  onClose: () => void;
}

export default function FluxFilterMenu({
  bands,
  initialFilter,
  onApply,
  onClear,
  onClose,
}: FluxFilterMenuProps) {
  const [band, setBand] = useState(
    initialFilter ? frequencyKey(initialFilter.flux_frequency) : ''
  );
  const [statistic, setStatistic] = useState<FluxStatistic>(
    initialFilter?.flux_statistic ?? 'median_30d'
  );
  const [minimum, setMinimum] = useState(
    String(initialFilter?.min_flux_mjy ?? '')
  );
  const [maximum, setMaximum] = useState(
    String(initialFilter?.max_flux_mjy ?? '')
  );
  const min = minimum === '' ? undefined : Number(minimum);
  const max = maximum === '' ? undefined : Number(maximum);
  const invalidRange =
    (min !== undefined && !Number.isFinite(min)) ||
    (max !== undefined && !Number.isFinite(max)) ||
    (min !== undefined && max !== undefined && min > max);
  return (
    <form
      aria-label="Flux filter"
      className="flux-filter-menu"
      onSubmit={(event) => {
        event.preventDefault();
        if (!band || invalidRange) return;
        onApply({
          flux_frequency: Number(band.slice(1)),
          flux_statistic: statistic,
          min_flux_mjy: min,
          max_flux_mjy: max,
        });
        onClose();
      }}
    >
      <button
        type="button"
        className="close-flux-menu-btn"
        onClick={onClose}
        aria-label="Close filter menu"
      >
        ❌
      </button>
      <label>
        Frequency band
        <select value={band} onChange={(event) => setBand(event.target.value)}>
          <option value="">Select a band...</option>
          {Array.from(bands)
            .sort()
            .map((series) => (
              <option key={series} value={series}>
                {Number(series.slice(1))} GHz
              </option>
            ))}
        </select>
      </label>
      <label>
        Flux statistic
        <select
          value={statistic}
          onChange={(event) =>
            setStatistic(event.target.value as FluxStatistic)
          }
        >
          {Object.entries(FLUX_STATISTICS).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Flux range (mJy)</legend>
        <div className="min-max-inputs">
          <label>
            Minimum (optional){' '}
            <input
              type="number"
              step="any"
              value={minimum}
              onChange={(event) => setMinimum(event.target.value)}
            />
          </label>
          <label>
            Maximum (optional){' '}
            <input
              type="number"
              step="any"
              placeholder="No upper limit"
              value={maximum}
              onChange={(event) => setMaximum(event.target.value)}
            />
          </label>
        </div>
        {invalidRange && (
          <p role="alert">Enter a minimum at or below the maximum.</p>
        )}
      </fieldset>
      <div className="filter-btns-container">
        <button
          type="submit"
          className="flux-filter-btn apply-filter-btn"
          disabled={!band || invalidRange}
        >
          Apply filter
        </button>
        {initialFilter && (
          <button
            type="button"
            className="flux-filter-btn clear"
            onClick={onClear}
          >
            Clear filter
          </button>
        )}
      </div>
    </form>
  );
}
