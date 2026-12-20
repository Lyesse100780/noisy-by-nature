import { NextResponse } from "next/server";
import { busboardAvailable } from "@/lib/bespoke-busboards";

type BespokeRequestPayload = {
  email?: string;
  notes?: string;
  estimatedPrice?: number;
  configuration?: {
    format?: string;
    hp?: number;
    rows3U?: number;
    has1U?: boolean;
    tolex?: string;
    finishCategory?: string;
    rails?: string;
    caseHeight?: string;
    lid?: boolean;
    vesa?: boolean;
    feet?: boolean;
    powerSupply?: boolean;
    busboards?: number;
    busboards14?: number;
    busboards20?: number;
  };
};

const booleanLabel = (value?: boolean) => (value ? "yes" : "no");
const formspreeEndpoint =
  process.env.FORMSPREE_CONTACT_ENDPOINT?.trim() || "https://formspree.io/f/mnjyjjkw";

const formatEmailText = (payload: BespokeRequestPayload) => {
  const configuration = payload.configuration || {};

  return [
    "Bespoke Eurorack case request",
    "",
    `Email: ${payload.email}`,
    `Estimated price: EUR ${payload.estimatedPrice}`,
    "",
    "Configuration",
    `Format: ${configuration.format || "-"}`,
    `HP: ${configuration.hp || "-"}`,
    `3U rows: ${configuration.rows3U || "-"}`,
    `1U row: ${booleanLabel(configuration.has1U)}`,
    `Covering category: ${configuration.finishCategory || "Tolex"}`,
    `Covering finish: ${configuration.tolex || "-"}`,
    `Rails: ${configuration.rails || "-"}`,
    `Case height: ${configuration.caseHeight || "-"}`,
    `Lid: ${booleanLabel(configuration.lid)}`,
    `VESA mount: ${booleanLabel(configuration.vesa)}`,
    `Retractable feet: ${booleanLabel(configuration.feet)}`,
    `Meanwell RT-65B power supply: ${booleanLabel(configuration.powerSupply)}`,
    `Bus boards (14 slots): ${configuration.busboards14 ?? 0}`,
    `Bus boards (20 slots): ${configuration.busboards20 ?? configuration.busboards ?? 0}`,
    "",
    "Notes",
    payload.notes?.trim() || "-",
    "",
    "Final quote to be confirmed manually after workshop review.",
  ].join("\n");
};

export async function POST(request: Request) {
  let payload: BespokeRequestPayload;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!payload.email || !payload.email.includes("@") || !payload.estimatedPrice || !payload.configuration) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const config = payload.configuration;
  const small = config.busboards14 ?? 0;
  const large = config.busboards20 ?? config.busboards ?? 0;
  if (![small, large].every((n) => Number.isInteger(n) && n >= 0 && n <= 4) || small + large > 4 ||
      ((small > 0 || large > 0) && !config.powerSupply) ||
      (small > 0 && !busboardAvailable(config.format ?? "", config.hp ?? 0, 14)) ||
      (large > 0 && !busboardAvailable(config.format ?? "", config.hp ?? 0, 20))) {
    return NextResponse.json({ error: "Bus boards are not compatible with this configuration." }, { status: 400 });
  }

  const subject = `Bespoke case request - ${payload.configuration.hp}hp ${payload.configuration.format}`;
  const body = formatEmailText(payload);

  try {
    const response = await fetch(formspreeEndpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: payload.email,
        message: body,
        _subject: subject,
        _replyto: payload.email,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(detail || "Formspree rejected the request.");
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to send the request right now." }, { status: 500 });
  }
}
