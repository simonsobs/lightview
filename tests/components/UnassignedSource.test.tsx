import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { lightcurveApi } from '../../src/api/client';
import { UnassignedSource } from '../../src/components/UnassignedSource';

vi.mock('../../src/components/UnassignedLightcurvePlot', () => ({
  UnassignedLightcurvePlot: () => null,
}));
vi.mock('../../src/components/UnassignedSkyPlot', () => ({
  UnassignedSkyPlot: () => null,
}));
vi.mock('../../src/components/UnassignedAladinMap', () => ({
  UnassignedAladinMap: () => null,
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('submits a review with the session cookies without asking for a reviewer name', async () => {
  const user = userEvent.setup();
  vi.spyOn(lightcurveApi, 'getUnassignedSourceData').mockResolvedValue({
    source: {
      source_id: 'candidate',
      name: 'Candidate',
      ra: null,
      dec: null,
      variable: false,
      first_seen: '2026-06-01T00:00:00Z',
      last_seen: '2026-06-01T00:00:00Z',
      status: 'unmatched',
      version: 1,
    },
    flux: [],
    position: null,
    in_radius: [],
    nearbyPositions: [],
  });
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      Response.json({ source_id: 'candidate', outcome: 'noise' })
    );
  vi.stubGlobal('fetch', fetchMock);

  const { container } = render(
    <MemoryRouter initialEntries={['/unassigned/candidate']}>
      <Routes>
        <Route path="/unassigned/:id" element={<UnassignedSource />} />
        <Route path="/unassigned/" element={<p>Unassigned source list</p>} />
      </Routes>
    </MemoryRouter>
  );

  // jsdom does not implement the native dialog opening method.
  const dialog = container.querySelector('dialog')!;
  dialog.showModal = () => {
    dialog.open = true;
  };

  const classify = await screen.findByRole('button', {
    name: 'Classify as noise',
  });
  expect(classify).toBeDisabled();
  await user.click(
    screen.getByRole('checkbox', { name: /this source is noise/ })
  );
  await user.click(classify);
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirm' })
  );

  expect(await screen.findByText('Unassigned source list')).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringMatching(/\/unassigned\/decision$/),
    expect.objectContaining({
      method: 'POST',
      credentials: 'include',
    })
  );
  const [, request] = fetchMock.mock.calls[0];
  expect(await new Response(request?.body).json()).toEqual({
    source_id: 'candidate',
    expected_version: 1,
    outcome: 'noise',
  });
});
