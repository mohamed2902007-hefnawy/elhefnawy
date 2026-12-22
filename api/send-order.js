module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    return res.status(500).json({ error: "Telegram credentials not configured" });
  }

  try {
    const order = req.body || {};
    const {
      orderId,
      customerName,
      customerPhone,
      governorate,
      address,
      notes,
      items,
      subtotal,
      shippingCost,
      totalAmount,
      paymentMethod
    } = order;

    if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Invalid order payload" });
    }

    const digitsOnly = String(customerPhone).replace(/\D/g, "");
    const waPhone = digitsOnly.startsWith("0") ? `2${digitsOnly}` : digitsOnly;

    const itemsLines = items
      .map((item) => {
        const colorPart = item.color ? ` (${item.color})` : "";
        return `• ${item.name}${colorPart} × ${item.qty} = ${Number(item.price) * Number(item.qty)} جنيها`;
      })
      .join("\n");

    const lines = [
      `🛍️ طلب جديد من متجر الحفناوى ${orderId ? `(#${orderId})` : ""}`,
      `━━━━━━━━━━━━━━━━━━`,
      `👤 العميل: ${customerName}`,
      `📱 الموبايل: ${customerPhone}`,
      `💬 واتساب العميل: https://wa.me/${waPhone}`,
      `📍 المحافظة: ${governorate || "-"}`,
      `🏠 العنوان: ${address || "-"}`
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
      `💳 الدفع: ${paymentMethod || "كاش عند الاستلام"}`
    );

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
    if (!tgRes.ok || !tgData.ok) {
      return res.status(502).json({ error: "Telegram API failed", details: tgData });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "Server error", message: err.message });
  }
};