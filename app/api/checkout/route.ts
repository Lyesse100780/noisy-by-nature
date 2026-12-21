import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getShopProduct, getShopProductStockQuantity, type ShopProduct } from "@/lib/shop-products";
import { getShippingCountry, getShippingOptions, IMPORT_CHARGES_NOTICE, type ShippingMethodId } from "@/lib/shipping";

type CheckoutItem = {
  slug: string;
  quantity?: number;
  variantId?: string;
  variantLabel?: string;
};

// Temporary, invitation-only live checkout. The raw invitation is never stored in Git.
const paymentCheckSlug = "payment-check";
const paymentCheckExpires = Date.parse("2026-12-22T21:23:49.930Z");
const paymentCheckDigest = Buffer.from("8a09f362f26a97b34c2d622fae9e7b8a57f68a0e66f99a220756fed8485fac91", "hex");

function validPaymentCheck(token: unknown) {
  return typeof token === "string" && /^[A-Za-z0-9_-]{32}$/.test(token) &&
    Date.now() < paymentCheckExpires &&
    timingSafeEqual(createHash("sha256").update(token).digest(), paymentCheckDigest);
}

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 500 });
  }

  const stripe = new Stripe(secretKey);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  try {
    const body = (await request.json()) as {
      items?: CheckoutItem[];
      paymentCheckToken?: unknown;
      shipping?: {
        countryCode?: string;
        methodId?: ShippingMethodId;
      };
    };
    const rawItems = Array.isArray(body.items) ? body.items : [];

    const isPaymentCheck = rawItems.some((item) => item?.slug === paymentCheckSlug);
    if (isPaymentCheck && (
      rawItems.length !== 1 || rawItems[0].quantity !== 1 ||
      body.shipping?.countryCode !== "FR" || body.shipping?.methodId !== "colissimo" ||
      !validPaymentCheck(body.paymentCheckToken)
    )) {
      return NextResponse.json({ error: "This checkout test link is invalid or has expired." }, { status: 400 });
    }

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    const shippingProducts: ShopProduct[] = [];

    if (isPaymentCheck) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: 50,
          product_data: { name: "Noisy payment test (no shipment)", metadata: { slug: paymentCheckSlug } },
        },
      });
    }

    for (const item of isPaymentCheck ? [] : rawItems) {
      const product = getShopProduct(item.slug);
      if (!product || !product.available || product.priceAmount <= 0) continue;

      const image = product.images[0] ? new URL(product.images[0], siteUrl).toString() : undefined;
      const quantity = Math.max(1, Math.min(9, Number(item.quantity) || 1));
      const variantLabel = typeof item.variantLabel === "string" ? item.variantLabel : undefined;
      const variantId = typeof item.variantId === "string" ? item.variantId : undefined;

      if (product.slug === "fad3rs" && !["usb-a", "usb-c"].includes(variantId ?? "")) {
        return NextResponse.json({ error: "Please choose USB-A or USB-C for FAD3RS." }, { status: 400 });
      }

      const availableStock = getShopProductStockQuantity(product, variantId);

      if (availableStock <= 0) {
        return NextResponse.json(
          { error: `${product.name}${variantLabel ? ` - ${variantLabel}` : ""} is currently unavailable.` },
          { status: 400 },
        );
      }

      if (quantity > availableStock) {
        return NextResponse.json(
          { error: `${product.name}${variantLabel ? ` - ${variantLabel}` : ""} is limited to ${availableStock} in stock.` },
          { status: 400 },
        );
      }

      lineItems.push({
        quantity,
        price_data: {
          currency: product.currency,
          unit_amount: product.priceAmount,
          product_data: {
            name: variantLabel ? `${product.name} - ${variantLabel}` : product.name,
            images: image ? [image] : undefined,
            metadata: {
              slug: product.slug,
              variantId: variantId ?? "",
              variantLabel: variantLabel ?? "",
            },
          },
        },
      });

      for (let index = 0; index < quantity; index += 1) {
        shippingProducts.push(product);
      }
    }

    if (lineItems.length === 0) {
      return NextResponse.json({ error: "No available products in cart." }, { status: 400 });
    }

    const countryCode = body.shipping?.countryCode ?? "FR";
    const methodId = body.shipping?.methodId;
    const country = getShippingCountry(countryCode);

    if (!country || !methodId) {
      return NextResponse.json({ error: "Shipping destination is required." }, { status: 400 });
    }

    const shippingOption = isPaymentCheck
      ? { id: "colissimo", label: "Free (no shipment)", amount: 0 }
      : getShippingOptions(country.code, shippingProducts).find((option) => option.id === methodId);

    if (!shippingOption) {
      return NextResponse.json({ error: "Selected shipping method is not available." }, { status: 400 });
    }

    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: shippingOption.amount,
        product_data: {
          name: `Shipping - ${shippingOption.label}`,
          metadata: {
            country: country.code,
            method: shippingOption.id,
          },
        },
      },
    });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      allow_promotion_codes: !isPaymentCheck,
      ...(country.zone === "north-america"
        ? { custom_text: { submit: { message: IMPORT_CHARGES_NOTICE } } }
        : {}),
      billing_address_collection: "auto",
      phone_number_collection: {
        enabled: true,
      },
      shipping_address_collection: {
        allowed_countries: [
          country.code as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry,
        ],
      },
      success_url: `${siteUrl}/succes?session_id={CHECKOUT_SESSION_ID}${isPaymentCheck ? "&payment_check=1" : ""}`,
      // Keep the secret out of Stripe and out of server URLs.
      cancel_url: `${siteUrl}${isPaymentCheck ? "/payment-check" : "/cart"}`,
      metadata: {
        source: "noisy-by-nature-shop",
        slugs: rawItems.map((item) => item.slug).join(","),
        shippingCountry: country.code,
        shippingMethod: isPaymentCheck ? "no-shipment" : shippingOption.id,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    if (error instanceof Stripe.errors.StripeError) {
      console.error("Stripe checkout error", {
        type: error.type,
        code: error.code,
        statusCode: error.statusCode,
        message: error.message,
      });
    } else {
      console.error("Stripe checkout error", error);
    }
    return NextResponse.json({ error: "Unable to create checkout session." }, { status: 500 });
  }
}
