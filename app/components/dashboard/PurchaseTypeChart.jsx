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

export default function PurchaseTypeChart({
  oneTimeClicks = 0,
  subscriptionClicks = 0,
}) {
  const data = [
    { name: "One-time", value: oneTimeClicks },
    { name: "Subscription", value: subscriptionClicks },
  ];

  const hasData = oneTimeClicks > 0 || subscriptionClicks > 0;
  const chartData = hasData ? data : [{ name: "No data", value: 1 }];

  const COLORS = ["#FF961B", "#6BC6EC"];

  const renderCustomizedLabel = ({ cx, cy }) => {
    if (cx == null || cy == null) return null;

    return (
      <>
        <text x="50%" y="46%" textAnchor="middle" fill="#64748b" fontSize={12}>
          Total Clicks
        </text>
        <text
          x="50%"
          y="56%"
          textAnchor="middle"
          fill="#212121"
          fontSize={22}
          fontWeight="bold"
        >
          {(oneTimeClicks + subscriptionClicks).toLocaleString()}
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
        fill={!hasData ? "#E5E7EB" : COLORS[props.index % COLORS.length]}
        stroke="none"
        fillOpacity={fillOpacity}
        style={{ transition: "fill-opacity 0.3s ease" }}
      />
    );
  };

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length || !hasData) return null;

    const { name, value } = payload[0].payload;
    const total = oneTimeClicks + subscriptionClicks;
    const percentage = ((value / total) * 100).toFixed(1);

    return (
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: "10px 14px",
          fontSize: 12,
          boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
        }}
      >
        <p style={{ margin: "0 0 6px", fontWeight: 600 }}>{name}</p>

        <p style={{ margin: 0 }}>
          Clicks: <strong>{value.toLocaleString()}</strong>
        </p>

        <p style={{ margin: "4px 0 0" }}>
          Percentage: <strong>{percentage}%</strong>
        </p>
      </div>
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
          innerRadius="80%"
          outerRadius="100%"
          paddingAngle={3}
        />

        <Tooltip content={CustomTooltip} />

        <Legend
          content={() => (
            <ul
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "24px",
                listStyle: "none",
                padding: 0,
                margin: "20px 0 0",
              }}
            >
              {data.map((entry, index) => (
                <li
                  key={entry.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    color: "#212121",
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: COLORS[index],
                    }}
                  />
                  {entry.name}:<strong>{entry.value.toLocaleString()}</strong>
                </li>
              ))}
            </ul>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
