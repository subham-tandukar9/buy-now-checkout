import { useEffect, useRef, useState } from "react";
import {
  formatConversionRate,
  formatCount,
  funnelGeometry,
  percentOfClicks,
} from "../../utils/analytics";
import { CHART_COLORS } from "../../utils/chartTheme";
import { useContainerWidth } from "../charts/useContainerWidth";

// The silhouette band under the step columns. The reference card's figure is
// roughly this proportion at dashboard width.
const FIGURE_HEIGHT = 240;
const WIDE_LAYOUT = 840;
const TWO_COLUMN_LAYOUT = 480;
const FADE_TRANSITION = "opacity 0.3s ease";

const EMPTY_TOTALS = {
  clicks: 0,
  checkouts: 0,
  oneTime: 0,
  subscriptions: 0,
};

const VIEW_COMPARISON = "comparison";
const VIEW_ALL_TIME = "all";

const VIEW_OPTIONS = [
  { value: VIEW_COMPARISON, label: "Comparison" },
  { value: VIEW_ALL_TIME, label: "All time" },
];

// The four current dashboard metrics. The first is the whole funnel; the
// remaining three are each read as a share of it. One-time and subscription
// are purchase types split by selling plan, so they sit after checkout as a
// breakdown rather than as additional checkout steps.
const STEPS = [
  { key: "clicks", label: "Buy Now clicks", icon: "cursor" },
  { key: "checkouts", label: "Completed checkouts", icon: "check-circle" },
  { key: "oneTime", label: "One-time purchases", icon: "bag" },
  { key: "subscriptions", label: "Subscription purchases", icon: "refresh" },
];

const LABEL_STYLE = {
  fontSize: 12,
  color: CHART_COLORS.label,
  lineHeight: 1.3,
};
const PERCENT_STYLE = {
  fontSize: 18,
  fontWeight: 600,
  color: CHART_COLORS.text,
  fontVariantNumeric: "tabular-nums",
  lineHeight: 1.3,
};
const COUNT_STYLE = {
  fontSize: 16,
  fontWeight: 600,
  color: CHART_COLORS.text,
  fontVariantNumeric: "tabular-nums",
  lineHeight: 1.3,
};

/**
 * How one figure moved against the previous window. Counts and rates both
 * arrive as numbers here; the card decides whether to pass a count or a rate.
 * A previous zero is "New" when the current figure has data, and an em dash
 * when both windows are empty — never an infinite percentage.
 */
function Delta({ current, previous, label, large = false }) {
  const fontSize = large ? 13 : 12;

  if (!Number.isFinite(current) || !Number.isFinite(previous)) {
    return <span style={{ fontSize, color: CHART_COLORS.label }}>—</span>;
  }

  if (previous === 0) {
    return current > 0 ? (
      <span
        aria-label={`No data for the previous period; ${current} in this period`}
        style={{
          fontSize,
          fontWeight: 600,
          color: CHART_COLORS.success,
          whiteSpace: "nowrap",
        }}
      >
        New
      </span>
    ) : (
      <span style={{ fontSize, color: CHART_COLORS.label }}>—</span>
    );
  }

  const change = ((current - previous) / previous) * 100;
  const direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
  const text = `${Math.abs(change).toFixed(1).replace(/\.0$/, "")}%`;
  const color =
    direction === "up"
      ? CHART_COLORS.success
      : direction === "down"
        ? CHART_COLORS.danger
        : CHART_COLORS.label;
  const directionLabel =
    direction === "up" ? "Up" : direction === "down" ? "Down" : "No change";

  return (
    <span
      aria-label={`${directionLabel} ${text} in ${label} compared with the previous period`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 2,
        fontSize,
        fontWeight: direction === "flat" ? 400 : 600,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {direction !== "flat" ? (
        <span aria-hidden="true">{direction === "up" ? "↑" : "↓"}</span>
      ) : null}
      {text}
    </span>
  );
}

function rateOf(totals) {
  return totals.clicks > 0 ? (totals.checkouts / totals.clicks) * 100 : null;
}

/**
 * The dashboard's conversion card: the Shopify admin's funnel idiom with the
 * dashboard's own four metrics. The headline is completed-checkout conversion;
 * the steps show the current counts and their share of clicks. The period
 * filter switches between the selected range compared with the previous window
 * and the all-time totals; only the comparison view shows deltas.
 *
 * The silhouette is a hand-drawn SVG rather than a chart library: four bars
 * and their tapers are small enough to own, and hand-drawing keeps the orange
 * palette, rounded bars and hover fade consistent with the rest of the page.
 * The percentages carry the exact values; the bars are a silhouette.
 */
export default function FunnelCard({ funnel = {}, range, totals = {} }) {
  const [openFunnel, setOpenFunnel] = useState(true);
  const [view, setView] = useState(VIEW_COMPARISON);
  const [hovered, setHovered] = useState(null);
  const figureRef = useRef(null);
  const switchRef = useRef(null);
  const periodRef = useRef(null);
  const width = useContainerWidth(figureRef);

  const isAllTime = view === VIEW_ALL_TIME;
  // `totals` is the dashboard's all-time snapshot; `funnel` is the selected
  // range. Keeping both here lets the card switch without another request.
  const current = isAllTime
    ? { ...EMPTY_TOTALS, ...totals }
    : (funnel.current ?? EMPTY_TOTALS);
  const previous = isAllTime ? EMPTY_TOTALS : (funnel.previous ?? EMPTY_TOTALS);
  const showComparison = !isAllTime;
  const days = funnel.days ?? range?.days ?? 30;

  const columns = width > WIDE_LAYOUT ? 4 : width > TWO_COLUMN_LAYOUT ? 2 : 1;
  const showGraph = columns === 4;
  const clicks = Number(current.clicks) || 0;
  const checkouts = Number(current.checkouts) || 0;
  const hasClicks = clicks > 0;

  // Polaris custom elements are not form controls React's synthetic onChange
  // understands reliably; listen to the native change event, the same way the
  // report date picker does.
  useEffect(() => {
    const element = switchRef.current;

    if (!element) {
      return undefined;
    }

    const handleChange = () => setOpenFunnel(Boolean(element.checked));

    element.addEventListener("change", handleChange);
    element.addEventListener("input", handleChange);

    return () => {
      element.removeEventListener("change", handleChange);
      element.removeEventListener("input", handleChange);
    };
  }, [showGraph, hasClicks]);

  // The period filter is a native select inside a custom element; read its
  // value from the element rather than relying on a React change handler.
  useEffect(() => {
    const element = periodRef.current;

    if (!element) {
      return undefined;
    }

    const handleChange = () => {
      setView(
        element.value === VIEW_ALL_TIME ? VIEW_ALL_TIME : VIEW_COMPARISON,
      );
    };

    element.addEventListener("change", handleChange);
    element.addEventListener("input", handleChange);

    return () => {
      element.removeEventListener("change", handleChange);
      element.removeEventListener("input", handleChange);
    };
  }, []);

  // Match the switch's handling: set the select's property after render so
  // the displayed option and the card state cannot drift apart.
  useEffect(() => {
    if (periodRef.current) {
      periodRef.current.value = view;
    }
  }, [view]);

  // Keep the custom element's property in sync with the graph state even if
  // React sets `checked` as an attribute rather than a property.
  useEffect(() => {
    if (switchRef.current) {
      switchRef.current.checked = openFunnel;
    }
  }, [openFunnel, showGraph, hasClicks]);

  const rate = formatConversionRate(checkouts, clicks);
  const currentRate = rateOf({ ...current, clicks, checkouts });
  const previousRate = rateOf({
    ...previous,
    clicks: Number(previous.clicks) || 0,
    checkouts: Number(previous.checkouts) || 0,
  });

  const steps = STEPS.map((step) => {
    const value = Number(current[step.key]) || 0;
    const previousValue = Number(previous[step.key]) || 0;
    const percent =
      step.key === "clicks"
        ? hasClicks
          ? "100"
          : "—"
        : hasClicks
          ? percentOfClicks(value, clicks)
          : "—";

    return { ...step, value, previousValue, percent };
  });

  const shares = steps.map((step, index) =>
    index === 0 ? 1 : hasClicks ? step.value / clicks : 0,
  );
  const geometry =
    showGraph && hasClicks
      ? funnelGeometry({
          width,
          height: FIGURE_HEIGHT,
          values: shares,
        })
      : null;

  const shapeOpacity = (key) => (hovered !== null && hovered !== key ? 0.5 : 1);
  const textOpacity = (key) => (hovered !== null && hovered !== key ? 0.35 : 1);

  return (
    <>
      {/* The tooltip sits as a direct child of the section, beside the content
          that triggers it. A tooltip nested inside a slot-assigning host is not
          guaranteed to show (the MetricCard pattern). */}
      <s-tooltip id="funnel-metrics-help">
        Conversion rate is completed checkouts divided by Buy Now clicks.
        Comparison uses the selected period and the window before it; All time
        uses every recorded click. One-time and subscription counts split Buy
        Now clicks by selling plan, so they are purchase types rather than steps
        after checkout.
      </s-tooltip>

      <s-stack direction="block" gap="base">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
          }}
        >
          <div style={{ flex: "1 1 320px", minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <s-text color="subdued" fontSize="small">
                Conversion rate
              </s-text>
              <s-icon
                type="info"
                color="subdued"
                interestFor="funnel-metrics-help"
                accessibilityLabel="How these metrics are counted"
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 2,
              }}
            >
              <s-heading fontSize="large-400">{rate}</s-heading>
              {showComparison ? (
                <Delta
                  current={currentRate}
                  previous={previousRate}
                  label="conversion rate"
                  large
                />
              ) : null}
            </div>

            <s-text color="subdued" fontSize="small">
              {isAllTime
                ? "All time"
                : `${range?.label ?? "Last 30 days"} compared with the previous ${days} days`}
            </s-text>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              flexWrap: "wrap",
              gap: 12,
              marginInlineStart: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flex: "0 0 auto",
              }}
            >
              <s-text color="subdued" fontSize="small">
                Period
              </s-text>
              <div style={{ width: 156 }}>
                <s-select
                  ref={periodRef}
                  label="Data period"
                  labelAccessibilityVisibility="exclusive"
                  value={view}
                  style={{ width: "100%" }}
                >
                  {VIEW_OPTIONS.map((option) => (
                    <s-option key={option.value} value={option.value}>
                      {option.label}
                    </s-option>
                  ))}
                </s-select>
              </div>
            </div>

            {showGraph && hasClicks ? (
              <s-switch
                ref={switchRef}
                label="Open Funnel"
                labelAccessibilityVisibility="visible"
                checked={openFunnel}
              />
            ) : null}
          </div>
        </div>

        {/* The width probe wraps the whole figure area and is always
            rendered, so the ResizeObserver attaches even when the card
            first paints its empty state. */}
        <div ref={figureRef}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              columnGap: 0,
              rowGap: 18,
              alignItems: "start",
            }}
          >
            {steps.map((step, index) => {
              const isColumnStart = index % columns === 0;
              const isColumnEnd = (index + 1) % columns === 0;

              return (
                <div
                  key={step.key}
                  onMouseEnter={() => setHovered(step.key)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    minWidth: 0,
                    paddingInlineStart: isColumnStart ? 0 : 14,
                    paddingInlineEnd: isColumnEnd ? 0 : 14,
                    borderLeft:
                      index > 0 && !isColumnStart
                        ? `1px solid ${CHART_COLORS.grid}`
                        : "none",
                    opacity: textOpacity(step.key),
                    transition: FADE_TRANSITION,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginBottom: 4,
                    }}
                  >
                    <s-icon type={step.icon} color="subdued" />
                    <span style={LABEL_STYLE}>{step.label}</span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      flexWrap: "wrap",
                      gap: 6,
                    }}
                  >
                    <span style={PERCENT_STYLE}>
                      {step.percent === "—" ? "—" : `${step.percent}%`}
                    </span>
                    <span style={COUNT_STYLE}>{formatCount(step.value)}</span>
                    {showComparison ? (
                      <Delta
                        current={step.value}
                        previous={step.previousValue}
                        label={step.label.toLowerCase()}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {showGraph && !hasClicks ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: 160,
              }}
            >
              <s-text color="subdued" fontSize="small">
                {isAllTime
                  ? "No Buy Now clicks recorded yet."
                  : "No Buy Now clicks in this period."}
              </s-text>
            </div>
          ) : null}

          {geometry && openFunnel ? (
            <svg
              width="100%"
              height={FIGURE_HEIGHT}
              viewBox={`0 0 ${width} ${FIGURE_HEIGHT}`}
              role="img"
              aria-label={`Buy Now conversion: ${steps
                .map((step) => `${step.label} ${formatCount(step.value)}`)
                .join(", ")}`}
              style={{ display: "block", marginTop: 16 }}
            >
              <title>Buy Now conversion</title>

              {geometry.laneBoundaries.map((boundary) => (
                <line
                  key={boundary}
                  x1={boundary}
                  x2={boundary}
                  y1={0}
                  y2={FIGURE_HEIGHT}
                  stroke={CHART_COLORS.grid}
                  strokeWidth={1}
                />
              ))}

              {steps.map((step, index) => {
                const bar = geometry.bars[index];
                const connector = geometry.connectors[index];

                return (
                  <g
                    key={step.key}
                    onMouseEnter={() => setHovered(step.key)}
                    onMouseLeave={() => setHovered(null)}
                    style={{
                      opacity: shapeOpacity(step.key),
                      transition: FADE_TRANSITION,
                    }}
                  >
                    {connector ? (
                      <polygon
                        points={connector.points}
                        fill={CHART_COLORS.funnelConnector}
                      />
                    ) : null}

                    <rect
                      x={bar.x}
                      y={bar.y}
                      width={bar.width}
                      height={bar.height}
                      rx={bar.radius}
                      fill={CHART_COLORS.clicks}
                    />
                  </g>
                );
              })}
            </svg>
          ) : null}
        </div>
      </s-stack>
    </>
  );
}
