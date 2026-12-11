import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Data, Layout, PlotMouseEvent } from 'plotly.js-dist-min';

import { BaseScatterData, Lightcurve } from '../../src/components/Lightcurve';
import { LightcurveDataTable } from '../../src/components/LightcurveDataTable';
import { UnassignedLightcurvePlot } from '../../src/components/UnassignedLightcurvePlot';
import { InstrumentLightcurveData } from '../../src/types';
import { lightcurveApi } from '../../src/api/client';

// Plotly can't render in jsdom, so record what Lightcurve asks it to draw instead. The plot
// element needs an `on` method since Lightcurve attaches its listeners after the first react call.
type PlotListener = (
  event: string,
  callback: (e: PlotMouseEvent) => void
) => void;
const { mockReact, mockOn } = vi.hoisted(() => ({
  mockOn: vi.fn<PlotListener>(),
  mockReact: vi.fn<
    (
      el: HTMLElement & { on?: PlotListener },
      data: Data[],
      layout: Partial<Layout>
    ) => Promise<HTMLElement>
  >((el) => {
    el.on = mockOn;
    return Promise.resolve(el);
  }),
}));

vi.mock('plotly.js-dist-min', () => ({
  default: { react: mockReact, purge: vi.fn(), restyle: vi.fn() },
}));

const TIMES = ['2000-01-01T12:00:00Z', '2025-06-01T06:00:00Z'];

const lightcurveData: InstrumentLightcurveData = {
  source_id: 'src-1',
  binning_strategy: 'none',
  selection_strategy: 'instrument',
  lightcurves: {
    i1_f150: {
      frequency: 150,
      module: 'i1',
      source_id: 'src-1',
      measurement_id: ['m1', 'm2'],
      time: TIMES,
      ra: [0, 0],
      ra_uncertainty: [0, 0],
      dec: [0, 0],
      dec_uncertainty: [0, 0],
      flux: [1, 2],
      flux_err: [0.1, 0.2],
      flags: [0, 0],
      flag_overrides: [0, 0],
      extra: [null, null],
    },
  },
};

/** The most recent Plotly.react call's measurement trace (skipping the legend's null-point
 * proxy traces) and layout */
function lastPlot() {
  const [, data, layout] = mockReact.mock.lastCall!;
  const trace = data.find(
    (t) => 'x' in t && Array.isArray(t.x) && t.x[0] != null
  ) as BaseScatterData;
  return { trace, layout };
}

function renderLightcurve(
  props: Partial<Parameters<typeof Lightcurve>[0]> = {}
) {
  return render(
    <Lightcurve
      lightcurveData={lightcurveData}
      hideStrategyToggle
      hideFlaggedObsToggle
      {...props}
    />
  );
}

describe('Lightcurve x-axis mode', () => {
  beforeEach(() => {
    mockReact.mockClear();
  });

  it('plots dates on a date axis by default', async () => {
    renderLightcurve();
    await waitFor(() => expect(mockReact).toHaveBeenCalled());

    const { trace, layout } = lastPlot();
    expect(trace.x).toEqual(TIMES.map((t) => new Date(t)));
    expect(trace.hovertemplate).not.toContain('MJD');
    expect(layout.xaxis?.type).toBe('date');
    expect(layout.xaxis?.title).toEqual({ text: 'Time (Date)' });
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('switches to MJD values on a linear axis when toggled', async () => {
    const user = userEvent.setup();
    renderLightcurve();
    await waitFor(() => expect(mockReact).toHaveBeenCalled());

    await user.click(screen.getByRole('checkbox'));
    await waitFor(() => expect(lastPlot().layout.xaxis?.type).toBe('linear'));

    const { trace, layout } = lastPlot();
    expect(trace.x).toEqual([51544.5, 60827.25]);
    expect(trace.hovertemplate).toContain('MJD %{x:.5f}');
    expect(layout.xaxis?.title).toEqual({ text: 'Time (MJD)' });
    expect(layout.xaxis?.exponentformat).toBe('none');
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('switches back to dates when toggled again', async () => {
    const user = userEvent.setup();
    renderLightcurve();
    await waitFor(() => expect(mockReact).toHaveBeenCalled());

    await user.click(screen.getByRole('checkbox'));
    await waitFor(() => expect(lastPlot().layout.xaxis?.type).toBe('linear'));
    await user.click(screen.getByRole('checkbox'));
    await waitFor(() => expect(lastPlot().layout.xaxis?.type).toBe('date'));

    expect(lastPlot().trace.x).toEqual(TIMES.map((t) => new Date(t)));
  });

  // Main's Lightcurve stays mounted (hidden) on other pages, so a second instance's toggle label
  // must point at its own checkbox rather than the first instance's
  it('toggles only its own instance when another Lightcurve is mounted', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Lightcurve
          lightcurveData={lightcurveData}
          hideStrategyToggle
          hideFlaggedObsToggle
        />
        <Lightcurve
          lightcurveData={lightcurveData}
          hideStrategyToggle
          hideFlaggedObsToggle
        />
      </>
    );
    const [first, second] = screen.getAllByRole('checkbox');

    await user.click(screen.getAllByText('MJD')[1]);

    expect(second).toBeChecked();
    expect(first).not.toBeChecked();
  });
});

describe('measurement flags', () => {
  const curve = {
    ...lightcurveData.lightcurves.i1_f150,
    flags: [0x80000001, 2],
    flag_overrides: [1, 2],
    extra: [null, { flags: ['simulation'] }],
  };

  it('shows the active unsigned mask and metadata labels in the data table', () => {
    render(
      <LightcurveDataTable
        lightcurveData={{
          ...lightcurveData,
          lightcurves: { i1_f150: curve },
        }}
      />
    );
    expect(
      screen.getByRole('columnheader', { name: 'Flags' })
    ).toBeInTheDocument();
    expect(screen.getByText('2147483648')).toBeInTheDocument();
    expect(screen.getByText('simulation')).toBeInTheDocument();
  });

  it('hides flag controls on bins and restores the unbinned visibility setting', async () => {
    const user = userEvent.setup();
    renderLightcurve({
      hideFlaggedObsToggle: false,
      hideStrategyToggle: false,
    });

    const flagToggle = { name: /show all observations/i };
    await user.click(screen.getByRole('checkbox', flagToggle));
    await user.click(screen.getByText('Binned'));
    expect(screen.queryByRole('checkbox', flagToggle)).not.toBeInTheDocument();
    expect(
      screen.queryByText('Indicates flagged observation')
    ).not.toBeInTheDocument();

    await user.click(screen.getByText('Unbinned'));
    expect(screen.getByRole('checkbox', flagToggle)).toBeChecked();
    expect(
      screen.getByText('Indicates flagged observation')
    ).toBeInTheDocument();
  });

  it.each(['instrument', 'frequency'] as const)(
    'applies overrides and opens the visible measurement in a %s plot',
    async (strategy) => {
      mockReact.mockClear();
      mockOn.mockClear();
      const cutout = vi
        .spyOn(lightcurveApi, 'getCutoutUrl')
        .mockResolvedValue('Not Found');
      renderLightcurve({
        hideFlaggedObsToggle: false,
        lightcurveData:
          strategy === 'instrument'
            ? { ...lightcurveData, lightcurves: { i1_f150: curve } }
            : {
                ...lightcurveData,
                selection_strategy: 'frequency',
                lightcurves: { f150: { ...curve, module: ['i1', 'i2'] } },
              },
      });
      await waitFor(() => expect(mockReact).toHaveBeenCalled());
      const { trace } = lastPlot();
      const traces = mockReact.mock.lastCall![1];
      const index = traces.indexOf(trace);
      expect(trace).toMatchObject({
        y: [2],
        marker: { line: { width: [0] } },
      });

      const onClick = mockOn.mock.calls.find(
        ([name]) => name === 'plotly_click'
      )![1];
      // The filtered plot is still displayed until the next animation frame.
      fireEvent.click(screen.getByText('Show All Observations'));
      expect(lastPlot().trace).toBe(trace);
      act(() =>
        onClick({
          event: new MouseEvent('click'),
          points: [
            {
              x: TIMES[1],
              y: 2,
              pointIndex: 0,
              curveNumber: index,
              data: trace,
              fullData: trace,
              customdata: trace.customdata[0],
              'error_y.array': 0.2,
            },
          ],
        } as unknown as PlotMouseEvent)
      );
      expect(await screen.findByText('simulation')).toBeInTheDocument();
      expect(cutout).toHaveBeenCalledWith(
        'src-1',
        'm2',
        expect.any(String),
        false
      );

      await waitFor(() => {
        expect(lastPlot().trace).toMatchObject({
          y: strategy === 'instrument' ? [1, 2] : [1],
          marker: {
            line: {
              color: strategy === 'instrument' ? ['red', '#000'] : ['red'],
            },
          },
        });
      });
      cutout.mockRestore();
    }
  );
});

it('opens and downloads a cutout for a Crossmatch detection', async () => {
  mockOn.mockClear();
  const preview = vi
    .spyOn(lightcurveApi, 'getCutoutUrl')
    .mockResolvedValue('blob:review-preview');
  const download = vi
    .spyOn(lightcurveApi, 'downloadCutout')
    .mockResolvedValue();
  const measurement = {
    source_id: 'src-1',
    measurement_id: 'm1',
    time: TIMES[0],
    frequency: 150,
    module: 'i1',
    ra: 0,
    dec: 0,
    flux: 1,
    flux_err: 0.1,
    flags: 0,
    flag_overrides: 0,
  };

  render(
    <UnassignedLightcurvePlot sourceId="src-1" measurements={[measurement]} />
  );
  await waitFor(() => expect(mockOn).toHaveBeenCalled());
  const { trace } = lastPlot();
  const onAfterPlot = mockOn.mock.calls.find(
    ([name]) => name === 'plotly_afterplot'
  )![1];
  act(() => onAfterPlot({} as PlotMouseEvent));
  const onClick = mockOn.mock.calls.find(
    ([name]) => name === 'plotly_click'
  )![1];
  act(() =>
    onClick({
      event: new MouseEvent('click'),
      points: [
        {
          x: measurement.time,
          y: measurement.flux,
          pointIndex: 0,
          curveNumber: mockReact.mock.lastCall![1].indexOf(trace),
          data: trace,
          fullData: trace,
          customdata: trace.customdata[0],
          'error_y.array': measurement.flux_err,
        },
      ],
    } as unknown as PlotMouseEvent)
  );

  await waitFor(() =>
    expect(screen.getByRole('img')).toHaveAttribute(
      'src',
      'blob:review-preview'
    )
  );
  expect(preview).toHaveBeenCalledWith('src-1', 'm1', 'png', true);

  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'fits' } });
  fireEvent.click(
    within(screen.getByText('Download as').parentElement!).getByRole('button')
  );
  expect(download).toHaveBeenCalledWith('src-1', 'm1', 'fits', true);
  preview.mockRestore();
  download.mockRestore();
});

describe('Lightcurve container layout classes', () => {
  it('adds has-strategy-toggle only when the strategy toggle is shown', () => {
    const { container, unmount } = renderLightcurve({
      hideStrategyToggle: false,
    });
    expect(container.firstElementChild).toHaveClass('has-strategy-toggle');
    unmount();

    const { container: hidden } = renderLightcurve();
    expect(hidden.firstElementChild).not.toHaveClass('has-strategy-toggle');
  });

  it('adds has-title only when a title or subtitle is given', () => {
    const { container, unmount } = renderLightcurve({ subtitle: 'Sub' });
    expect(container.firstElementChild).toHaveClass('has-title');
    unmount();

    const { container: untitled } = renderLightcurve();
    expect(untitled.firstElementChild).not.toHaveClass('has-title');
  });
});
