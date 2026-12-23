const crypto = require("crypto");

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = async function handler(req, res) {
  const expectedPassword = process.env.INVOICES_PASSWORD;
  const supabaseUrl = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  const missingVars = [];
  if (!expectedPassword) missingVars.push("INVOICES_PASSWORD");
  if (!supabaseUrl) missingVars.push("SUPABASE_URL");
  if (!serviceRoleKey) missingVars.push("SUPABASE_SERVICE_ROLE_KEY");

  if (missingVars.length > 0) {
    return res.status(500).json({
      error: "Server credentials not configured",
      missing: missingVars,
      details: `Missing environment variable(s): ${missingVars.join(", ")}`
    });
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
        return res.status(response.status).json({ error: "Failed to fetch orders", details: text });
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

      const { id } = body;
      if (id === undefined || id === null || String(id).trim() === "") {
        return res.status(400).json({ error: "Order id is required" });
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(id)}`,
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
        return res.status(response.status).json({ error: "Failed to update order", details: text });
      }

      const updated = await response.json();
      const record = Array.isArray(updated) ? updated[0] : updated;
      return res.status(200).json({ ok: true, order: record || null });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: "Server error", message: err.message });
  }
};
