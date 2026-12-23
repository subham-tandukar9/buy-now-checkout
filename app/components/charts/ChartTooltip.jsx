import { CHART_COLORS, CHART_TOOLTIP_STYLE } from "../../utils/chartTheme";

const TITLE = {
  fontSize: 13,
  fontWeight: 600,
  color: CHART_COLORS.text,
  marginBottom: 6,
  overflowWrap: "anywhere",
};

/**
 * The one tooltip card every chart uses.
 *
 * `title` is what the merchant hovered — a day on the daily charts, a product
 * variant on the bar chart, a purchase type on the donut. `rows` are the figures
 * under it, in reading order, each already formatted: `{label, value, color?,
 * note?}`. The dot carries the series colour, the label stays dark for contrast,
 * and the value is bold so a column of figures scans down.
 *
 * A row may also carry a `note`, a muted second line under its label. The report
 * uses it for the day a comparison value came from; charts without a comparison
 * simply leave it off. Keeping the card here means every chart on both analytics
 * screens reads the same, including the dot, spacing and number alignment.
 */
export default function ChartTooltip({ title, rows = [] }) {
  if (rows.length === 0) return null;

  return (
    <div style={{ ...CHART_TOOLTIP_STYLE, maxWidth: 320 }}>
      <div style={TITLE}>{title}</div>

      <div style={{ display: "grid", rowGap: 6 }}>
        {rows.map(({ label, value, color, note }) => (
          <div key={label}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "8px 1fr auto",
                columnGap: 8,
                alignItems: "center",
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: color ?? CHART_COLORS.clicks,
                }}
              />
              <span style={{ color: CHART_COLORS.text }}>{label}</span>
              <span
                style={{
                  color: CHART_COLORS.text,
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {value}
              </span>
            </div>

            {note ? (
              <div
                style={{
                  marginLeft: 16,
                  marginTop: 2,
                  fontSize: 11,
                  color: CHART_COLORS.label,
                }}
              >
                {note}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
