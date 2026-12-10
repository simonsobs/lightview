import { BaseScatterData } from '../components/Lightcurve';
import { BaseLightcurveMeasurements } from '../types';

/** Effective unsigned 32-bit mask, including when bit 31 is set. A missing flags or
 * flag_overrides array is treated as all zeros, so the plot doesn't crash and a missing
 * override mask doesn't silently mark every bit active. */
export function activeFlags(
  { flags, flag_overrides }: BaseLightcurveMeasurements,
  index: number
): number {
  const flagMask = flags?.[index] ?? 0;
  const overrideMask = flag_overrides?.[index] ?? 0;
  return (flagMask & ~overrideMask) >>> 0;
}

/**
 * Returns a clean marker object used for setting/resetting marker styles in a scatterplot
 * @param arrayLength Length of the data array
 * @param baseMarkerSize Size of markers in plot
 * @param baseMarkerLineColor Color of marker lines in plot
 * @param baseMarkerLineWidth Width or thickness of marker lines in plot
 * @returns
 */
export function generateBaseMarkerConfig(
  data: BaseScatterData,
  baseMarkerSize: number = 5,
  baseMarkerLineColor: string = '#000',
  baseMarkerLineWidth: number = 0
) {
  const markerData = {
    marker: {
      size: baseMarkerSize,
      line: {
        width: [] as number[],
        color: [] as string[],
      },
    },
  };
  data.flags.forEach((flag, index) => {
    const isFlagged = flag === 1;
    if (isFlagged) {
      markerData.marker.line.color[index] = 'red';
      markerData.marker.line.width[index] = 1.5;
    } else {
      markerData.marker.line.color[index] = baseMarkerLineColor;
      markerData.marker.line.width[index] = baseMarkerLineWidth;
    }
  });
  return markerData;
}

export function formatSourceStatus(str: string) {
  const s = str.split('_').join(' ');
  return s[0].toUpperCase() + s.slice(1);
}

/* converts ISO date string into Modified Julian Date (MJD) */
export function toMJD(t: string): number {
  return Date.parse(t) / 86_400_000 + 40587;
}
