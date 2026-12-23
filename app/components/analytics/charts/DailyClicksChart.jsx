import DailyAreaChart from "../../charts/DailyAreaChart";
import { CHART_COLORS } from "../../../utils/chartTheme";

// The dashboard's own two lines, drawn on the shared canvas. They stay here, with the
// card that names them, rather than in the shared component: a report chart asking for
// "Total Clicks" and "Completed checkouts" would be a report's guess at what the
// dashboard means. The gradient ids are pinned because the card's markup already
// references them; the shared canvas derives its own otherwise.
const SERIES = [
  {
    dataKey: "clicks",
    name: "Total Clicks",
    color: CHART_COLORS.clicks,
    gradientId: "clicksGradient",
  },
  {
    dataKey: "checkouts",
    name: "Completed checkouts",
    color: CHART_COLORS.success,
    gradientId: "checkoutsGradient",
  },
];

/**
 * The card's own two lines, drawn on the shared canvas. `data` is the daily
 * buckets from buildDailySeries, in the order it returns them; `isNarrow` is the
 * answer the dashboard measured once for its whole grid, handed down so every
 * chart on the screen agrees about it.
 */
export default function DailyClicksChart({ data = [], isNarrow = false }) {
  return <DailyAreaChart data={data} series={SERIES} isNarrow={isNarrow} />;
}
