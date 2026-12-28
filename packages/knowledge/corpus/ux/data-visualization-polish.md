---
id: data-visualization-polish
name: Data Visualization Polish
summary: UI conventions for presenting charts/graphs well — colour accessibility for data series, tooltip/hover-detail behaviour, legend behaviour, and chart-specific empty states — distinct from choosing a chart type (a data-science concern) or a charting library's raw API.
scope: pattern
appliesTo:
  - chart
  - graph
  - data visualization
  - dataviz
  - colorblind
  - colour vision deficiency
  - tooltip
  - legend
  - series
  - insufficient data
  - polish
  - craft
requirements:
  - id: chart-colorblind-safe-palette
    rule: "Never distinguish two data series by hue alone, and default to a colorblind-safe categorical palette rather than an arbitrary rainbow — the Okabe-Ito 8-color set (#000000, #E69F00, #56B4E9, #009E73, #F0E442, #0072B2, #D55E00, #CC79A7) is the de facto standard, purpose-built to stay distinguishable under red-green and blue-yellow colour vision deficiency. Pair colour with a second channel (line-dash pattern, marker shape, or direct end-of-line labelling) wherever the chart genuinely needs more than ~8 distinguishable series. This applies WCAG 1.4.1 (Use of Colour) to charts."
    when: Any chart/graph with 2+ data series distinguished by colour.
  - id: chart-tooltip-hover-accessibility
    rule: A chart tooltip must repeat the data point's exact values on both axes plus any relevant context, not just restate what a dot's position already implies. Because hover-triggered tooltips are additional content per WCAG 1.4.13 (Content on Hover or Focus), a custom (non-native-title-attribute) tooltip must also be reachable by keyboard focus (not mouse-hover-only), dismissible without moving focus, and stay visible while the pointer moves onto the tooltip itself — a plain `:hover`-only tooltip fails all three. For charts with very small or densely-packed data points where even a focus-triggered tooltip becomes impractical, provide the same data as an accessible data table, not silence.
    when: Any chart where hovering or focusing a data point reveals a tooltip.
  - id: chart-legend-toggle-and-placement
    rule: A chart legend should explain what each colour/shape/size means, and — when a chart has enough series that hiding one aids comparison — clicking a legend item should toggle that series' visibility, with the hidden item rendered at reduced opacity in the legend itself as the visual confirmation of its state. Prefer labelling series directly on the chart over a separate legend when there are few enough series for it to stay legible — this avoids a long legend competing for attention with the data itself.
    when: Any chart with a legend, especially one showing 3+ data series.
  - id: chart-insufficient-data-state
    rule: A chart with zero or too-few data points to render meaningfully needs its own distinct empty-state message (e.g. "Not enough data for this period"), not a blank canvas or the chart component silently failing to render.
    when: Any chart whose data source returns zero, one, or otherwise insufficient points to plot. Where more data will come with use, say what unlocks the chart, such as 'Needs 2 weeks of data' or 'Unlocked after 500 steps'.
defining:
  - chart-colorblind-safe-palette
  - chart-tooltip-hover-accessibility
  - chart-legend-toggle-and-placement
  - chart-insufficient-data-state
---
