import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import SourceFluxFilter from '../../src/components/SourceFluxFilter';
import type { FluxFilter } from '../../src/types';

function renderFilter(
  filter: FluxFilter | null,
  visibleCount: number,
  onClear = vi.fn()
) {
  const onApply = vi.fn();
  render(
    <SourceFluxFilter
      totalCount={4500}
      bands={new Set(['f150'])}
      visibleCount={visibleCount}
      filter={filter}
      onApply={onApply}
      onClear={onClear}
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
    renderFilter({ flux_frequency: 150, max_flux_mjy: 1500 }, 250);

    expect(screen.getByText('250 of 4,500 sources match')).toBeInTheDocument();
    expect(
      screen.getByText(/150 GHz median flux ≤ 1500 mJy/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Clear filter' })
    ).toBeInTheDocument();
    expect(screen.queryByText('No filter applied')).not.toBeInTheDocument();
  });

  it('clears the active filter from the menu and closes it', () => {
    const onClear = vi.fn();
    const onApply = renderFilter(
      { flux_frequency: 150, min_flux_mjy: 100 },
      250,
      onClear
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Filter by median flux' })
    );
    const menu = screen.getByRole('form', { name: 'Flux filter' });
    fireEvent.click(within(menu).getByRole('button', { name: 'Clear filter' }));

    expect(onClear).toHaveBeenCalledOnce();
    expect(onApply).not.toHaveBeenCalled();
    expect(menu).not.toBeInTheDocument();
  });

  it('accepts a maximum above 5 mJy and submits a paired UTC window', () => {
    const onApply = renderFilter(null, 4500);

    fireEvent.click(
      screen.getByRole('button', { name: 'Filter by median flux' })
    );
    fireEvent.change(screen.getByLabelText('Frequency band'), {
      target: { value: 'f150' },
    });
    fireEvent.change(screen.getByLabelText('Maximum (optional)'), {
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
      flux_frequency: 150,
      max_flux_mjy: 1500,
      flux_start: '2019-11-08T00:00:00Z',
      flux_end: '2019-11-09T00:00:00Z',
    });
  });

  it('applies a minimum with no upper limit after clearing the maximum', () => {
    const onApply = renderFilter(
      { flux_frequency: 150, min_flux_mjy: 100, max_flux_mjy: 1500 },
      250
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Filter by median flux' })
    );
    fireEvent.change(screen.getByLabelText('Maximum (optional)'), {
      target: { value: '' },
    });

    const apply = screen.getByRole('button', { name: 'Apply filter' });
    expect(apply).toBeEnabled();
    fireEvent.click(apply);
    const [filter] = onApply.mock.calls[0];
    expect(filter.flux_frequency).toBe(150);
    expect(filter.min_flux_mjy).toBe(100);
    expect(filter.max_flux_mjy).toBeUndefined();
  });
});
