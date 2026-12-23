import {
  COMPARISON_FROM_PARAM,
  COMPARISON_PARAM,
  COMPARISON_TO_PARAM,
  CUSTOM_RANGE,
  DEFAULT_DATE_RANGE,
} from "./dateRangePresets";

export const REPORTS_PATH = "/app/reports";
export const BUY_NOW_CLICKS_REPORT_PATH = `${REPORTS_PATH}/buy-now-clicks`;

export const REPORTS = [
  {
    name: "Buy Now Clicks",
    category: "Buy Now clicks",
    href: BUY_NOW_CLICKS_REPORT_PATH,
  },
  {
    name: "Completed checkouts",
    category: "Buy Now clicks",
    href: null,
  },
  {
    name: "One-time purchases",
    category: "Purchases",
    href: null,
  },
  {
    name: "Subscription purchases",
    category: "Purchases",
    href: null,
  },
  {
    name: "Product and variant clicks",
    category: "Products",
    href: null,
  },
];

export function buildFilterSearch({ range, from, to } = {}) {
  const params = new URLSearchParams();
  params.set("range", range ?? DEFAULT_DATE_RANGE);

  if (range === CUSTOM_RANGE && from && to) {
    params.set("from", from);
    params.set("to", to);
  }

  return `?${params}`;
}

/**
 * The comparison is a separate filter, so changing the report range must not
 * silently drop it. Copies whichever comparison params are already in the URL
 * onto the new report-range search.
 */
export function withComparisonParams(search, currentSearch) {
  const params = new URLSearchParams(search);
  const current = new URLSearchParams(currentSearch);

  for (const key of [
    COMPARISON_PARAM,
    COMPARISON_FROM_PARAM,
    COMPARISON_TO_PARAM,
  ]) {
    if (current.has(key)) {
      params.set(key, current.get(key));
    }
  }

  return `?${params}`;
}

/**
 * Writes a comparison selection onto the current report URL, leaving the
 * report's own range params untouched.
 */
export function buildComparisonSearch(currentSearch, { mode, from, to } = {}) {
  const params = new URLSearchParams(currentSearch);
  params.set(COMPARISON_PARAM, mode);

  if (mode === CUSTOM_RANGE && from && to) {
    params.set(COMPARISON_FROM_PARAM, from);
    params.set(COMPARISON_TO_PARAM, to);
  } else {
    params.delete(COMPARISON_FROM_PARAM);
    params.delete(COMPARISON_TO_PARAM);
  }

  return `?${params}`;
}
