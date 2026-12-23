/**
 * The metric card both analytics pages use: a title, one big figure and a line
 * that says how to read it.
 *
 * Presentational by design. `value` arrives already formatted ("1,234", "0.27",
 * "—"), because a count, an average and an empty state are formatted by the
 * page that owns them, not by the card. Same for `caption`: the dashboard says
 * "All time", a report says what its date filter covered.
 */
export default function MetricCard({
  heading,
  value,
  caption,
  comparison,
  href,
  tooltip,
  tooltipId,
}) {
  const accessibleName = `View the ${heading} report`;
  const showTooltip = Boolean(href && tooltipId);

  return (
    <s-section>
      {/* An `s-tooltip` finds its trigger by id, and the host will not show one
          nested inside a component that assigns slots to its children — so it
          sits here, next to the row that holds the link, rather than inside it. */}
      {showTooltip ? (
        <s-tooltip id={tooltipId}>{tooltip ?? accessibleName}</s-tooltip>
      ) : null}

      <s-stack
        direction="inline"
        gap="small-200"
        alignItems="center"
        justifyContent="space-between"
      >
        <s-heading>{heading}</s-heading>

        {href ? (
          <s-link
            href={href}
            accessibilityLabel={accessibleName}
            {...(showTooltip ? { interestFor: tooltipId } : {})}
          >
            <s-icon type="page-report" color="subdued" />
          </s-link>
        ) : null}
      </s-stack>

      <s-heading fontSize="large-400">{value}</s-heading>

      {caption ? (
        <s-text color="subdued" fontSize="small">
          {caption}
        </s-text>
      ) : null}

      {comparison ? <div style={{ marginTop: 8 }}>{comparison}</div> : null}
    </s-section>
  );
}

/**
 * The responsive row the cards sit in. A query container means the breakpoints
 * answer for the row's own width rather than the page's, so the same row works
 * full width on the dashboard and inside a narrower section elsewhere.
 *
 * `columns` is the grid-template string, left to the caller because card counts
 * differ per page.
 */
export function MetricCardGrid({ columns, children }) {
  return (
    <s-query-container>
      <s-grid gridTemplateColumns={columns} gap="base" alignitems="stretch">
        {children}
      </s-grid>
    </s-query-container>
  );
}
