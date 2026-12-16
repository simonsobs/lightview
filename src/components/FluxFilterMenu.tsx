import { useState } from 'react';
import { frequencyKey } from '../configs/socolors';
import type { FluxFilter } from '../types';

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
  const [minimum, setMinimum] = useState(
    String(initialFilter?.min_flux_mjy ?? '')
  );
  const [maximum, setMaximum] = useState(
    String(initialFilter?.max_flux_mjy ?? '')
  );
  const [start, setStart] = useState(
    initialFilter?.flux_start?.slice(0, 10) ?? ''
  );
  const [end, setEnd] = useState(initialFilter?.flux_end?.slice(0, 10) ?? '');
  const min = minimum === '' ? undefined : Number(minimum);
  const max = maximum === '' ? undefined : Number(maximum);
  const invalidRange =
    (min !== undefined && !Number.isFinite(min)) ||
    (max !== undefined && !Number.isFinite(max)) ||
    (min !== undefined && max !== undefined && min > max);
  const invalidWindow =
    Boolean(start || end) && (!start || !end || start >= end);

  return (
    <form
      aria-label="Flux filter"
      className="flux-filter-menu"
      onSubmit={(event) => {
        event.preventDefault();
        if (!band || invalidRange || invalidWindow) return;
        onApply({
          flux_frequency: Number(band.slice(1)),
          min_flux_mjy: min,
          max_flux_mjy: max,
          flux_start: start ? `${start}T00:00:00Z` : undefined,
          flux_end: end ? `${end}T00:00:00Z` : undefined,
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
      <fieldset>
        <legend>Median flux (mJy)</legend>
        <p>Array medians are averaged with equal weight.</p>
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
      <fieldset>
        <legend>Observation window (UTC)</legend>
        <p>
          Leave both dates blank for the 30 days ending at each source’s latest
          usable observation.
        </p>
        <label>
          Start date{' '}
          <input
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </label>
        <label>
          End date (exclusive){' '}
          <input
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        </label>
        {invalidWindow && (
          <p role="alert">Enter both dates, with the end after the start.</p>
        )}
      </fieldset>
      <div className="filter-btns-container">
        <button
          type="submit"
          className="flux-filter-btn apply-filter-btn"
          disabled={!band || invalidRange || invalidWindow}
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
