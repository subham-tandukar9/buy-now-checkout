import { formatFullDay } from "../../utils/analytics";

/**
 * The day a daily chart's tooltip header names.
 *
 * The axis is categorical and plots the short label ("Nov 28"), so that is the string
 * recharts hands the formatter, alongside the active payload entries whose `payload` is
 * the original bucket. The real day has to come back out of the bucket's `key`:
 * formatFullDay("Nov 28") reads "Invalid Date" to the merchant, and a custom range that
 * crosses a year makes a bare "Nov 28" ambiguous besides.
 *
 * Exported so the date logic can be tested — recharts shows nothing of its own under
 * server rendering, so without this the header would be pinned as a string rather than
 * proven. verify-daily-area-chart.mjs drives it through recharts' own tooltip content.
 */
export function formatFullDayLabel(label, payload) {
  const key = payload?.[0]?.payload?.key;

  return key ? formatFullDay(key) : label;
}
