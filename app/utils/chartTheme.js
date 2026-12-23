export const CHART_COLORS = {
  clicks: "#FF961B",
  // The one green for anything that counts a completed checkout — the
  // dashboard's Completed checkouts line and report averages alike.
  success: "#198754",
  // The matched red for a metric that moved down against the previous window.
  danger: "#B42318",
  // Purchase-type pair: two shades of the same orange (client feedback on
  // ZR-1756). Blue stays out of the dashboard palette entirely — it is
  // reserved for Sugar-to-Fiber if that product line joins Buy Now.
  oneTime: "#FF961B",
  subscription: "#c67123",
  axis: "#62748e",
  // The dashed prior-period line in report comparisons: deliberately quieter
  // than the orange current series so the report still reads current-first.
  comparison: "#94a3b8",
  grid: "#e2e8f0",
  track: "#E5E7EB",
  // The funnel's taper between steps: lightest member of the orange family.
  funnelConnector: "#FFE3C4",
  surface: "#ffffff",
  text: "#212121",
  label: "#64748b",
};

export const CHART_TOOLTIP_STYLE = {
  background: CHART_COLORS.surface,
  border: `1px solid ${CHART_COLORS.grid}`,
  borderRadius: 8,
  padding: "10px 14px",
  fontSize: 12,
  color: CHART_COLORS.text,
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
};
