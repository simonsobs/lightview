import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { lightcurveApi } from '../../src/api/client';
import { SkyExplorer } from '../../src/components/SkyExplorer';

vi.mock('../../src/utils/initAladin', () => ({
  initAladin: (_survey: unknown, _onReady: unknown, onFailed: () => void) => {
    onFailed();
    return () => {};
  },
}));

it('keeps the frequency filter usable when the sky map fails', async () => {
  const getSources = vi.spyOn(lightcurveApi, 'getSources').mockResolvedValue([
    {
      source_id: '1',
      variable: false,
      name: 'Matching source',
      ra: 0,
      dec: 0,
      properties: {
        median_flux: { f150: 80 },
        flux_summaries: {
          f150: {
            median_mjy: 80,
            all_time_median_mjy: 90,
            latest_flux_mjy: 70,
            window_end: '2019-11-08T00:00:00Z',
            sample_count: 4,
            all_time_sample_count: 10,
          },
        },
      },
    },
    {
      source_id: '3',
      name: 'Source without a sky position',
      variable: false,
      ra: null,
      dec: null,
      properties: { median_flux: { f150: 50 } },
    },
  ]);
  try {
    const { container } = render(
      <MemoryRouter>
        <SkyExplorer
          sources={[
            { sourceId: '1', name: 'Matching source', ra: 0, dec: 0 },
            { sourceId: '2', name: 'Other source', ra: 1, dec: 1 },
          ]}
          bands={new Set(['f150'])}
          onSourceClick={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      "The sky map couldn't be loaded"
    );
    fireEvent.click(screen.getByRole('button', { name: 'Filter by flux' }));
    const field = screen.getByLabelText('Frequency band');
    expect(
      within(field).getByRole('option', { name: '150 GHz' })
    ).toBeInTheDocument();
    expect(container.querySelector('.all-sky-wrapper')).not.toContainElement(
      field
    );
    fireEvent.change(field, { target: { value: 'f150' } });
    fireEvent.change(screen.getByLabelText('Flux statistic'), {
      target: { value: 'latest' },
    });
    fireEvent.change(screen.getByLabelText('Maximum (optional)'), {
      target: { value: '100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filter' }));

    expect(await screen.findByText('1 of 2 sources match')).toBeInTheDocument();
    expect(await screen.findByText('70.000')).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: /Latest flux measurement/ })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Other source' })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Source without a sky position' })
    ).toBeNull();
    expect(getSources).toHaveBeenCalledWith({
      flux_frequency: 150,
      flux_statistic: 'latest',
      max_flux_mjy: 100,
    });
  } finally {
    getSources.mockRestore();
  }
});
