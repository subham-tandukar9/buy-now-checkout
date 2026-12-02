import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export default function VariantClicksChart({ data }) {
  const chartData = data
    .map((item) => ({
      variantId: item.variantId,
      name:
        item.variantName === "Default Title"
          ? item.productName
          : `${item.productName}: ${item.variantName}`,
      clicks: item._count.id,
    }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 10);

  const margin = { top: 20, right: 40, left: 0, bottom: 0 };

  return (
    <ResponsiveContainer
      width="100%"
      height={Math.max(150, chartData.length * 60)}
    >
      <BarChart data={chartData} layout="vertical" margin={margin}>
        <CartesianGrid horizontal={false} vertical={false} />

        <XAxis type="number" hide />

        <YAxis
          type="category"
          dataKey="name"
          axisLine={false}
          tickLine={false}
          hide
        />

        <Bar
          dataKey="clicks"
          fill="#FF961B"
          radius={[5, 5, 5, 5]}
          barSize={10}
          background={{
            fill: "#E5E7EB",
            radius: 5,
          }}
          label={(props) => {
            const { x, y, height, value, parentViewBox, index } = props;
            const name = chartData[index]?.name;

            return (
              <g>
                <text x={x} y={y - 8} fill="#64748b" fontSize={12}>
                  {name}
                </text>

                <text
                  x={x + parentViewBox.width + 8 - 40}
                  y={y + height / 2}
                  fill="#212121"
                  fontSize={12}
                  fontWeight={600}
                  dominantBaseline="middle"
                >
                  {value}
                </text>
              </g>
            );
          }}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
