import DailyClicksChart from "./DailyClicksChart";
import PurchaseTypeChart from "./PurchaseTypeChart";
import VariantClicksChart from "./VariantClicksChart";

export default function Dashboard({ data = {} }) {
  const {
    totalClicks = 0,
    checkoutClicks = 0,
    variantClicks = [],
    oneTimeClicks = 0,
    subscriptionClicks = 0,
    clicksByDay = [],
  } = data;

  const successRate =
    totalClicks > 0 ? ((checkoutClicks / totalClicks) * 100).toFixed(1) : "0.0";

  return (
    <s-page heading="Accelerated Checkout Dashboard">
      <s-stack gap="base">
        <s-heading fontSize="large">Overview</s-heading>
        <s-grid gridTemplateColumns="repeat(12, 1fr)" gap="base" paddingBlockEnd="large-500">
          <s-grid-item gridColumn="span 6">
            <s-box
              padding="base"
              borderRadius="base"
              borderWidth="base"
              blockSize="100%"
            >
              <s-heading>Total Buy Now Clicks</s-heading>
              <s-heading fontSize="large-400">{totalClicks}</s-heading>
              <s-paragraph
                fontSize="small"
                fontWeight="medium"
                color="subdued"
                type="offset"
              >
                All time
              </s-paragraph>
            </s-box>
          </s-grid-item>

          <s-grid-item gridColumn="span 6">
            <s-box
              padding="base"
              borderRadius="base"
              borderWidth="base"
              blockSize="100%"
            >
              <s-heading>Successful Checkouts</s-heading>
              <s-heading fontSize="large-400">{checkoutClicks}</s-heading>
              <s-paragraph
                fontSize="small"
                fontWeight="medium"
                color="subdued"
                type="offset"
              >
                {`${successRate}% success rate`}
              </s-paragraph>
            </s-box>
          </s-grid-item>

          <s-grid-item gridColumn="span 6">
            <s-box
              padding="base"
              borderRadius="base"
              borderWidth="base"
              blockSize="100%"
            >
              <s-heading>One-time Purchases</s-heading>
              <s-heading fontSize="large-400">{oneTimeClicks}</s-heading>
            </s-box>
          </s-grid-item>

          <s-grid-item gridColumn="span 6">
            <s-box
              padding="base"
              borderRadius="base"
              borderWidth="base"
              blockSize="100%"
            >
              <s-heading>Subscription Purchases</s-heading>
              <s-heading fontSize="large-400">{subscriptionClicks}</s-heading>
            </s-box>
          </s-grid-item>

          <s-grid-item gridColumn="span 12">
            <s-box
              padding="base"
              borderRadius="base"
              borderWidth="base"
              blockSize="100%"
            >
              <s-heading>Buy Now Performance - Last 30 Days</s-heading>
              <DailyClicksChart data={clicksByDay} />
            </s-box>
          </s-grid-item>

          <s-grid-item gridColumn="span 7">
            <s-box
              padding="base"
              borderRadius="base"
              borderWidth="base"
              blockSize="100%"
            >
              <s-heading>Clicks by Product & Variant</s-heading>
              {variantClicks.length > 0 ? (
                <VariantClicksChart data={variantClicks} />
              ) : (
                <s-box blockSize="100%">
                  <s-empty-state heading="No data yet"></s-empty-state>
                </s-box>
              )}
            </s-box>
          </s-grid-item>

          <s-grid-item gridColumn="span 5">
            <s-box
              padding="base"
              borderRadius="base"
              borderWidth="base"
              blockSize="100%"
            >
              <s-heading>Purchase Type Breakdown</s-heading>
              <PurchaseTypeChart
                oneTimeClicks={oneTimeClicks}
                subscriptionClicks={subscriptionClicks}
              />
            </s-box>
          </s-grid-item>
        </s-grid>
      </s-stack>
    </s-page>
  );
}
