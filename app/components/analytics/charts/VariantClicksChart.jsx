import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
  Rectangle,
  useActiveTooltipLabel,
  useIsTooltipActive,
} from "recharts";
import { CHART_COLORS } from "../../../utils/chartTheme";
import { formatCount } from "../../../utils/analytics";
import ChartTooltip from "../../charts/ChartTooltip";

const WIDE_ROW_HEIGHT = 70;
const NARROW_ROW_HEIGHT = 58;
const WIDE_LABEL_GUTTER = 40;
const NARROW_LABEL_GUTTER = 28;
const WIDE_NAME_LIMIT = 46;
const NARROW_NAME_LIMIT = 26;
const BAR_RADIUS = [5, 5, 5, 5];

// How far the other rows recede while one is hovered — the same treatment the
// Purchase Type donut gives its inactive sectors, so the two cards read as
// one interaction.
const DIMMED_OPACITY = 0.3;
const DIMMED_LABEL_OPACITY = 0.35;

// The section's top-right filter. Each mode draws its own pre-ranked list
// from the loader in its own colour — subscription bars wear the donut's
// subscription orange, so the two charts read as the same split.
const MODES = [
  {
    key: "all",
    label: "All",
    dataKey: "clicks",
    color: CHART_COLORS.clicks,
  },
  {
    key: "oneTime",
    label: "One-time",
    dataKey: "oneTime",
    color: CHART_COLORS.oneTime,
  },
  {
    key: "subscriptions",
    label: "Subscription",
    dataKey: "subscriptions",
    color: CHART_COLORS.subscription,
  },
];

// The total wears a neutral dot because it is the sum of the two figures under
// it rather than a series of its own; the split then carries the same oranges
// the bars and the donut use.
const BREAKDOWN = [
  { key: "clicks", name: "Clicks", color: CHART_COLORS.label },
  { key: "oneTime", name: "One-time", color: CHART_COLORS.oneTime },
  {
    key: "subscriptions",
    name: "Subscription",
    color: CHART_COLORS.subscription,
  },
];

function truncateName(name, limit) {
  return name.length > limit ? `${name.slice(0, limit - 1).trimEnd()}…` : name;
}

/**
 * Whether a row should recede while the tooltip shows a different one. The
 * tooltip's own active row is the single source of truth — the same hooks the
 * Purchase Type donut reads — so the dim can never drift from what the
 * tooltip considers hovered. Rows are matched by their label, which is the
 * category the tooltip activates on.
 */
function useRowDim(name) {
  const activeLabel = useActiveTooltipLabel();
  const isAnyActive = useIsTooltipActive();

  if (!isAnyActive || activeLabel == null || name == null) return false;

  return String(activeLabel) !== String(name);
}

/**
 * The bar, drawn by hand for two reasons: it can dim the rows the tooltip
 * isn't on, and Recharts' own hover decorations stay out — `activeBar` paints
 * an outline and the Tooltip cursor rect carries a legacy `stroke: #ccc`,
 * which together read as an unwanted border around the hovered bar.
 *
 * Mounted as an element (`shape={<TrackedBar />}`), not passed as a function:
 * Recharts calls shape functions inline, where hooks would be illegal.
 */
function TrackedBar({ x, y, width, height, fill, payload }) {
  const dimmed = useRowDim(payload?.name);

  if (!(width > 0)) return null;

  return (
    <Rectangle
      x={x}
      y={y}
      width={width}
      height={height}
      radius={BAR_RADIUS}
      fill={fill}
      stroke="none"
      fillOpacity={dimmed ? DIMMED_OPACITY : 1}
      style={{ transition: "fill-opacity 0.3s ease" }}
    />
  );
}

/** The variant name above the bar and its click count to the right. */
function VariantBarLabel({
  x,
  y,
  height,
  value,
  parentViewBox,
  index,
  rows,
  nameLimit,
  labelGutter,
}) {
  const name = rows?.[index]?.name;
  const dimmed = useRowDim(name);

  return (
    <g
      style={{
        opacity: dimmed ? DIMMED_LABEL_OPACITY : 1,
        transition: "opacity 0.3s ease",
      }}
    >
      <text x={x} y={y - 8} fill={CHART_COLORS.label} fontSize={12}>
        <title>{name}</title>
        {truncateName(name ?? "", nameLimit)}
      </text>

      <text
        x={x + parentViewBox.width + 8 - labelGutter}
        y={y + height / 2}
        fill={CHART_COLORS.text}
        fontSize={12}
        fontWeight={600}
        dominantBaseline="middle"
      >
        {value}
      </text>
    </g>
  );
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const row = payload[0].payload;

  return (
    <ChartTooltip
      title={row.name}
      rows={BREAKDOWN.map(({ key, name, color }) => ({
        label: name,
        value: formatCount(row[key]),
        color,
      }))}
    />
  );
};

export default function VariantClicksChart({ data = {}, isNarrow = false }) {
  const [mode, setMode] = useState("all");
  const active = MODES.find((candidate) => candidate.key === mode) ?? MODES[0];

  const chartData = (data[active.key] ?? []).map(
    ({
      variantId,
      variantName,
      productName,
      clicks,
      oneTime = 0,
      subscriptions = 0,
    }) => ({
      variantId,
      name:
        variantName === "Default Title"
          ? productName
          : `${productName}: ${variantName}`,
      clicks,
      oneTime,
      subscriptions,
    }),
  );

  const labelGutter = isNarrow ? NARROW_LABEL_GUTTER : WIDE_LABEL_GUTTER;
  const rowHeight = isNarrow ? NARROW_ROW_HEIGHT : WIDE_ROW_HEIGHT;
  const nameLimit = isNarrow ? NARROW_NAME_LIMIT : WIDE_NAME_LIMIT;
  const margin = { top: 20, right: labelGutter, left: 0, bottom: 0 };

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: "8px",
          margin: "0 0 8px",
        }}
      >
        {MODES.map((candidate) => (
          <s-button
            key={candidate.key}
            variant={candidate.key === active.key ? "primary" : "tertiary"}
            onClick={() => setMode(candidate.key)}
          >
            {candidate.label}
          </s-button>
        ))}
      </div>

      {chartData.length === 0 ? (
        <s-text color="subdued">
          No {active.label.toLowerCase()} clicks yet.
        </s-text>
      ) : (
        <ResponsiveContainer width="100%" height={chartData.length * rowHeight}>
          <BarChart data={chartData} layout="vertical" margin={margin}>
            <CartesianGrid horizontal={false} vertical={false} />

            <XAxis type="number" hide />

            <YAxis
              type="category"
              dataKey="name"
              axisLine={false}
              tickLine={false}
              hide
            />

            {/* cursor={false}: the default cursor is a rect whose legacy
                `stroke: #ccc` drew a border around the hovered row. */}
            <Tooltip content={CustomTooltip} cursor={false} />

            <Bar
              dataKey={active.dataKey}
              fill={active.color}
              barSize={10}
              background={{
                fill: CHART_COLORS.track,
                radius: 5,
              }}
              shape={<TrackedBar />}
              label={
                <VariantBarLabel
                  rows={chartData}
                  nameLimit={nameLimit}
                  labelGutter={labelGutter}
                />
              }
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </>
  );
}
