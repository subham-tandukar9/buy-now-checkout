import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import Dashboard from "../components/analytics/Dashboard";
import { getDashboardOverview } from "../models/buy-now-analytics.server";
import { DEFAULT_RANGE_DAYS, getRecentRange } from "../utils/analytics";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);

  return getDashboardOverview({
    shop: session.shop,
    range: getRecentRange(DEFAULT_RANGE_DAYS),
  });
};

export default function AnalyticsPage() {
  const data = useLoaderData();

  return <Dashboard data={data} />;
}
