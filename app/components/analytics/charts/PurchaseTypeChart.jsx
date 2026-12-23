import {
  PieChart,
  Pie,
  Sector,
  useActiveTooltipDataPoints,
  useIsTooltipActive,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { CHART_COLORS } from "../../../utils/chartTheme";
import { formatCount } from "../../../utils/analytics";
import ChartTooltip from "../../charts/ChartTooltip";

const SERIES = [
  { key: "oneTime", name: "One-time", color: CHART_COLORS.oneTime },
  {
    key: "subscriptions",
    name: "Subscription",
    color: CHART_COLORS.subscription,
  },
];

export default function PurchaseTypeChart({ totals = {} }) {
  const values = SERIES.map(({ key }) => Number(totals[key]) || 0);
  const total = values.reduce((sum, value) => sum + value, 0);

  const hasData = total > 0;
  const data = SERIES.map(({ name }, index) => ({
    name,
    value: values[index],
  }));
  const chartData = hasData ? data : [{ name: "No data", value: 1 }];

  const renderCustomizedLabel = ({ cx, cy }) => {
    if (cx == null || cy == null) return null;

    return (
      <>
        <text
          x="50%"
          y="46%"
          textAnchor="middle"
          fill={CHART_COLORS.label}
          fontSize={12}
        >
          Total Clicks
        </text>
        <text
          x="50%"
          y="54%"
          textAnchor="middle"
          fill={CHART_COLORS.text}
          fontSize={22}
          fontWeight="bold"
        >
          {total.toLocaleString()}
        </text>
      </>
    );
  };

  const MyCustomPie = (props) => {
    const p = useActiveTooltipDataPoints();
    const isAnyPieActive = useIsTooltipActive();
    const isThisPieActive = isAnyPieActive && props.payload === p?.[0];
    let fillOpacity;
    if (isAnyPieActive && !isThisPieActive) {
      fillOpacity = 0.5;
    } else {
      fillOpacity = 1;
    }
    return (
      <Sector
        {...props}
        fill={
          !hasData
            ? CHART_COLORS.track
            : SERIES[props.index % SERIES.length].color
        }
        stroke="none"
        fillOpacity={fillOpacity}
        style={{ transition: "fill-opacity 0.3s ease" }}
      />
    );
  };

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length || !hasData) return null;

    const { name, value } = payload[0].payload;
    const percentage = ((value / total) * 100).toFixed(1);
    const series = SERIES.find((entry) => entry.name === name);

    return (
      <ChartTooltip
        title={name}
        rows={[
          { label: "Clicks", value: formatCount(value), color: series?.color },
          {
            label: "Percentage",
            value: `${percentage}%`,
            color: CHART_COLORS.label,
          },
        ]}
      />
    );
  };

  return (
    <ResponsiveContainer width="100%" aspect={1} maxHeight={500}>
      <PieChart margin={{ top: 30 }}>
        <Pie
          data={chartData}
          labelLine={false}
          label={renderCustomizedLabel}
          dataKey="value"
          isAnimationActive={true}
          shape={MyCustomPie}
          innerRadius="90%"
          outerRadius="100%"
          paddingAngle={3}
        />

        <Tooltip content={CustomTooltip} />

        <Legend
          content={() => (
            <ul
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "10px 18px",
                listStyle: "none",
                padding: 0,
                margin: "20px 0 0",
              }}
            >
              {data.map(({ name, value }, index) => (
                <li
                  key={name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    color: CHART_COLORS.text,
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: SERIES[index].color,
                    }}
                  />
                  {name}:<strong>{value.toLocaleString()}</strong>
                </li>
              ))}
            </ul>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
