import { useCallback, useMemo, useState } from 'react';
import {
  DataFileExtensions,
  FrequencyLightcurveData,
  InstrumentLightcurveData,
} from '../types';
import { Table } from './Table';
import { ColumnDef, InitialTableState } from '@tanstack/react-table';
import { DATA_EXT_OPTIONS } from '../configs/constants';
import { DownloadIcon } from './icons/DownloadIcon';
import { lightcurveApi } from '../api/client';
import { activeFlags, toMJD } from '../utils/lightcurveDataHelpers';

type LightcurveTableData = {
  id: string;
  frequency: number;
  dateTime: string;
  mjdTime: number;
  timeParsed: number;
  ra: number;
  dec: number;
  flux: number;
  flux_err: number;
  activeFlags: number;
  metadataLabels: string[];
};

/** Renders the lightcurve data used in the Lightcurve plot as a table instead */
export function LightcurveDataTable({
  lightcurveData,
}: {
  lightcurveData: FrequencyLightcurveData | InstrumentLightcurveData;
}) {
  const [dataExtension, setDataExtension] = useState(DATA_EXT_OPTIONS[0]);

  const tableData = useMemo(() => {
    const data: LightcurveTableData[] = [];
    const keys = Object.keys(lightcurveData.lightcurves);
    keys.forEach((k) => {
      lightcurveData.lightcurves[k].measurement_id.forEach((id, idx) => {
        data.push({
          id,
          frequency: lightcurveData.lightcurves[k].frequency,
          dateTime: lightcurveData.lightcurves[k].time[idx],
          mjdTime: toMJD(lightcurveData.lightcurves[k].time[idx]),
          timeParsed: Date.parse(lightcurveData.lightcurves[k].time[idx]),
          ra: lightcurveData.lightcurves[k].ra[idx],
          dec: lightcurveData.lightcurves[k].dec[idx],
          flux: lightcurveData.lightcurves[k].flux[idx],
          flux_err: lightcurveData.lightcurves[k].flux_err[idx],
          activeFlags: activeFlags(lightcurveData.lightcurves[k], idx),
          metadataLabels: lightcurveData.lightcurves[k].extra[idx]?.flags ?? [],
        });
      });
    });
    return data;
  }, [lightcurveData]);

  const columns = useMemo(() => {
    return [
      {
        header: 'ID',
        accessorFn: (row) => row.id,
      },
      {
        header: 'Time (Date)',
        accessorKey: 'date-time',
        accessorFn: (row) => row.dateTime,
        sortingFn: (rowA, rowB) =>
          rowA.original.timeParsed - rowB.original.timeParsed,
      },
      {
        header: 'Time (MJD)',
        accessorKey: 'mjd-time',
        accessorFn: (row) => row.mjdTime.toFixed(5),
        sortingFn: (rowA, rowB) =>
          rowA.original.mjdTime - rowB.original.mjdTime,
      },
      {
        header: 'Frequency',
        accessorFn: (row) => row.frequency,
        sortingFn: (rowA, rowB) =>
          rowA.original.frequency - rowB.original.frequency,
      },
      {
        header: 'RA',
        accessorFn: (row) => row.ra.toFixed(3),
        sortingFn: (rowA, rowB) => rowA.original.ra - rowB.original.ra,
      },
      {
        header: 'Dec',
        accessorFn: (row) => row.dec.toFixed(3),
        sortingFn: (rowA, rowB) => rowA.original.dec - rowB.original.dec,
      },
      {
        header: 'Flux Density',
        accessorFn: (row) => row.flux,
        cell: ({ getValue }) => {
          const value = getValue() as number;
          return <span title={String(value)}>{value.toPrecision(3)}</span>;
        },
        sortingFn: (rowA, rowB) => rowA.original.flux - rowB.original.flux,
      },
      {
        header: 'Flux Density Uncertainty',
        accessorFn: (row) => row.flux_err,
        cell: ({ getValue }) => {
          const value = getValue() as number;
          return <span title={String(value)}>{value.toPrecision(3)}</span>;
        },
        sortingFn: (rowA, rowB) =>
          rowA.original.flux_err - rowB.original.flux_err,
      },
      {
        header: 'Flags',
        accessorFn: (row) => row.activeFlags,
      },
      {
        header: 'Metadata Labels',
        accessorFn: (row) => row.metadataLabels.join(', ') || 'n/a',
      },
    ] as ColumnDef<LightcurveTableData>[];
  }, []);

  const initialState: InitialTableState = useMemo(() => {
    return {
      sorting: [{ id: 'date-time', desc: false }],
      pagination: {
        pageSize: 25,
      },
    };
  }, []);

  const downloadData = useCallback(() => {
    void lightcurveApi.downloadTableData(
      lightcurveData.source_id,
      dataExtension as DataFileExtensions
    );
  }, [dataExtension, lightcurveData.source_id]);

  return (
    <div className="data-access-container">
      <div className="download-data-container">
        <h3 className="source-section-h3">Data Access</h3>
        <div className="download-data-controls-container">
          <p className="download-data-label">Download as</p>
          <div className="download-data-controls">
            <select
              className="select-data-format"
              onChange={(e) => setDataExtension(e.target.value)}
              value={dataExtension}
            >
              {DATA_EXT_OPTIONS.map((ext) => (
                <option key={ext} value={ext}>
                  {ext.toUpperCase()}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="table-download-btn"
              onClick={downloadData}
              title="Download light curve data"
            >
              <DownloadIcon width={12} height={12} />
            </button>
          </div>
        </div>
      </div>
      <Table
        data={tableData}
        columns={columns}
        initialState={initialState}
        paginationControlsPosition="top"
        className="themed-table"
        fitContent
      />
    </div>
  );
}
