# Source Page

Each source has its own page at `/source/<source ID>`. You can reach it by:

- clicking **View source page** in the home page's light curve preview,
- clicking a source page link in the [Sky Explorer](sky-explorer.md) table or a [search](search-page.md) result, or
- entering the ID in [Search by ID](search-page.md#search-by-id).

From top to bottom, the page has:

- a header with the source's summary statistics,
- the light curve plot,
- cross-matches and nearby sources, next to a sky viewer, and
- a data table with a download option.

## Header

The header shows the source's name, followed by badges with its position and summary statistics:

| Badge              | Description                                      |
| ------------------ | ------------------------------------------------ |
| **RA**, **Dec**    | Position in degrees, to three decimal places     |
| **Measurements**   | Number of measurements in the selected frequency |
| **Min Flux**       | Minimum flux density (mJy)                       |
| **Max Flux**       | Maximum flux density (mJy)                       |
| **Mean Flux**      | Mean flux density (mJy)                          |
| **Std. Dev. Flux** | Standard deviation of the flux density (mJy)     |
| **Median Flux**    | Median flux density (mJy)                        |

Statistics are calculated separately for each frequency. Use the **Frequency** dropdown to switch between them. Flux values are shown to three significant figures.

## Light curve

The plot shows flux density (mJy) over time for every measurement of the source.

### Reading the plot

- **Color** shows the frequency band.
- **Marker shape** shows the instrument module (optics tube) that took the measurement.
- **Error bars** show the flux density uncertainty.
- **Red outlines** mark flagged observations (see [Flagged observations](#flagged-observations)).

The two legend rows above the plot list the frequencies (in GHz) and the modules. Click an entry to hide or show every point with that frequency or module. Hidden entries appear dimmed.

Hover over a point to see its time, flux density and uncertainty. The Plotly toolbar in the top-right corner of the plot has tools to zoom, pan, reset the axes and save the plot as a PNG.

### Date and MJD time axis

The time axis shows calendar dates by default (**Time (Date)**). Use the **MJD / Date** toggle in the top-left corner of the plot to show [Modified Julian Date](https://en.wikipedia.org/wiki/Julian_day) instead (**Time (MJD)**). Switching:

- changes the hover text and the details panel's **Time** to MJD
- resets any zoom or pan to fit the data
- closes an open details panel

The toggle works in both binned and unbinned mode. The binned **Start time** and **End time** are always entered as calendar dates.

### Measurement details and cutouts

Click a point to open a details panel for that measurement. Its header names the module and frequency, and the panel shows:

- **Time**, **Flux Density** (with uncertainty), **Active flags** and any **Metadata labels**.
- An image cutout of the map around the source for that measurement. _Cutout Not Found_ appears if there isn't one.
- A **Download as** control to download the cutout as PNG, FITS or HDF5.

The clicked point is outlined so you can see which measurement the panel describes. Close the panel with its **X** button or the `Escape` key. Zooming or panning the plot also closes it.

### Flagged observations

Each measurement has a 32-bit flag mask and an override mask. A flag is active when its bit is set and the corresponding override bit is clear. The details panel and data table show the active mask as a decimal integer. Zero means all flags are clear or overridden. Text labels are metadata and have no effect on flag status.

The unbinned plot hides flagged observations by default. Use the **Hide Flagged Observations / Show All Observations** toggle above the plot to show them with a red outline.

### Binned and unbinned data

The plot starts in **Unbinned** mode. To average measurements over time windows:

1. Switch the toggle above the plot to **Binned**.
2. Choose a **Start time** and **End time**.
3. Choose a **Binning strategy**: `1 day`, `7 days` (the default) or `30 days`.

The plot loads once both dates are set, and reloads whenever you change a date or the strategy. In binned mode:

- Each point is an average over one bin, colored by frequency. Bins exclude measurements with any active flag and include measurements whose flags are fully overridden. The unbinned visibility toggle has no effect on these averages.
- Points can't be clicked, since a bin has no single measurement, cutout or flags.
- If no eligible measurements fall within the date range, the plot area says so.

Switch back to **Unbinned** to return to individual measurements with the previous flag visibility setting.

### Browsers without WebGL

The plot normally draws its points with WebGL (Plotly's `scattergl` traces), which keeps it fast for light curves with many measurements. If the browser doesn't support WebGL, or has it turned off, the plot falls back to Plotly's standard `scatter` traces instead. It looks and works the same, but zooming, panning and clicking points can be noticeably slower for large light curves. Turning WebGL back on, or using a browser that supports it, and reloading the page restores the faster plot.

## Cross-matches

Lists catalog objects that have been matched to this source. Each name opens that object in [SIMBAD](https://simbad.cds.unistra.fr/simbad/) in a new tab. If the last SIMBAD search was answered by the [Harvard mirror](https://simbad.cfa.harvard.edu/simbad/) or the [IDIA mirror](https://simbad.idia.ac.za/simbad/), the links open on that server. If the source has no cross-matches, the section shows _No results_.

## Nearby sources

Lists other sources within a cone around this source. Each entry shows the source's name, which opens its page in a new tab, and its angular distance from this source in arcminutes.

Use the **Cone search radius** slider to set the cone size, from 0.1 to 5 degrees (default 1.5). The list updates when you release the slider.

## Sky viewer

An [Aladin Lite](https://aladin.cds.unistra.fr/AladinLite/doc/) viewer, next to the cross-matches and nearby sources, shows a 2MASS color image centered on the source. The source and its nearby sources are circled. Click a circle to see that source's name, RA and Dec. Changing the nearby-source radius updates the circles.

## Data access

At the bottom of the page is a table of every measurement in the light curve:

| Column                       | Description                                      |
| ---------------------------- | ------------------------------------------------ |
| **ID**                       | The measurement ID                               |
| **Time (Date)**              | Time of the measurement                          |
| **Time (MJD)**               | Time of the measurement as MJD, to five decimals |
| **Frequency**                | Frequency band (GHz)                             |
| **RA**, **Dec**              | Measured position (degrees)                      |
| **Flux Density**             | Flux density (mJy), to three significant figures |
| **Flux Density Uncertainty** | Uncertainty (mJy), to three significant figures  |
| **Flags**                    | Measurement flag mask after applying overrides   |
| **Metadata Labels**          | Text labels on the measurement, or `n/a`         |

- The table starts sorted by time, oldest first. Click any column header to sort by that column.
- Hover over a flux value to see it at full precision.
- The table shows 25 rows per page, with page controls above it.
- The table always lists every measurement, including flagged ones, whatever the plot is set to show.

To download the full light curve, choose a format from **Download as** (Parquet, HDF5 or CSV) and click the download button.
