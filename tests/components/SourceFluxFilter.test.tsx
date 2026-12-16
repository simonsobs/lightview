import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import SourceFluxFilter from '../../src/components/SourceFluxFilter';
import type { FluxFilter } from '../../src/types';

function renderFilter(filter: FluxFilter | null, visibleCount: number) {
  const onApply = vi.fn();
  render(
    <SourceFluxFilter
      totalCount={4500}
      bands={new Set(['pa5_150'])}
      visibleCount={visibleCount}
      filter={filter}
      onApply={onApply}
      onClear={vi.fn()}
    />
  );
  return onApply;
}

describe('SourceFluxFilter header', () => {
  it('shows the total and "No filter applied" without a clear button when unfiltered', () => {
    renderFilter(null, 4500);

    expect(screen.getByText('4,500 sources')).toBeInTheDocument();
    expect(screen.getByText('No filter applied')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Clear filter' })
    ).not.toBeInTheDocument();
  });

  it('shows how many sources match and the active filter when filtered', () => {
    renderFilter({ flux_series: 'pa5_150', max_flux_mjy: 1500 }, 250);

    expect(screen.getByText('250 of 4,500 sources match')).toBeInTheDocument();
    expect(
      screen.getByText(/pa5_150 median flux ≤ 1500 mJy/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Clear filter' })
    ).toBeInTheDocument();
    expect(screen.queryByText('No filter applied')).not.toBeInTheDocument();
  });

  it('accepts a maximum above 5 mJy and submits a paired UTC window', () => {
    const onApply = renderFilter(null, 4500);

    fireEvent.click(
      screen.getByRole('button', { name: 'Filter by median flux' })
    );
    fireEvent.change(screen.getByLabelText('Array and frequency'), {
      target: { value: 'pa5_150' },
    });
    fireEvent.change(screen.getByLabelText('Maximum'), {
      target: { value: '1500' },
    });
    fireEvent.change(screen.getByLabelText('Start date'), {
      target: { value: '2019-11-08' },
    });
    const apply = screen.getByRole('button', { name: 'Apply filter' });
    expect(apply).toBeDisabled();
    fireEvent.change(screen.getByLabelText('End date (exclusive)'), {
      target: { value: '2019-11-09' },
    });
    fireEvent.click(apply);

    expect(onApply).toHaveBeenCalledWith({
      flux_series: 'pa5_150',
      max_flux_mjy: 1500,
      flux_start: '2019-11-08T00:00:00Z',
      flux_end: '2019-11-09T00:00:00Z',
    });
  });
});
