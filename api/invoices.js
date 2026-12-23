const crypto = require("crypto");

function safeCompare(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a || ""), "utf8").digest();
  const hashB = crypto.createHash("sha256").update(String(b || ""), "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const VALID_ID_REGEX = /^(?:\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");

  const expectedPassword = process.env.INVOICES_PASSWORD;
  const supabaseUrl = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!expectedPassword || !supabaseUrl || !serviceRoleKey) {
    console.error("api/invoices: Missing required environment variable(s)");
    return res.status(500).json({ error: "Server configuration error" });
  }

  const providedPassword = req.headers["x-invoices-password"];
  if (!providedPassword || !safeCompare(providedPassword, expectedPassword)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const supabaseHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`
  };

  try {
    if (req.method === "GET") {
      const response = await fetch(`${supabaseUrl}/rest/v1/orders?select=*&order=id.asc`, {
        method: "GET",
        headers: supabaseHeaders
      });

      if (!response.ok) {
        const text = await response.text();
        console.error("api/invoices GET Supabase error:", response.status, text);
        return res.status(502).json({ error: "Failed to fetch orders" });
      }

      const data = await response.json();
      return res.status(200).json(Array.isArray(data) ? data : []);
    }

    if (req.method === "PATCH") {
      let body = req.body || {};
      if (typeof body === "string") {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: "Invalid JSON body" });
        }
      }

      const rawId = body && body.id !== undefined && body.id !== null ? String(body.id).trim() : "";
      if (!rawId || !VALID_ID_REGEX.test(rawId)) {
        return res.status(400).json({ error: "Valid order id is required" });
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(rawId)}`,
        {
          method: "PATCH",
          headers: {
            ...supabaseHeaders,
            "Content-Type": "application/json",
            Prefer: "return=representation"
          },
          body: JSON.stringify({ status: "invoiced" })
        }
      );

      if (!response.ok) {
        const text = await response.text();
        console.error("api/invoices PATCH Supabase error:", response.status, text);
        return res.status(502).json({ error: "Failed to update order" });
      }

      const updated = await response.json();
      const record = Array.isArray(updated) ? updated[0] : updated;
      if (!record) {
        return res.status(404).json({ error: "Order not found" });
      }
      return res.status(200).json({ ok: true, order: record });
    }

    res.setHeader("Allow", "GET, PATCH");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("api/invoices unexpected error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};
