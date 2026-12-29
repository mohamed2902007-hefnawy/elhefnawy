const crypto = require("crypto");
const { PAYMENT_METHOD, PRODUCTS, SHIPPING_RATES } = require("./_catalog");

const MAX_ITEMS = 20;
const MAX_QTY_PER_ITEM = 20;
const MAX_TOTAL_QTY = 20;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_ORDERS = 5;
const EGYPT_PHONE_REGEX = /^01[0125]\d{8}$/;

const orderRateLimitStore = new Map();

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

function checkOrderRateLimit(ip) {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (orderRateLimitStore.get(ip) || []).filter((ts) => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_ORDERS) {
    orderRateLimitStore.set(ip, recent);
    return false;
  }
  recent.push(now);
  orderRateLimitStore.set(ip, recent);
  return true;
}

function sanitizeText(value, maxLen) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function generateOrderRef() {
  const timePart = Date.now().toString().slice(-5);
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `HF-${timePart}-${randPart}`;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || "").trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("api/send-order: Missing Supabase server configuration");
    return res.status(500).json({ error: "Server configuration error" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
  }

  if (!body || typeof body !== "object") {
    return res.status(400).json({ error: "Invalid order payload" });
  }

  // Silent honeypot check for automated bots
  if (body.website !== undefined && body.website !== null && String(body.website).trim() !== "") {
    return res.status(200).json({ ok: true });
  }

  const clientIp = getClientIp(req);
  if (!checkOrderRateLimit(clientIp)) {
    return res.status(429).json({ error: "Too many requests. Please try again later." });
  }

  const customerName = sanitizeText(body.customerName, 80);
  const rawPhone = typeof body.customerPhone === "string" ? body.customerPhone : "";
  const customerPhone = rawPhone.replace(/\s+/g, "");
  const rawAltPhone = typeof body.alt_phone === "string" ? body.alt_phone : "";
  const altPhone = rawAltPhone.replace(/\s+/g, "");
  const governorate = sanitizeText(body.governorate, 40);
  const address = sanitizeText(body.address, 300);
  const notes = sanitizeText(body.notes, 500);
  const rawItems = body.items;

  if (customerName.length < 3) {
    return res.status(400).json({ error: "Invalid customer name" });
  }
  if (!EGYPT_PHONE_REGEX.test(customerPhone)) {
    return res.status(400).json({ error: "Invalid phone number" });
  }
  if (!EGYPT_PHONE_REGEX.test(altPhone)) {
    return res.status(400).json({ error: "Invalid alternative phone number" });
  }
  if (altPhone === customerPhone) {
    return res.status(400).json({ error: "Alternative phone number must differ from primary phone number" });
  }
  if (!Object.prototype.hasOwnProperty.call(SHIPPING_RATES, governorate)) {
    return res.status(400).json({ error: "Invalid governorate" });
  }
  if (address.length < 8) {
    return res.status(400).json({ error: "Invalid address" });
  }
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > MAX_ITEMS) {
    return res.status(400).json({ error: "Invalid items list" });
  }

  // Recompute items and totals strictly from canonical server-side catalog
  // Deduplicate by (id, color) and cap total order quantity at MAX_TOTAL_QTY
  const dedupedMap = new Map();
  let totalQty = 0;
  let subtotal = 0;

  for (const item of rawItems) {
    if (!item || typeof item !== "object") {
      return res.status(400).json({ error: "Invalid item entry" });
    }
    const productId = typeof item.id === "string" ? item.id.trim() : "";
    const catalogProduct = Object.prototype.hasOwnProperty.call(PRODUCTS, productId)
      ? PRODUCTS[productId]
      : null;

    if (!catalogProduct) {
      return res.status(400).json({ error: "Unknown product in order" });
    }

    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
      return res.status(400).json({ error: "Invalid item quantity" });
    }

    totalQty += qty;
    if (totalQty > MAX_TOTAL_QTY) {
      return res.status(400).json({ error: "الحد الأقصى للطلب الواحد عبر الموقع هو 20 قطعة. للكميات الأكبر أو طلبات الجملة، يرجى التواصل معنا مباشرة." });
    }

    const requestedColor = sanitizeText(item.color, 40);
    const color =
      requestedColor && catalogProduct.colors.includes(requestedColor)
        ? requestedColor
        : catalogProduct.colors[0] || "";

    const itemKey = `${catalogProduct.id}__${color}`;
    if (dedupedMap.has(itemKey)) {
      dedupedMap.get(itemKey).qty += qty;
    } else {
      dedupedMap.set(itemKey, {
        id: catalogProduct.id,
        name: catalogProduct.name,
        color,
        price: catalogProduct.price,
        qty
      });
    }

    subtotal += catalogProduct.price * qty;
  }

  const validatedItems = Array.from(dedupedMap.values());

  const shippingCost = SHIPPING_RATES[governorate];
  const totalAmount = subtotal + shippingCost;
  const orderRef = generateOrderRef();

  const orderRecord = {
    order_ref: orderRef,
    customer_name: customerName,
    customer_phone: customerPhone,
    alt_phone: altPhone,
    governorate,
    address,
    notes: notes || null,
    items: validatedItems,
    subtotal,
    shipping_cost: shippingCost,
    total_amount: totalAmount,
    payment_method: PAYMENT_METHOD,
    status: "pending"
  };

  try {
    const dbRes = await fetch(`${supabaseUrl}/rest/v1/orders`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify(orderRecord)
    });

    if (!dbRes.ok) {
      const dbErrText = await dbRes.text();
      console.error("api/send-order Supabase insert error:", dbRes.status, dbErrText);
      return res.status(502).json({ error: "Failed to save order" });
    }

    const inserted = await dbRes.json();
    const saved = Array.isArray(inserted) ? inserted[0] : inserted;
    const savedId = saved && saved.id !== undefined ? saved.id : null;
    const savedOrderRef = (saved && saved.order_ref) || orderRef;

    let notified = false;
    if (botToken && chatId) {
      const waPhone = customerPhone.startsWith("0") ? `2${customerPhone}` : customerPhone;
      const itemsLines = validatedItems
        .map((item) => {
          const colorPart = item.color ? ` (${item.color})` : "";
          return `• ${item.name}${colorPart} × ${item.qty} = ${item.price * item.qty} جنيها`;
        })
        .join("\n");

      const lines = [
        `🛍️ طلب جديد من متجر الحفناوى (#${savedOrderRef})`,
        `━━━━━━━━━━━━━━━━━━`,
        `👤 العميل: ${customerName}`,
        `📱 الموبايل: ${customerPhone}`,
        `📞 رقم بديل: ${altPhone}`,
        `💬 واتساب العميل: https://wa.me/${waPhone}`,
        `📍 المحافظة: ${governorate}`,
        `🏠 العنوان: ${address}`
      ];

      if (notes) {
        lines.push(`📝 ملاحظات: ${notes}`);
      }

      lines.push(
        `━━━━━━━━━━━━━━━━━━`,
        `📦 المنتجات:`,
        itemsLines,
        `━━━━━━━━━━━━━━━━━━`,
        `💵 سعر المنتجات: ${subtotal} جنيها`,
        `🚚 مصاريف الشحن: ${shippingCost} جنيها`,
        `💰 الإجمالي المطلوب: ${totalAmount} جنيها`,
        `💳 الدفع: ${PAYMENT_METHOD}`
      );

      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: lines.join("\n"),
            disable_web_page_preview: true
          })
        });
        const tgData = await tgRes.json();
        if (tgRes.ok && tgData && tgData.ok) {
          notified = true;
        } else {
          console.error("api/send-order Telegram error:", tgRes.status, tgData);
        }
      } catch (tgErr) {
        console.error("api/send-order Telegram exception:", tgErr);
      }
    } else {
      console.error("api/send-order: Missing Telegram environment variable(s)");
    }

    return res.status(200).json({
      ok: true,
      id: savedId,
      order_ref: savedOrderRef,
      subtotal,
      shippingCost,
      totalAmount,
      notified
    });
  } catch (err) {
    console.error("api/send-order unexpected error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};
