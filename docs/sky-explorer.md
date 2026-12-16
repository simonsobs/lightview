# Sky Explorer

The Sky Explorer shows sources that have a sky position and at least one flux measurement. The all-sky map and the table below it are linked. Panning, zooming and filtering the map changes which sources the table lists.

## All-sky map

The map plots every source by position on a full-sky Mollweide projection in equatorial coordinates. It is rendered with [Aladin Lite](https://aladin.cds.unistra.fr/AladinLite/doc/), so the usual Aladin controls work:

- **Pan** by clicking and dragging.
- **Zoom** with the scroll wheel or the zoom controls.
- **Fullscreen**: use Aladin's fullscreen button to expand the map to fill the window.

The map loads zoomed out far enough to show the whole sky.

To jump to a named object such as `M 31`, use [Search by catalog via SIMBAD](search-page.md#search-by-catalog-via-simbad) in the navigation bar. To jump to a position, use a [Cone search](search-page.md#cone-search), which also draws the cone on the map. Either way, the map centers and zooms on the result and marks it with a popup.

### When the map is unavailable

Aladin Lite is served with the app, so the map and its sources don't depend on the CDS servers. The background sky imagery comes from the CDS survey servers, or from ESA's mirror of them if CDS doesn't answer within a few seconds of the map loading. If neither is available, the background may be blank even though the sources are plotted. When that happens, a small notice at the top of the map says the survey server isn't responding (or, while a survey is still loading after 10 seconds, that it's still waiting on it). The notice can be dismissed, and clears itself once the server responds again.

While Aladin loads, the map area shows _Loading sky map..._. If it hasn't loaded after 15 seconds, or fails to load (for example because the browser doesn't support WebGL2), the map area shrinks to a short message:

> The sky map couldn't be loaded. Check your connection, and that your browser supports WebGL2.

Click **Reload page** to try again.

The rest of the home page still works without the map:

- The [sources table](#sources-table) lists every source.
- The [median flux filter](#filtering-by-median-flux) still filters the table.
- Clicking a source's name in the table opens its [light curve preview](#light-curve-preview).
- A [cone search](search-page.md#if-the-sky-map-is-unavailable) filters the table to the sources inside the cone, since the map can't show it.

If the map finishes loading later, it appears without a reload.

### Inspecting a source

- **Hover** over a marker to see the source's name, RA and Dec.
- **Click** a marker to open a light curve preview for that source.

### Light curve preview

Clicking a marker opens a preview panel with the source's light curve, broken out by frequency band. The plot works like the [source page light curve](source-page.md#light-curve), except that it has no **Binned** toggle and always hides flagged observations. From the preview you can:

- Click **View source page** to go to the source's full page, which has more plot options and data downloads.
- Click another marker to switch the preview to that source.
- Close the preview with the close button (✕) or the `Escape` key.

### Filtering by median flux

The header above the map shows the total number of sources, for example _4,500 sources_, with _No filter applied_ below it. This count covers the whole sky, so it doesn't change as you pan or zoom. To show only sources within a certain brightness range in one frequency band:

1. Click **Filter by median flux** and choose a **Frequency band**.
2. Enter a minimum, a maximum, or both, in mJy. Leave either bound blank to keep that side open. Both bounds are inclusive.
3. Leave the dates blank to use the 30 days ending at each source's last usable observation in that series. To compare sources over the same period, set both UTC dates. The start date is included and the end date is excluded.
4. Click **Apply filter**.

For each source, LightView takes the median in the selected window for each array that observed the band, then averages those medians with equal weight. The map and table show sources whose resulting band flux is within the chosen range. The filter opens above the sky map and is available when the map cannot load. A measured zero can match the filter. Sources without usable measurements in the series and window are excluded. The header shows the match count across the whole sky. The table shows each source's median for the selected series. Hover over a median to see the latest usable observation included in it.

To remove the filter, click the ❌ next to the active-filter summary, or click **Clear filter** in the filter menu.

## Sources table

The table below the map lists the sources that are both:

- within the map's current field of view, and
- not hidden by an active median flux filter.

When the map is fully zoomed out, the table lists every source. As you zoom in or pan, it narrows to the part of the sky you're looking at. The table updates once the map stops moving.

The line above the table shows how many sources it lists, for example _Sources in view: 10_. While a flux filter is applied, it adds _(matching filter)_.

If the [map is unavailable](#when-the-map-is-unavailable), there's no field of view, so the table lists every source that isn't hidden by a flux filter. After a cone search, it lists only the sources inside the cone, and the line above it reads _Sources in cone_ instead. See [Cone search: If the sky map is unavailable](search-page.md#if-the-sky-map-is-unavailable).

### Columns

| Column          | Description                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Name**        | The source name. Click it to open the light curve preview. The page scrolls back up to the map so you can see it.                            |
| **RA (deg)**    | Right ascension, rounded to three decimal places.                                                                                            |
| **Dec (deg)**   | Declination, rounded to three decimal places.                                                                                                |
| **Median Flux** | Median flux in mJy for the band chosen in the flux filter. Shows _(unselected)_ in the header and `-` in each row until a filter is applied. |
| **Source Page** | Opens the source's full page in a new tab.                                                                                                   |
| **Download as** | Downloads the source's light curve data. Choose a format in the column header (Parquet, HDF5 or CSV), then click a row's download button.    |

Hover over an RA, Dec or Median Flux value to see it at full precision.

### Sorting

Click the **RA**, **Dec** or **Median Flux** column header to sort by that column. Click it again to cycle through descending, ascending and unsorted. A ▲ or ▼ next to the header shows the current sort direction. You can only sort by **Median Flux** while a flux filter is applied.

### Pagination

The table shows 25 sources per page. Page controls appear above and below the table and show which rows are on screen, for example _Displaying 1 - 25 of 480_. Use the buttons to go to the first (`<<`), previous (`<`), next (`>`) or last (`>>`) page.

If no sources are in view, the table shows _No sources detected in the map's field of view_ and the page controls read _Displaying 0 - 0 of 0_ and _Page 1 of 1_, with every button disabled. Zoom out or pan to bring sources back into view. If the table is filtered to a cone search because the map is unavailable, the message reads _No sources within the cone search_ instead.
