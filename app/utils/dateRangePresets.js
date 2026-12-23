const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const DATE_RANGE_OPTIONS = [
  { value: "7", label: "Last 7 days", days: 7 },
  { value: "30", label: "Last 30 days", days: 30 },
  { value: "90", label: "Last 90 days", days: 90 },
  { value: "365", label: "Last 365 days", days: 365 },
];

export const DEFAULT_DATE_RANGE = "30";

export const PREVIOUS_RANGE_OPTIONS = [
  { value: "7", label: "Previous 7 days", days: 7 },
  { value: "30", label: "Previous 30 days", days: 30 },
  { value: "90", label: "Previous 90 days", days: 90 },
  { value: "365", label: "Previous 365 days", days: 365 },
];

export const NO_COMPARISON = "none";
export const COMPARISON_PARAM = "compare";
export const COMPARISON_FROM_PARAM = "compareFrom";
export const COMPARISON_TO_PARAM = "compareTo";

/**
 * The widest window a report will plot, in days. A caller opts into it by
 * handing this to validateRange() or resolveDateRange() as `maxDays`; a
 * filter that does not ask stays unbounded, as it always was.
 */
export const MAX_REPORT_RANGE_DAYS = 365;

/**
 * The fifth way to filter, kept out of DATE_RANGE_OPTIONS on purpose: those are
 * presets with a day count and a fixed label, while this one means "whatever
 * dates the merchant picked". The filter button shows the range itself for
 * custom, and that fallback only works while getPresetByValue says no.
 */
export const CUSTOM_RANGE = "custom";
export const CUSTOM_RANGE_OPTION = {
  value: CUSTOM_RANGE,
  label: "Custom Range",
};

/** Everything the date filter offers, in the order it offers it. */
export const FILTER_OPTIONS = [...DATE_RANGE_OPTIONS, CUSTOM_RANGE_OPTION];

export function getPresetByValue(value) {
  return DATE_RANGE_OPTIONS.find((option) => option.value === value) ?? null;
}

/**
 * The rules a hand-picked range has to satisfy, in the order a merchant would
 * hit them: format, then order, then the future, then — only when the caller
 * hands over a `maxDays` — the length cap. A filter that names no cap still
 * has its three rules. Returns "" when the range is usable, so the caller can
 * render whatever comes back straight into a field's error slot.
 *
 * resolveDateRange() is deliberately more forgiving than this: it clamps a
 * future `to` down to today rather than rejecting the URL, because a shared
 * link is worth rescuing. This is the strict version, for input typed by hand.
 */
export function validateRange({ from, to, today, maxDays }) {
  const fromDay = parseDateKey(from);
  const toDay = parseDateKey(to);

  if (!fromDay || !toDay) {
    return "Enter both a valid start and end date (YYYY-MM-DD).";
  }

  if (from > to) {
    return "Start date must be on or before end date.";
  }

  if (today && (from > today || to > today)) {
    return "Dates after today are not available.";
  }

  if (maxDays) {
    const spanDays = (toDay - fromDay) / DAY_MS + 1;

    if (spanDays > maxDays) {
      return `Date range can be at most ${maxDays} days.`;
    }
  }

  return "";
}

export function parseDateKey(value) {
  if (typeof value !== "string" || !DATE_KEY_PATTERN.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDay(date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatDayWithYear(date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatRangeLabel(fromKey, toKey) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);

  if (!from || !to) {
    return "";
  }

  if (from.getUTCFullYear() === to.getUTCFullYear()) {
    return `${formatDay(from)} – ${formatDayWithYear(to)}`;
  }

  return `${formatDayWithYear(from)} – ${formatDayWithYear(to)}`;
}

function formatFullDay(date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * The filter's preset summary spells the window out in full: the trigger
 * button says "Last 30 days", but the popover shows the dates that label
 * stands for. The pair is inclusive, the same as the date picker's value.
 */
export function formatLongRangeLabel(fromKey, toKey) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);

  if (!from || !to) {
    return "";
  }

  return `From ${formatFullDay(from)} to ${formatFullDay(to)}`;
}

/**
 * The dates a preset covers, ending on `todayKey`. This is the popover's
 * preview of a preset before Apply; resolveDateRange() makes the same
 * calculation for the loader, but reads it from search params.
 */
export function resolvePresetDates(value, todayKey) {
  const preset = getPresetByValue(value);
  const today = parseDateKey(todayKey);

  if (!preset || !today) {
    return null;
  }

  const start = new Date(today);
  start.setUTCDate(today.getUTCDate() - (preset.days - 1));

  return { from: formatDateKey(start), to: formatDateKey(today) };
}

/**
 * The window immediately before an inclusive range, of the same length. The
 * comparison picker starts here so it has a meaningful selection before the
 * report itself learns how to use one.
 */
export function getPreviousRange(fromKey, toKey) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);

  if (!from || !to || from > to) {
    return null;
  }

  const spanDays = (to - from) / DAY_MS + 1;
  const previousTo = new Date(from.getTime() - DAY_MS);
  const previousFrom = new Date(previousTo.getTime() - (spanDays - 1) * DAY_MS);

  return {
    from: formatDateKey(previousFrom),
    to: formatDateKey(previousTo),
  };
}

/**
 * The `days`-long window that ends the day before `primaryFromKey`. The
 * comparison popup's Previous presets are measured from the report window's
 * start, not from today, so switching the report to Last 7 days moves
 * "Previous 7 days" with it.
 */
export function resolvePreviousRange(days, primaryFromKey) {
  const from = parseDateKey(primaryFromKey);

  if (!from || !Number.isFinite(days) || days < 1) {
    return null;
  }

  const previousTo = new Date(from.getTime() - DAY_MS);
  const previousFrom = new Date(previousTo.getTime() - (days - 1) * DAY_MS);

  return {
    from: formatDateKey(previousFrom),
    to: formatDateKey(previousTo),
  };
}

/**
 * The comparison the report starts on before the URL names one: the Previous
 * preset that matches the report length when one exists, otherwise the
 * preceding window of the same length as Custom.
 */
export function getDefaultComparisonRange(fromKey, toKey) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);

  if (!from || !to || from > to) {
    return null;
  }

  const span = Math.round((to - from) / DAY_MS) + 1;
  const matching = PREVIOUS_RANGE_OPTIONS.find(
    (option) => option.days === span,
  );

  if (matching) {
    const range = resolvePreviousRange(matching.days, fromKey);

    if (range) {
      return { mode: matching.value, ...range };
    }
  }

  const previous = getPreviousRange(fromKey, toKey);

  return previous ? { mode: CUSTOM_RANGE, ...previous } : null;
}

/**
 * The comparison window the loader should query. `compare=none` turns it off;
 * Previous presets count back from the report's start; Custom uses the two
 * comparison params. A custom range that overlaps the report, or otherwise
 * fails validation, falls back to the default previous window so a shared link
 * still lands on a readable report.
 *
 * The returned start/end are Date boundaries for Prisma (end exclusive); the
 * loader strips them before sending the comparison to the client.
 */
export function resolveComparisonRange(
  searchParams,
  primary,
  { maxDays } = {},
) {
  const requested = searchParams.get(COMPARISON_PARAM);

  if (requested === NO_COMPARISON) {
    return null;
  }

  const fallback = getDefaultComparisonRange(primary.from, primary.to);

  const toResolved = (mode, range) => {
    const start = parseDateKey(range.from);
    const endDay = parseDateKey(range.to);

    if (!start || !endDay) {
      return null;
    }

    const end = new Date(endDay);
    end.setUTCDate(end.getUTCDate() + 1);

    return {
      mode,
      from: range.from,
      to: range.to,
      start,
      end,
    };
  };

  if (requested === CUSTOM_RANGE) {
    const from = searchParams.get(COMPARISON_FROM_PARAM);
    const to = searchParams.get(COMPARISON_TO_PARAM);
    const message = validateRange({
      from,
      to,
      today: primary.today,
      maxDays,
    });
    const overlaps = !message && from <= primary.to && to >= primary.from;

    if (!message && !overlaps) {
      return toResolved(CUSTOM_RANGE, { from, to });
    }

    return fallback ? toResolved(fallback.mode, fallback) : null;
  }

  const preset = PREVIOUS_RANGE_OPTIONS.find(
    (option) => option.value === requested,
  );

  if (preset) {
    const range = resolvePreviousRange(preset.days, primary.from);

    if (range) {
      return toResolved(preset.value, range);
    }
  }

  return fallback ? toResolved(fallback.mode, fallback) : null;
}

export function resolveDateRange(
  searchParams,
  now = new Date(),
  { maxDays } = {},
) {
  const requested = searchParams.get("range");
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  const today = new Date(end.getTime() - DAY_MS);

  if (requested === "custom") {
    const requestedFrom = parseDateKey(searchParams.get("from"));
    const requestedTo = parseDateKey(searchParams.get("to"));

    const customTo = requestedTo && requestedTo > today ? today : requestedTo;

    // The cap bounds the daily buckets the loader queries, and the loader
    // queries requestedFrom..customTo — so the span is measured after the
    // future clamp. A shared link whose actually-queried window fits the cap
    // is a good link, however far past today its author wrote the end date;
    // only a clamped window over the cap falls back, like any other unusable
    // custom range.
    if (
      requestedFrom &&
      customTo &&
      requestedFrom <= customTo &&
      (!maxDays || (customTo - requestedFrom) / DAY_MS + 1 <= maxDays)
    ) {
      const customEnd = new Date(customTo);
      customEnd.setUTCDate(customEnd.getUTCDate() + 1);

      return {
        range: "custom",
        start: requestedFrom,
        end: customEnd,
        from: formatDateKey(requestedFrom),
        to: formatDateKey(customTo),
        today: formatDateKey(today),
      };
    }
  }

  const preset =
    getPresetByValue(requested) ?? getPresetByValue(DEFAULT_DATE_RANGE);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - preset.days);

  return {
    range: preset.value,
    start,
    end,
    from: formatDateKey(start),
    to: formatDateKey(today),
    today: formatDateKey(today),
  };
}

export function formatDateKey(date) {
  return date.toISOString().slice(0, 10);
}

export function analyticsFilterHref({ range, from, to } = {}) {
  const params = new URLSearchParams();
  params.set("range", range ?? DEFAULT_DATE_RANGE);

  if (range === CUSTOM_RANGE && from && to) {
    params.set("from", from);
    params.set("to", to);
  }

  return `/app/analytics?${params.toString()}`;
}
