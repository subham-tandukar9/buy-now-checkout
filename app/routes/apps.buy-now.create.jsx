import { redirect } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const action = async ({ request }) => {
  const referer = request.headers.get("referer") || "/";
  const redirectBack = (message) => {
    const url = new URL(referer);
    url.searchParams.set("buy_now_error", message);
    return redirect(url.toString());
  };

  const { storefront, session, admin } = await authenticate.public.appProxy(request);

  if (!storefront) {
    return redirectBack("App is not installed on this store");
  }

  const formData = await request.formData();

  const variantId = parseInt(formData.get("id"));
  const quantity = parseInt(formData.get("quantity")) || 1;
  const sellingPlanRaw = formData.get("selling_plan");
  const sellingPlanId = sellingPlanRaw ? parseInt(sellingPlanRaw) : null;

  if (!variantId || !Number.isInteger(variantId)) {
    return redirectBack("Invalid variant");
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    return redirectBack("Invalid quantity");
  }

  let click = null;
  try {
    const productResponse = await admin.graphql(
      `#graphql
        query getProductFromVariant($id: ID!) {
          productVariant(id: $id) {
            title
            product {
              id
              title
            }
          }
        }
      `,
      {
        variables: {
          id: `gid://shopify/ProductVariant/${variantId}`,
        },
      },
    );

    const productData = await productResponse.json();

    const product = productData?.data?.productVariant?.product;
    const variant = productData?.data?.productVariant;

    click = await prisma.buyNowClick.create({
      data: {
        shop: session.shop,
        productId: product?.id || null,
        productName: product?.title || null,
        variantId: String(variantId),
        variantName: variant?.title || null,
        quantity,
        sellingPlanId:
          sellingPlanId && !isNaN(sellingPlanId) ? String(sellingPlanId) : null,
        status: "submitted",
      },
    });
  } catch (trackingError) {
    console.error("Buy Now click create error:", trackingError);
  }

  const updateClickStatus = async (status, error = null) => {
    if (!click) return;
    try {
      await prisma.buyNowClick.update({
        where: { id: click.id },
        data: { status, error },
      });
    } catch (trackingError) {
      console.error("Buy Now click status update error:", trackingError);
    }
  };

  const merchandiseId = `gid://shopify/ProductVariant/${variantId}`;

  const lineInput = {
    merchandiseId,
    quantity,
    ...(sellingPlanId && !isNaN(sellingPlanId)
      ? { sellingPlanId: `gid://shopify/SellingPlan/${sellingPlanId}` }
      : {}),
  };

  const query = `
    mutation CartCreate(
      $lines: [CartLineInput!]!
      $attributes: [AttributeInput!]!
    ) {
      cartCreate(input: { lines: $lines, attributes: $attributes }) {
        cart {
          id
          checkoutUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  try {
    const response = await storefront.graphql(query, {
      variables: {
        lines: [lineInput],
        attributes: click
          ? [{ key: "__buy_now_click_id", value: String(click.id) }]
          : [],
      },
    });
    const data = await response.json();

    const userErrors = data?.data?.cartCreate?.userErrors;
    if (userErrors?.length) {
      const error = userErrors[0]?.message || "Unable to create checkout.";
      await updateClickStatus("failed", error);
      return redirectBack(error);
    }

    const checkoutUrl = data?.data?.cartCreate?.cart?.checkoutUrl;
    if (checkoutUrl) {
      await updateClickStatus("success");
      return redirect(checkoutUrl);
    }

    const error = "Unable to create checkout.";
    await updateClickStatus("failed", error);
    return redirectBack(error);
  } catch (err) {
    console.error("Buy Now cartCreate error:", err);
    await updateClickStatus(
      "failed",
      err instanceof Error ? err.message : "Something went wrong.",
    );
    return redirectBack("Something went wrong. Please try again.");
  }
};
