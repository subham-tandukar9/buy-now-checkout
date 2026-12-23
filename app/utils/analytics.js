export const DEFAULT_RANGE_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_LABEL = { month: "short", day: "numeric", timeZone: "UTC" };

export function addUtcDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function formatDateKey(date) {
  return date.toISOString().slice(0, 10);
}

const FULL_DAY_LABEL = { ...DAY_LABEL, year: "numeric" };

/**
 * 2026-12-14 -> Dec 14, 2026. Reads the bucket's `key` rather than its label so
 * the year is right even when a range spans two of them.
 */
export function formatFullDay(key) {
  return new Date(`${key}T00:00:00.000Z`).toLocaleDateString(
    "en-US",
    FULL_DAY_LABEL,
  );
}

/**
 * Analytics figures as the merchant reads them. Both pages format through these
 * so a count groups the same way on the dashboard as it does in a report.
 */
export function formatCount(value) {
  return (value ?? 0).toLocaleString("en-US");
}

/**
 * Two decimals, so a slow period still reads as a rate: 0.27 rather than 0.
 */
export function formatAverage(value) {
  return (value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function buildDailySeries({ from, to, rows = [] }) {
  const firstDay = startOfUtcDay(from).getTime();
  const lastDay = startOfUtcDay(to).getTime();
  const days = [];

  for (let time = firstDay; time <= lastDay; time += DAY_MS) {
    const date = new Date(time);

    days.push({
      key: formatDateKey(date),
      date: date.toLocaleDateString("en-US", DAY_LABEL),
      clicks: 0,
      checkouts: 0,
    });
  }

  for (const { createdAt, orderId } of rows) {
    const index = Math.floor(
      (new Date(createdAt).getTime() - firstDay) / DAY_MS,
    );

    if (index >= 0 && index < days.length) {
      days[index].clicks += 1;

      if (orderId) {
        days[index].checkouts += 1;
      }
    }
  }

  return days;
}

/**
 * Counts the dashboard's four metrics from a set of click rows: clicks,
 * completed checkouts, one-time clicks and subscription clicks. Called once
 * for the current window and once for the previous one, so the card compares
 * like with like.
 */
export function summarizeClickRows(rows = []) {
  const totals = { clicks: 0, checkouts: 0, oneTime: 0, subscriptions: 0 };

  for (const row of rows) {
    totals.clicks += 1;

    if (row.orderId) {
      totals.checkouts += 1;
    }

    if (row.sellingPlanId == null) {
      totals.oneTime += 1;
    } else {
      totals.subscriptions += 1;
    }
  }

  return totals;
}

/**
 * The three numbers a click series is usually read for: the total, the daily
 * average and the busiest day. One pass, since the buckets are already built.
 *
 * The average divides by every day in the range, quiet ones included, so a
 * short spike cannot inflate it. `highest` is null when nothing was clicked —
 * a day with zero clicks in it is not a peak — and ties keep the earlier day.
 */
export function summarizeClicks(series = []) {
  let total = 0;
  let highest = null;

  for (const day of series) {
    total += day.clicks;

    if (day.clicks > 0 && (highest === null || day.clicks > highest.clicks)) {
      highest = day;
    }
  }

  return {
    total,
    averagePerDay: series.length > 0 ? total / series.length : 0,
    highest: highest ? { key: highest.key, clicks: highest.clicks } : null,
  };
}

/**
 * The dashboard's variant query groups by selling plan too (null = one-time),
 * so a variant sold both ways arrives as two rows. Fold them back into one
 * entry per variant carrying the `oneTime`/`subscriptions` split. Ranking and
 * the top-N cut are `rankTopVariants`' job, so every purchase-type lens can
 * rank the same folded rows from its own point of view.
 */
export function foldVariantTotals(rows = []) {
  const byVariant = new Map();

  for (const {
    variantId,
    variantName,
    productName,
    sellingPlanId,
    _count,
  } of rows) {
    const clicks = _count.id;
    const variant = byVariant.get(variantId);

    if (variant) {
      variant.clicks += clicks;

      if (sellingPlanId == null) {
        variant.oneTime += clicks;
      } else {
        variant.subscriptions += clicks;
      }
    } else {
      byVariant.set(variantId, {
        variantId,
        variantName,
        productName,
        clicks,
        oneTime: sellingPlanId == null ? clicks : 0,
        subscriptions: sellingPlanId == null ? 0 : clicks,
      });
    }
  }

  return [...byVariant.values()];
}

/**
 * The top `limit` variants under one lens — total clicks, one-time or
 * subscription — most-clicked first. Variants with nothing under that lens
 * are left out, so a filtered list never draws an empty bar.
 */
export function rankTopVariants(variants = [], key = "clicks", limit = 10) {
  return variants
    .filter((variant) => (variant[key] ?? 0) > 0)
    .sort((a, b) => b[key] - a[key])
    .slice(0, limit);
}

/**
 * The funnel card's headline: completed checkouts as a share of clicks. A
 * store with no clicks yet has no rate to report, so it shows the dash — the
 * same empty value the metric cards use — rather than a 0.00% that claims a
 * measured zero conversion. Two decimals keep a low rate (2.77%) readable.
 */
export function formatConversionRate(checkouts, clicks) {
  if (!Number.isFinite(clicks) || clicks <= 0) return "—";
  const share = Number.isFinite(checkouts) ? (checkouts / clicks) * 100 : 0;
  return `${share.toFixed(2)}%`;
}

/**
 * One step's share of clicks, two decimals and without the percent sign so
 * the card can own the typography around it ("Completed checkouts 2.77%").
 */
export function percentOfClicks(value, clicks) {
  if (!Number.isFinite(value) || !Number.isFinite(clicks) || clicks <= 0) {
    return "0.00";
  }

  return ((value / clicks) * 100).toFixed(2);
}

/**
 * The silhouette under the step columns: one bar per step on a shared
 * baseline, joined by light tapers, the way the reference card's stages meet.
 *
 * `values` are each step's share of the first step (the first is always 1).
 * Each later bar is drawn at its own share, with `barFloor` keeping a small
 * rate visible. The steps are deliberately not forced to descend: one-time
 * and subscription are purchase types split by selling plan, so a later step
 * can legitimately be higher than the one before. The printed percentages
 * carry the exact ratio; this is a silhouette, not a scale.
 *
 * Width is the measured card content width; the steps divide it evenly.
 */
export function funnelGeometry({
  width,
  height,
  values = [],
  barFloor = 0.12,
  barGap = 0.16,
  barRadius = 6,
}) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    values.length === 0
  ) {
    return null;
  }

  const laneWidth = width / values.length;
  const barWidth = laneWidth * (1 - barGap);

  const bars = values.map((value, index) => {
    const share = index === 0 ? 1 : Math.max(Number(value) || 0, barFloor);
    const barHeight = height * share;

    return bar(
      round(index * laneWidth + (laneWidth - barWidth) / 2),
      round(height - barHeight),
      round(barWidth),
      round(barHeight),
      barRadius,
    );
  });

  const connectors = bars.slice(0, -1).map((left, index) => {
    const right = bars[index + 1];

    return polygon([
      [left.x + left.width, left.y],
      [left.x + left.width, height],
      [right.x, height],
      [right.x, right.y],
    ]);
  });

  return {
    bars,
    connectors,
    laneBoundaries: values
      .slice(1)
      .map((_, index) => round((index + 1) * laneWidth)),
  };
}

function bar(x, y, width, height, radius) {
  return { x, y, width, height, radius };
}

function polygon(points) {
  return {
    points: points.map(([x, y]) => `${round(x)},${round(y)}`).join(" "),
  };
}

function round(value) {
  return Math.round(value * 100) / 100;
}

function startOfUtcDay(date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function formatRangeLabel(from, to) {
  const withYear = { ...DAY_LABEL, year: "numeric" };
  const sameYear = from.getUTCFullYear() === to.getUTCFullYear();
  const fromLabel = from.toLocaleDateString(
    "en-US",
    sameYear ? DAY_LABEL : withYear,
  );

  return `${fromLabel} - ${to.toLocaleDateString("en-US", withYear)}`;
}

export function getRecentRange(days = DEFAULT_RANGE_DAYS, now = new Date()) {
  const lastDay = startOfUtcDay(now);
  const end = addUtcDays(lastDay, 1);
  const start = addUtcDays(end, -days);

  return {
    days,
    start,
    end,
    lastDay,
    fromKey: formatDateKey(start),
    toKey: formatDateKey(lastDay),
    label: formatRangeLabel(start, lastDay),
  };
}
