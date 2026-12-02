import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import Dashboard from "../components/dashboard/Dashboard";
import { getLastDays } from "../utils/hooks";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);

  const lastDays = 30;
  const days = getLastDays(lastDays);

  const [
    totalClicks,
    checkoutClicks,
    variantClicks,
    oneTimeClicks,
    subscriptionClicks,
  ] = await Promise.all([
    // Total Clicks
    prisma.buyNowClick.count({
      where: {
        shop: session.shop,
        status: "success",
      },
    }),

    // Successful Checkout Clicks
    prisma.buyNowClick.count({
      where: {
        shop: session.shop,
        status: "success",
        orderId: { not: null },
      },
    }),

    // Variant Clicks
    prisma.buyNowClick.groupBy({
      by: ["variantId", "variantName", "productName"],
      where: {
        shop: session.shop,
        status: "success",
      },
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: "desc",
        },
      },
    }),

    // One-time Clicks
    prisma.buyNowClick.count({
      where: {
        shop: session.shop,
        status: "success",
        sellingPlanId: null,
      },
    }),

    // Subscription Clicks
    prisma.buyNowClick.count({
      where: {
        shop: session.shop,
        status: "success",
        sellingPlanId: {
          not: null,
        },
      },
    }),
  ]);

  // Clicks By Days
  const clicksByDay = await Promise.all(
    days.map(async ({ date, start, end }) => {
      const [clicks, checkout] = await Promise.all([
        prisma.buyNowClick.count({
          where: {
            shop: session.shop,
            status: "success",
            createdAt: {
              gte: start,
              lt: end,
            },
          },
        }),

        prisma.buyNowClick.count({
          where: {
            shop: session.shop,
            status: "success",
            orderId: {
              not: null,
            },
            createdAt: {
              gte: start,
              lt: end,
            },
          },
        }),
      ]);

      return { date, clicks, checkout };
    }),
  );

  return {
    totalClicks,
    checkoutClicks,
    variantClicks,
    oneTimeClicks,
    subscriptionClicks,
    clicksByDay,
  };
};

export default function Index() {
  const data = useLoaderData();

  return <Dashboard data={data} />;
}
