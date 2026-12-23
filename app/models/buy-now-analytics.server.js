import prisma from "../db.server";
import {
  addUtcDays,
  buildDailySeries,
  foldVariantTotals,
  rankTopVariants,
  summarizeClickRows,
  summarizeClicks,
} from "../utils/analytics";

const SUCCESS = "success";
const TOP_VARIANTS = 10;

function lastDayOf(range) {
  return range.lastDay ?? addUtcDays(range.end, -1);
}

export async function getDashboardOverview({ shop, range }) {
  const comparisonStart = addUtcDays(range.start, -range.days);

  const [clicks, checkouts, oneTime, subscriptions, variants, rows] =
    await Promise.all([
      prisma.buyNowClick.count({
        where: { shop, status: SUCCESS },
      }),

      prisma.buyNowClick.count({
        where: { shop, status: SUCCESS, orderId: { not: null } },
      }),

      prisma.buyNowClick.count({
        where: { shop, status: SUCCESS, sellingPlanId: null },
      }),

      prisma.buyNowClick.count({
        where: { shop, status: SUCCESS, sellingPlanId: { not: null } },
      }),

      prisma.buyNowClick.groupBy({
        by: ["variantId", "variantName", "productName", "sellingPlanId"],
        where: { shop, status: SUCCESS },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
      }),

      // Every click in the current window and the window before it. Splitting
      // the rows here gives the daily series and the period comparison from
      // one query instead of running a count for every day.
      prisma.buyNowClick.findMany({
        where: {
          shop,
          status: SUCCESS,
          createdAt: { gte: comparisonStart, lt: range.end },
        },
        select: { createdAt: true, orderId: true, sellingPlanId: true },
      }),
    ]);

  const currentRows = [];
  const previousRows = [];

  for (const row of rows) {
    if (row.createdAt >= range.start) {
      currentRows.push(row);
    } else {
      previousRows.push(row);
    }
  }

  const currentFunnel = summarizeClickRows(currentRows);
  const previousFunnel = summarizeClickRows(previousRows);
  const foldedVariants = foldVariantTotals(variants);

  return {
    totals: { clicks, checkouts, oneTime, subscriptions },

    clicksByDay: buildDailySeries({
      from: range.start,
      to: range.lastDay,
      rows: currentRows,
    }),

    funnel: {
      current: currentFunnel,
      previous: previousFunnel,
      days: range.days,
    },

    topVariants: {
      all: rankTopVariants(foldedVariants, "clicks", TOP_VARIANTS),
      oneTime: rankTopVariants(foldedVariants, "oneTime", TOP_VARIANTS),
      subscriptions: rankTopVariants(
        foldedVariants,
        "subscriptions",
        TOP_VARIANTS,
      ),
    },

    range: {
      days: range.days,
      fromKey: range.fromKey,
      toKey: range.toKey,
      label: range.label,
    },
  };
}

export async function getBuyNowClicksReport({
  shop,
  range,
  comparison = null,
}) {
  const [rows, comparisonRows] = await Promise.all([
    prisma.buyNowClick.findMany({
      where: {
        shop,
        status: SUCCESS,
        createdAt: { gte: range.start, lt: range.end },
      },
      select: { createdAt: true },
    }),

    comparison
      ? prisma.buyNowClick.findMany({
          where: {
            shop,
            status: SUCCESS,
            createdAt: { gte: comparison.start, lt: comparison.end },
          },
          select: { createdAt: true },
        })
      : Promise.resolve([]),
  ]);

  const clicksByDay = buildDailySeries({
    from: range.start,
    to: lastDayOf(range),
    rows,
  });

  const { total, averagePerDay, highest } = summarizeClicks(clicksByDay);

  let comparisonData = null;

  if (comparison) {
    const comparisonByDay = buildDailySeries({
      from: comparison.start,
      to: lastDayOf(comparison),
      rows: comparisonRows,
    });
    const comparisonSummary = summarizeClicks(comparisonByDay);

    comparisonData = {
      clicksByDay: comparisonByDay,
      totalClicks: comparisonSummary.total,
      averagePerDay: comparisonSummary.averagePerDay,
      highest: comparisonSummary.highest,
    };
  }

  return {
    clicksByDay,
    totalClicks: total,
    averagePerDay,
    highest,
    comparison: comparisonData,
  };
}
