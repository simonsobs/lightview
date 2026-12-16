import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { lightcurveApi } from '../../src/api/client';
import { SkyExplorer } from '../../src/components/SkyExplorer';

vi.mock('../../src/utils/initAladin', () => ({
  initAladin: (_onReady: unknown, onFailed: () => void) => {
    onFailed();
    return () => {};
  },
}));

it('keeps the frequency filter usable when the sky map fails', async () => {
  const getSources = vi.spyOn(lightcurveApi, 'getSources').mockResolvedValue([
    {
      source_id: '1',
      socat_id: 1,
      variable: false,
      name: 'Matching source',
      ra: 0,
      dec: 0,
      properties: { median_flux: { f150: 80 } },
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
    fireEvent.click(
      screen.getByRole('button', { name: 'Filter by median flux' })
    );
    const field = screen.getByLabelText('Frequency band');
    expect(
      within(field).getByRole('option', { name: '150 GHz' })
    ).toBeInTheDocument();
    expect(container.querySelector('.all-sky-wrapper')).not.toContainElement(
      field
    );
    fireEvent.change(field, { target: { value: 'f150' } });
    fireEvent.change(screen.getByLabelText('Maximum'), {
      target: { value: '100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filter' }));

    expect(await screen.findByText('1 of 2 sources match')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Other source' })).toBeNull();
    expect(getSources).toHaveBeenCalledWith({
      flux_frequency: 150,
      max_flux_mjy: 100,
    });
  } finally {
    getSources.mockRestore();
  }
});
