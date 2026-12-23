import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { CHART_COLORS } from "../../utils/chartTheme";
import { formatCount, formatFullDay } from "../../utils/analytics";
import ChartTooltip from "./ChartTooltip";
import { formatFullDayLabel } from "./dailyTooltipLabel";

// A tall canvas where there is room for it, and a short one that does not eat a
// phone screen. Which one to use is the caller's call: the dashboard measures its
// grid once for the whole screen, a report measures the box it was dropped into.
const WIDE_HEIGHT = 400;
const NARROW_HEIGHT = 260;

// Both axes drop their tick and axis lines and share one ink, so the four props
// they have in common live here rather than being repeated on each axis.
const AXIS_PROPS = {
  stroke: CHART_COLORS.axis,
  fontSize: 12,
  tickLine: false,
  axisLine: false,
};

/**
 * Derived from the dataKey, so the two series of one chart never resolve to the
 * same gradient. Two charts on one page plotting the same dataKey do collide — the
 * first definition wins and the second series paints in the first's colour — so a
 * caller putting two canvases on one screen passes its own `gradientId`, which is
 * used untouched. The dashboard does exactly that, keeping the ids its markup
 * already had.
 */
const gradientIdFor = ({ dataKey, gradientId }) =>
  gradientId ?? `daily-area-${dataKey}`;

/**
 * The tooltip every daily chart draws.
 *
 * The hovered bucket's day heads the box, formatted by the canvas's own
 * `labelFormatter`; one row follows per series that has a value on that bucket.
 * A series that names a `noteKey` puts a second line under its name: the
 * report's comparison series uses it for the comparison day its value came
 * from, so the dashed line never reads as a second count for the same day.
 *
 * Rows come current-first — series without a note lead, the dated comparison
 * follows — and a bucket with no value for a series drops that row instead of
 * printing a zero, which is how a comparison shorter than the window ends its
 * line and its tooltip row together. The card itself is ChartTooltip, so the
 * dashboard's bar and donut tooltips read the same as this one.
 */
function DailyTooltip({ active, payload, label, series = [], formatDay }) {
  if (!active || !payload?.length) return null;

  const bucket = payload[0]?.payload;

  if (!bucket) return null;

  const rows = series
    .map(({ dataKey, name, color, noteKey }) => ({
      dataKey,
      name,
      color: color ?? CHART_COLORS.clicks,
      value: bucket[dataKey],
      note: noteKey ? bucket[noteKey] : null,
      dated: Boolean(noteKey),
    }))
    .sort((a, b) => Number(a.dated) - Number(b.dated))
    .filter(({ value }) => value != null)
    .map(({ name, color, value, note }) => ({
      label: name,
      value: formatCount(value),
      color,
      note: note ? `vs ${formatFullDay(note)}` : null,
    }));

  if (rows.length === 0) return null;

  return (
    <ChartTooltip
      title={
        formatDay
          ? formatDay(label, payload)
          : bucket.key
            ? formatFullDay(bucket.key)
            : label
      }
      rows={rows}
    />
  );
}

/**
 * The daily area chart behind the dashboard's Buy Now Performance card and the
 * report screens' "over time" sections: one canvas, two callers, so the grid,
 * axes, tooltip, legend and animation stay identical wherever a merchant meets
 * them.
 *
 * It draws a canvas and nothing else. Headings, the window a chart covers, and
 * what to show when there is nothing to show all belong to the caller, as does
 * `isNarrow` — see WIDE_HEIGHT for who measures.
 *
 * `data` is one bucket per day, as buildDailySeries produces them. The axis is
 * categorical, so buckets are plotted, and the curve joined, in array order:
 * they have to arrive chronological.
 *
 * `series` are the counts to draw — `{dataKey, name, color?, gradientId?,
 * noteKey?}` — layered and listed in the order they are given, with clicks orange
 * standing in for a series that names no colour. `noteKey` names a field on the
 * bucket that dates that series' value; the tooltip prints that date under the
 * series name.
 *
 * The day the tooltip names is this canvas's business, not the caller's: a chart that
 * labels its buckets with the wrong day is a canvas bug, whatever the caller meant. So
 * the header names each bucket's full day by default — see dailyTooltipLabel — while
 * the X axis keeps its short ticks. A caller that wants a different header passes
 * `labelFormatter`, which goes straight to the tooltip.
 */
export default function DailyAreaChart({
  data = [],
  series = [],
  isNarrow = false,
  labelFormatter = formatFullDayLabel,
}) {
  return (
    <ResponsiveContainer
      width="100%"
      height={isNarrow ? NARROW_HEIGHT : WIDE_HEIGHT}
    >
      <AreaChart
        data={data}
        margin={{
          top: 24,
          right: isNarrow ? 8 : 20,
          left: 0,
          bottom: 0,
        }}
      >
        <defs>
          {series.map(
            ({ dataKey, color = CHART_COLORS.clicks, gradientId }) => {
              const id = gradientIdFor({ dataKey, gradientId });

              return (
                <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              );
            },
          )}
        </defs>

        <CartesianGrid
          strokeDasharray="3 3"
          stroke={CHART_COLORS.grid}
          vertical={false}
        />

        <XAxis
          dataKey="date"
          interval="equidistantPreserveEnd"
          minTickGap={isNarrow ? 32 : 24}
          tickMargin={8}
          {...AXIS_PROPS}
        />

        <YAxis width={36} allowDecimals={false} {...AXIS_PROPS} />

        <Tooltip
          content={<DailyTooltip series={series} formatDay={labelFormatter} />}
        />

        {series.map(
          ({
            dataKey,
            name,
            color = CHART_COLORS.clicks,
            gradientId,
            strokeDasharray,
            fillOpacity = 1,
          }) => (
            <Area
              key={dataKey}
              type="monotone"
              dataKey={dataKey}
              name={name}
              stroke={color}
              strokeDasharray={strokeDasharray}
              activeDot={{ stroke: color }}
              fillOpacity={fillOpacity}
              fill={`url(#${gradientIdFor({ dataKey, gradientId })})`}
              isAnimationActive={!isNarrow}
              animationBegin={200}
              animationDuration={1300}
            />
          ),
        )}

        <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
