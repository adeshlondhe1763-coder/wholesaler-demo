import type { CartItem } from "../components/CartProvider";
import { rupees } from "./pricing";

export type DeliveryMethod = "" | "pickup" | "delivery";
export type PaymentMethod =
  | ""
  | "cod"
  | "upi_delivery"
  | "upi_advance"
  | "pay_at_shop";
export type CustomerType = "" | "customer" | "doctor" | "retailer";
export type OutOfStockPref = "" | "call_me" | "send_similar";

export type OrderCustomerForm = {
  name: string;
  phone: string;
  altPhone: string;
  deliveryMethod: DeliveryMethod;
  addressLine: string;
  villageArea: string;
  city: string;
  pinCode: string;
  landmark: string;
  paymentMethod: PaymentMethod;
  customerType: CustomerType;
  gstNumber: string;
  outOfStockPref: OutOfStockPref;
  orderNote: string;
};

export const emptyOrderForm: OrderCustomerForm = {
  name: "",
  phone: "",
  altPhone: "",
  deliveryMethod: "",
  addressLine: "",
  villageArea: "",
  city: "",
  pinCode: "",
  landmark: "",
  paymentMethod: "",
  customerType: "",
  gstNumber: "",
  outOfStockPref: "",
  orderNote: "",
};

export type BilingualMsg = { en: string; mr: string };

export type OrderValidationErrors = Partial<
  Record<keyof OrderCustomerForm, BilingualMsg>
>;

export const CUSTOMER_STORAGE_KEY = "suman-order-customer";

const validDelivery = new Set<string>(["", "pickup", "delivery"]);
const validPayment = new Set<string>([
  "",
  "cod",
  "upi_delivery",
  "upi_advance",
  "pay_at_shop",
]);
const validCustomerType = new Set<string>(["", "customer", "doctor", "retailer"]);
const validOutPref = new Set<string>(["", "call_me", "send_similar"]);

export function digitsOnly(value: string, maxLen: number): string {
  return value.replace(/\D/g, "").slice(0, maxLen);
}

export function loadSavedCustomerForm(): Partial<OrderCustomerForm> {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};

    const str = (k: keyof OrderCustomerForm) =>
      typeof parsed[k] === "string" ? parsed[k] : undefined;

    const delivery = str("deliveryMethod");
    const payment = str("paymentMethod");
    const cType = str("customerType");
    const oos = str("outOfStockPref");

    const normalizedDelivery: DeliveryMethod =
      delivery && validDelivery.has(delivery) ? (delivery as DeliveryMethod) : "";
    let normalizedPayment: PaymentMethod =
      payment && validPayment.has(payment) ? (payment as PaymentMethod) : "";
    if (normalizedPayment === "pay_at_shop" && normalizedDelivery !== "pickup") {
      normalizedPayment = "";
    }

    return {
      ...(str("name") !== undefined ? { name: str("name") } : {}),
      ...(str("phone") !== undefined ? { phone: digitsOnly(str("phone")!, 10) } : {}),
      ...(str("altPhone") !== undefined
        ? { altPhone: digitsOnly(str("altPhone")!, 10) }
        : {}),
      deliveryMethod: normalizedDelivery,
      ...(str("addressLine") !== undefined
        ? { addressLine: str("addressLine") }
        : {}),
      ...(str("villageArea") !== undefined
        ? { villageArea: str("villageArea") }
        : {}),
      ...(str("city") !== undefined ? { city: str("city") } : {}),
      ...(str("pinCode") !== undefined
        ? { pinCode: digitsOnly(str("pinCode")!, 6) }
        : {}),
      ...(str("landmark") !== undefined ? { landmark: str("landmark") } : {}),
      paymentMethod: normalizedPayment,
      customerType:
        cType && validCustomerType.has(cType) ? (cType as CustomerType) : "",
      ...(str("gstNumber") !== undefined ? { gstNumber: str("gstNumber") } : {}),
      outOfStockPref:
        oos && validOutPref.has(oos) ? (oos as OutOfStockPref) : "",
    };
  } catch {
    return {};
  }
}

export function saveCustomerForm(form: OrderCustomerForm): void {
  try {
    // Persist reusable customer details (orderNote stays per-order)
    const { orderNote: _omit, ...profile } = form;
    void _omit;
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function validateOrderForm(
  form: OrderCustomerForm,
): OrderValidationErrors {
  const errors: OrderValidationErrors = {};

  if (!form.name.trim()) {
    errors.name = {
      en: "Enter your name.",
      mr: "कृपया तुमचे नाव लिहा.",
    };
  }

  const phone = digitsOnly(form.phone, 20);
  if (!/^\d{10}$/.test(phone)) {
    errors.phone = {
      en: "Enter a 10-digit phone number.",
      mr: "10 अंकी फोन नंबर लिहा.",
    };
  }

  const alt = digitsOnly(form.altPhone, 20);
  if (alt.length > 0 && !/^\d{10}$/.test(alt)) {
    errors.altPhone = {
      en: "Alternate phone must be 10 digits or left blank.",
      mr: "पर्यायी फोन नंबर 10 अंकी असावा किंवा रिकामा ठेवा.",
    };
  }

  if (!form.deliveryMethod) {
    errors.deliveryMethod = {
      en: "Select Pickup from shop or Home delivery.",
      mr: "दुकानातून घेणार की घरपोच डिलिव्हरी ते निवडा.",
    };
  }

  if (form.deliveryMethod === "delivery") {
    if (!form.addressLine.trim()) {
      errors.addressLine = {
        en: "Enter your house, shop or street address.",
        mr: "घर, दुकान किंवा रस्त्याचा पत्ता लिहा.",
      };
    }
    if (!form.villageArea.trim()) {
      errors.villageArea = {
        en: "Enter your village or area.",
        mr: "गाव किंवा परिसर लिहा.",
      };
    }
    if (!form.city.trim()) {
      errors.city = {
        en: "Enter your city or town.",
        mr: "शहर किंवा तालुका लिहा.",
      };
    }
    const pin = digitsOnly(form.pinCode, 10);
    if (!/^\d{6}$/.test(pin)) {
      errors.pinCode = {
        en: "Enter a valid 6-digit PIN code.",
        mr: "6 अंकी पिन कोड लिहा.",
      };
    }
  }

  if (
    !form.paymentMethod ||
    (form.paymentMethod === "pay_at_shop" && form.deliveryMethod !== "pickup") ||
    ((form.paymentMethod === "cod" || form.paymentMethod === "upi_delivery") &&
      form.deliveryMethod === "pickup")
  ) {
    errors.paymentMethod = {
      en: "Select your preferred payment method.",
      mr: "पसंतीची पेमेंट पद्धत निवडा.",
    };
  }

  if (
    (form.customerType === "doctor" || form.customerType === "retailer") &&
    form.gstNumber.trim().length > 0 &&
    !/^[0-9A-Za-z]{15}$/.test(form.gstNumber.trim())
  ) {
    errors.gstNumber = {
      en: "GST number should be 15 letters/digits (or leave blank).",
      mr: "GST नंबर 15 अक्षरे/अंकांचा असावा (किंवा रिकामा ठेवा).",
    };
  }

  return errors;
}

const DELIVERY_LABELS: Record<Exclude<DeliveryMethod, "">, string> = {
  pickup: "Pickup from shop",
  delivery: "Home delivery",
};

const PAYMENT_LABELS: Record<Exclude<PaymentMethod, "">, string> = {
  cod: "Cash on delivery (COD)",
  upi_delivery: "UPI on delivery",
  upi_advance: "UPI / bank transfer in advance",
  pay_at_shop: "Pay at shop",
};

const CUSTOMER_TYPE_LABELS: Record<Exclude<CustomerType, "">, string> = {
  customer: "Customer",
  doctor: "Doctor",
  retailer: "Medical retailer",
};

const OUT_OF_STOCK_LABELS: Record<Exclude<OutOfStockPref, "">, string> = {
  call_me: "Call me",
  send_similar: "Send similar",
};

export function buildOrderInsertPayload(params: {
  items: CartItem[];
  regularTotal: number;
  estimatedTotal: number;
  saved: number;
  units: number;
  showPrices: boolean;
  hasStockIssue: boolean;
  lang: "en" | "mr";
  form: OrderCustomerForm;
}) {
  const {
    items,
    regularTotal,
    estimatedTotal,
    saved,
    units,
    showPrices,
    hasStockIssue,
    lang,
    form,
  } = params;
  const isDelivery = form.deliveryMethod === "delivery";
  const showGst =
    form.customerType === "doctor" || form.customerType === "retailer";

  return {
    items: items.map((it) => ({
      id: it.id,
      name: it.name,
      brand: it.brand,
      potency: it.potency,
      pack_size: it.packSize,
      qty: it.qty,
      unit_price: it.unitPrice,
      regular_price: it.regularPrice,
      line_total: Math.round(it.unitPrice * it.qty * 100) / 100,
    })),
    item_count: items.length,
    unit_count: units,
    regular_total: regularTotal,
    estimated_total: estimatedTotal,
    discount_total: saved,
    prices_shown: showPrices,
    customer_name: form.name.trim(),
    customer_phone: digitsOnly(form.phone, 10),
    alternate_phone: digitsOnly(form.altPhone, 10) || null,
    delivery_method: form.deliveryMethod,
    address_line: isDelivery ? form.addressLine.trim() : null,
    village_area: isDelivery ? form.villageArea.trim() : null,
    city: isDelivery ? form.city.trim() : null,
    pin_code: isDelivery ? digitsOnly(form.pinCode, 6) : null,
    landmark: isDelivery ? form.landmark.trim() || null : null,
    payment_method: form.paymentMethod,
    customer_type: form.customerType || null,
    gst_number: showGst ? form.gstNumber.trim().toUpperCase() || null : null,
    out_of_stock_preference:
      hasStockIssue && form.outOfStockPref ? form.outOfStockPref : null,
    order_note: form.orderNote.trim() || null,
    language: lang,
    status: "new",
  };
}

export function buildOrderWhatsAppMessage(params: {
  items: CartItem[];
  form: OrderCustomerForm;
  showPrices: boolean;
  total: number;
  hasStockIssue: boolean;
}): string {
  const { items, form, showPrices, total, hasStockIssue } = params;
  const isDelivery = form.deliveryMethod === "delivery";
  const showGst =
    form.customerType === "doctor" || form.customerType === "retailer";
  const units = items.reduce((s, i) => s + i.qty, 0);
  const regularTotal =
    Math.round(
      items.reduce(
        (s, i) => s + Math.max(i.regularPrice, i.unitPrice) * i.qty,
        0,
      ) * 100,
    ) / 100;
  const discount = Math.round(Math.max(0, regularTotal - total) * 100) / 100;

  const customerLines = [
    "👤 *CUSTOMER DETAILS*",
    `• *Name:* ${form.name.trim()}`,
    `• *Phone:* ${digitsOnly(form.phone, 10)}`,
    ...(digitsOnly(form.altPhone, 10)
      ? [`• *Alt Phone:* ${digitsOnly(form.altPhone, 10)}`]
      : []),
    ...(form.customerType
      ? [`• *Type:* ${CUSTOMER_TYPE_LABELS[form.customerType]}`]
      : []),
    ...(showGst && form.gstNumber.trim()
      ? [`• *GSTIN:* ${form.gstNumber.trim().toUpperCase()}`]
      : []),
  ];

  const addressParts = isDelivery
    ? [
        form.addressLine.trim(),
        form.villageArea.trim(),
        `${form.city.trim()} - ${digitsOnly(form.pinCode, 6)}`,
      ].filter(Boolean)
    : [];

  const deliveryLines = [
    "",
    "🚚 *DELIVERY & PAYMENT*",
    ...(form.deliveryMethod
      ? [`• *Delivery:* ${DELIVERY_LABELS[form.deliveryMethod]}`]
      : []),
    ...(isDelivery && addressParts.length > 0
      ? [`• *Address:* ${addressParts.join(", ")}`]
      : []),
    ...(isDelivery && form.landmark.trim()
      ? [`• *Landmark:* ${form.landmark.trim()}`]
      : []),
    ...(form.paymentMethod
      ? [`• *Payment:* ${PAYMENT_LABELS[form.paymentMethod]}`]
      : []),
    ...(hasStockIssue && form.outOfStockPref
      ? [`• *Out of Stock:* ${OUT_OF_STOCK_LABELS[form.outOfStockPref]}`]
      : []),
    ...(form.orderNote.trim() ? [`• *Note:* ${form.orderNote.trim()}`] : []),
  ];

  const itemBlocks = items.flatMap((it, i) => {
    const title = [it.name, it.potency].filter(Boolean).join(" ");
    const meta = [it.brand, it.packSize].filter(Boolean).join(" · ");
    const lineTotal = Math.round(it.unitPrice * it.qty * 100) / 100;
    const qtyLine =
      showPrices && it.unitPrice > 0
        ? `   Qty: *${it.qty}* × ${rupees(it.unitPrice)}  =  *${rupees(lineTotal)}*`
        : showPrices
          ? `   Qty: *${it.qty}* (Price on request)`
          : `   Qty: *${it.qty}*`;
    return [
      `*${i + 1}. ${title}*`,
      ...(meta ? [`   ${meta}`] : []),
      qtyLine,
      ...(i < items.length - 1 ? [""] : []),
    ];
  });

  const summaryRows = [
    `Items      : ${items.length} (${units} ${units === 1 ? "unit" : "units"})`,
    ...(showPrices && total > 0
      ? [
          ...(discount > 0
            ? [
                `Regular    : ${rupees(regularTotal)}`,
                `Discount   : -${rupees(discount)}`,
              ]
            : []),
          `Est. Total : ${rupees(total)}`,
        ]
      : []),
  ];

  return [
    "🧾 *NEW ORDER ENQUIRY*",
    "*Suman Homeo Pharmacy*",
    "━━━━━━━━━━━━━━━━━━━━",
    "",
    ...customerLines,
    ...deliveryLines,
    "",
    `💊 *ORDER ITEMS (${items.length})*`,
    "────────────────────",
    ...itemBlocks,
    "────────────────────",
    "",
    "💰 *SUMMARY*",
    "```",
    ...summaryRows,
    "```",
    ...(showPrices
      ? ["_(Prices indicative, subject to confirmation)_"]
      : []),
  ].join("\n");
}
