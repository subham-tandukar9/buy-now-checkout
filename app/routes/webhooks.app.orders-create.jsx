import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const action = async ({ request }) => {
  const { shop, payload } = await authenticate.webhook(request);

  const order = payload;

  const attributes = order.note_attributes || order.customAttributes || [];

  const clickAttribute = attributes.find(
    (attribute) => (attribute.name || attribute.key) === "__buy_now_click_id",
  );

  const clickId = Number(clickAttribute?.value);

  if (!Number.isInteger(clickId) || clickId <= 0) {
    return new Response("No valid Buy Now click ID", {
      status: 200,
    });
  }

  await prisma.buyNowClick.updateMany({
    where: {
      id: clickId,
      shop,
    },
    data: {
      orderId: String(order.id),
      convertedAt: order.created_at ? new Date(order.created_at) : new Date(),
    },
  });

  return new Response("Success", {
    status: 200,
  });
};
