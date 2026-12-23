import { useRef } from "react";
import DailyClicksChart from "./charts/DailyClicksChart";
import PurchaseTypeChart from "./charts/PurchaseTypeChart";
import VariantClicksChart from "./charts/VariantClicksChart";
import FunnelCard from "./FunnelCard";
import { isNarrowWidth, useContainerWidth } from "../charts/useContainerWidth";

const SPLIT_COLUMNS = "@container (inline-size > 900px) 7fr 3fr, 1fr";

export default function Dashboard({ data = {} }) {
  const { totals, clicksByDay = [], topVariants = {}, range, funnel } = data;
  const gridRef = useRef(null);
  const isNarrow = isNarrowWidth(useContainerWidth(gridRef));

  return (
    <s-page heading="Analytics" inlineSize="large">
      <s-stack gap="base">
        <s-heading fontSize="large-100">Dashboard</s-heading>

        <s-section>
          <FunnelCard funnel={funnel} range={range} totals={totals} />
        </s-section>

        <s-query-container ref={gridRef}>
          <s-stack gap="base">
            <s-section>
              <s-stack
                direction="@container (inline-size > 480px) inline, block"
                gap="small-200"
                alignitems="baseline"
              >
                <s-heading>Buy Now Performance</s-heading>
                <s-text color="subdued" fontSize="small">
                  ({range?.label ?? "Last 30 Days"})
                </s-text>
              </s-stack>
              <DailyClicksChart data={clicksByDay} isNarrow={isNarrow} />
            </s-section>

            <s-grid
              gridTemplateColumns={SPLIT_COLUMNS}
              gap="base"
              alignitems="stretch"
            >
              <s-section>
                <s-stack
                  direction="@container (inline-size > 480px) inline, block"
                  gap="small-200"
                  alignitems="baseline"
                >
                  <s-heading>Clicks by Product &amp; Variant</s-heading>
                  <s-text color="subdued" fontSize="small">
                    All time
                  </s-text>
                </s-stack>
                {topVariants.all?.length > 0 ? (
                  <VariantClicksChart data={topVariants} isNarrow={isNarrow} />
                ) : (
                  <s-stack
                    direction="block"
                    alignitems="center"
                    justifycontent="center"
                    blockSize="100%"
                  >
                    <s-empty-state heading="No data yet"></s-empty-state>
                  </s-stack>
                )}
              </s-section>

              <s-section>
                <s-stack
                  direction="@container (inline-size > 480px) inline, block"
                  gap="small-200"
                  alignitems="baseline"
                >
                  <s-heading>Purchase Type Breakdown</s-heading>
                  <s-text color="subdued" fontSize="small">
                    All time
                  </s-text>
                </s-stack>
                <PurchaseTypeChart totals={totals} />
              </s-section>
            </s-grid>
          </s-stack>
        </s-query-container>
      </s-stack>
    </s-page>
  );
}
