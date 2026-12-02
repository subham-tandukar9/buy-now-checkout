import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function DailyClicksChart({ data }) {
  const margin = { top: 30, right: 20, left: 0, bottom: 0 };

  console.log("data", data)
  return (
    <ResponsiveContainer width="100%" height={400}>
      <AreaChart data={data} margin={margin}>
        <defs>
          <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#FF961B" stopOpacity={0.8} />
            <stop offset="95%" stopColor="#FF961B" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="colorPv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#198754" stopOpacity={0.8} />
            <stop offset="95%" stopColor="#198754" stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid
          strokeDasharray="3 3"
          stroke="#e2e8f0"
          vertical={false}
        />
        <XAxis
          dataKey="date"
          stroke="#62748e"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="#62748e"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={36}
          allowDecimals={false}
        />

        <Tooltip
          contentStyle={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: "10px 14px",
            fontSize: 12,
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            fontWeight: "bold",
          }}
        />

        <Area
          type="monotone"
          dataKey="clicks"
          stroke="#FF961B"
          activeDot={{ stroke: "#FF961B" }}
          fillOpacity={1}
          fill="url(#colorUv)"
          isAnimationActive={true}
          animationBegin={200}
          animationDuration={1300}
          name="Total Clicks"
        />

        <Area
          type="monotone"
          dataKey="checkout"
          stroke="#198754"
          activeDot={{ stroke: "#198754" }}
          fillOpacity={1}
          fill="url(#colorPv)"
          isAnimationActive={true}
          name="Successful Checkouts"
        />
        <Legend />
      </AreaChart>
    </ResponsiveContainer>
  );
}
