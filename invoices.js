/**
 * صفحة الفواتير — الحفناوى (Elhefnawy)
 * تتواصل مع /api/invoices فقط لضمان أمان كلمة المرور وبيانات العملاء
 */

(function () {
  "use strict";

  const AUTH_STORAGE_KEY = "elhefnawy_invoices_pass";

  const state = {
    password: "",
    orders: [],
    filter: "pending", // 'pending' | 'all'
    search: "",
    loading: false
  };

  // --- API Helpers ---
  function getAuthHeaders(extra = {}) {
    return {
      "x-invoices-password": state.password,
      ...extra
    };
  }

  async function extractApiError(res) {
    let text = "";
    try {
      text = await res.text();
    } catch {
      return `HTTP ${res.status}`;
    }

    if (!text) return `HTTP ${res.status}`;

    try {
      const json = JSON.parse(text);
      if (json && typeof json.error === "string" && json.error.trim()) {
        return `HTTP ${res.status} — ${json.error.trim()}`;
      }
      return `HTTP ${res.status}`;
    } catch {
      return `HTTP ${res.status}`;
    }
  }

  // --- Formatting Helpers ---
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(amount) {
    const currency = (SITE_DATA.brand && SITE_DATA.brand.currency) || "جنيها";
    const num = Number(amount || 0);
    return `${num.toLocaleString("ar-EG")} ${currency}`;
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("ar-EG", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return String(iso);
    }
  }

  function parseItems(items) {
    if (Array.isArray(items)) return items;
    if (typeof items === "string") {
      try {
        const parsed = JSON.parse(items);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  function showToast(message) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  function showStatus(title, message, isError = false) {
    const box = document.getElementById("statusMessage");
    box.className = `state-box no-print${isError ? " error" : ""}`;
    box.innerHTML = `<h3>${escapeHtml(title)}</h3><p>${escapeHtml(message)}</p>`;
    box.classList.remove("hidden");
  }

  function hideStatus() {
    document.getElementById("statusMessage").classList.add("hidden");
  }

  // --- Data Fetching & Deduplication ---
  function deduplicateOrdersAscending(list) {
    const seenIds = new Set();
    const unique = [];
    for (const order of list) {
      const key = order && order.id !== undefined && order.id !== null ? String(order.id) : null;
      if (key !== null) {
        if (seenIds.has(key)) continue;
        seenIds.add(key);
      }
      unique.push(order);
    }
    unique.sort((a, b) => {
      const idA = Number(a.id);
      const idB = Number(b.id);
      if (!Number.isNaN(idA) && !Number.isNaN(idB)) return idA - idB;
      return String(a.id || "").localeCompare(String(b.id || ""));
    });
    return unique;
  }

  async function fetchOrders() {
    state.loading = true;
    const refreshBtn = document.getElementById("refreshOrdersBtn");
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "جاري التحميل...";
    }

    document.getElementById("invoicesContainer").innerHTML = "";
    showStatus("جاري تحميل الفواتير...", "يتم جلب الطلبات من السيرفر");

    try {
      const res = await fetch("/api/invoices", {
        method: "GET",
        headers: getAuthHeaders()
      });

      if (res.status === 401) {
        lockApp("كلمة المرور غير صحيحة أو انتهت الجلسة");
        return false;
      }

      if (!res.ok) {
        const errorDetail = await extractApiError(res);
        throw new Error(errorDetail);
      }

      const data = await res.json();
      state.orders = deduplicateOrdersAscending(Array.isArray(data) ? data : []);

      const now = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
      document.getElementById("lastUpdatedLabel").textContent = `آخر تحديث: ${now} — إجمالي الطلبات: ${state.orders.length}`;

      hideStatus();
      render();
      return true;
    } catch (err) {
      console.error("Failed to fetch orders:", err);
      showStatus(
        "تعذّر تحميل الطلبات من السيرفر",
        err && err.message ? err.message : "حدث خطأ غير معروف",
        true
      );
      return false;
    } finally {
      state.loading = false;
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = "تحديث";
      }
    }
  }

  async function markOrderAsInvoiced(orderId, btnEl) {
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "جاري التحديث...";
    }

    try {
      const res = await fetch("/api/invoices", {
        method: "PATCH",
        headers: getAuthHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({ id: orderId })
      });

      if (res.status === 401) {
        lockApp("انتهت الجلسة، يرجى إدخال كلمة المرور مرة أخرى");
        return;
      }

      if (!res.ok) {
        const errorDetail = await extractApiError(res);
        throw new Error(errorDetail);
      }

      const order = state.orders.find((o) => String(o.id) === String(orderId));
      if (order) {
        order.status = "invoiced";
      }

      showToast(`تم تأكيد طباعة الفاتورة رقم ${orderId}`);
      render();
    } catch (err) {
      console.error("Failed to update order status:", err);
      showToast(`تعذّر تحديث حالة الفاتورة: ${err && err.message ? err.message : "خطأ غير معروف"}`);
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = "تأكيد الطباعة";
      }
    }
  }

  // --- Rendering ---
  function getFilteredOrders() {
    let list = state.orders;

    if (state.filter === "pending") {
      list = list.filter((o) => o.status === "pending");
    }

    const q = state.search.trim().toLowerCase();
    if (q) {
      list = list.filter((o) => {
        const hay = [
          o.id,
          o.order_ref,
          o.customer_name,
          o.customer_phone,
          o.alt_phone,
          o.governorate,
          o.address
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    return list;
  }

  function buildInvoiceCard(order) {
    const brand = SITE_DATA.brand || {};
    const items = parseItems(order.items);
    const isPending = order.status === "pending";
    const statusLabel = isPending
      ? "جديدة (pending)"
      : order.status === "invoiced"
      ? "تمت الطباعة (invoiced)"
      : order.status || "غير محدد";
    const statusClass = isPending ? "pending" : "invoiced";

    const itemsRows =
      items.length === 0
        ? `<tr><td colspan="6" class="num" style="color:var(--ink-muted);">لا توجد منتجات مسجلة</td></tr>`
        : items
            .map((item, idx) => {
              const qty = Number(item.qty || item.quantity || 1);
              const price = Number(item.price || 0);
              const lineTotal = qty * price;
              return `
                <tr>
                  <td class="num">${idx + 1}</td>
                  <td>${escapeHtml(item.name || "منتج")}</td>
                  <td class="num">${escapeHtml(item.color || "—")}</td>
                  <td class="num">${qty}</td>
                  <td class="num">${escapeHtml(formatMoney(price))}</td>
                  <td class="num"><strong>${escapeHtml(formatMoney(lineTotal))}</strong></td>
                </tr>
              `;
            })
            .join("");

    const orderRefDisplay = order.order_ref ? order.order_ref : "—";
    const altPhone = order.alt_phone ? String(order.alt_phone).trim() : "";
    const notesText = order.notes ? escapeHtml(order.notes) : "لا توجد ملاحظات إضافية";

    return `
      <article class="invoice-card" data-order-id="${escapeHtml(order.id)}">
        <div class="invoice-header">
          <div class="invoice-brand">
            <h2>${escapeHtml(brand.name || "الحفناوى")}</h2>
            <div class="invoice-brand-meta">
              ${escapeHtml(brand.address || "")}
              ${brand.phone ? ` • هاتف: ${escapeHtml(brand.phone)}` : ""}
              ${brand.email ? ` • ${escapeHtml(brand.email)}` : ""}
            </div>
          </div>

          <div class="invoice-heading">
            <div class="label">فاتورة طلب</div>
            <div class="ref">#${escapeHtml(order.id)} ${order.order_ref ? `(${escapeHtml(order.order_ref)})` : ""}</div>
            <span class="status-badge ${statusClass}">${escapeHtml(statusLabel)}</span>
          </div>
        </div>

        <div class="invoice-grid">
          <div class="info-panel">
            <h3>بيانات الفاتورة</h3>
            <div class="info-row"><strong>رقم الطلب (ID):</strong><span>#${escapeHtml(order.id)}</span></div>
            <div class="info-row"><strong>المرجع:</strong><span>${escapeHtml(orderRefDisplay)}</span></div>
            <div class="info-row"><strong>التاريخ:</strong><span>${escapeHtml(formatDateTime(order.created_at))}</span></div>
            <div class="info-row"><strong>طريقة الدفع:</strong><span>${escapeHtml(order.payment_method || "كاش عند الاستلام")}</span></div>
          </div>

          <div class="info-panel">
            <h3>بيانات العميل</h3>
            <div class="info-row"><strong>الاسم:</strong><span>${escapeHtml(order.customer_name || "—")}</span></div>
            <div class="info-row"><strong>رقم الهاتف:</strong><span dir="ltr">${escapeHtml(order.customer_phone || "—")}</span></div>
            ${altPhone ? `<div class="info-row"><strong>رقم بديل:</strong><span dir="ltr">${escapeHtml(altPhone)}</span></div>` : ""}
            <div class="info-row"><strong>المحافظة:</strong><span>${escapeHtml(order.governorate || "—")}</span></div>
            <div class="info-row"><strong>العنوان:</strong><span>${escapeHtml(order.address || "—")}</span></div>
          </div>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th class="num">#</th>
              <th>المنتج</th>
              <th class="num">اللون</th>
              <th class="num">الكمية</th>
              <th class="num">السعر</th>
              <th class="num">الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>

        <div class="invoice-bottom">
          <div class="invoice-notes">
            <strong>ملاحظات العميل:</strong>
            <span>${notesText}</span>
          </div>

          <div class="totals-box">
            <div class="totals-row">
              <span>المجموع الفرعي</span>
              <strong>${escapeHtml(formatMoney(order.subtotal))}</strong>
            </div>
            <div class="totals-row">
              <span>مصاريف الشحن</span>
              <strong>${escapeHtml(formatMoney(order.shipping_cost))}</strong>
            </div>
            <div class="totals-row">
              <span>طريقة الدفع</span>
              <span>${escapeHtml(order.payment_method || "كاش عند الاستلام")}</span>
            </div>
            <div class="totals-row grand">
              <span>الإجمالي المطلوب</span>
              <span>${escapeHtml(formatMoney(order.total_amount))}</span>
            </div>
          </div>
        </div>

        <div class="invoice-footer-bar">
          <span class="print-note">شكراً لتسوقكم من ${escapeHtml(brand.name || "الحفناوى")}</span>
          <div class="invoice-actions no-print">
            <button type="button" class="btn btn-outline" data-print-single="${escapeHtml(order.id)}">
              طباعة الفاتورة
            </button>
            ${
              isPending
                ? `<button type="button" class="btn btn-success" data-confirm-print="${escapeHtml(order.id)}">تأكيد الطباعة</button>`
                : `<button type="button" class="btn btn-outline" disabled>✓ تمت الطباعة</button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function render() {
    const pendingCount = state.orders.filter((o) => o.status === "pending").length;
    document.getElementById("pendingCount").textContent = String(pendingCount);
    document.getElementById("allCount").textContent = String(state.orders.length);

    document.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.filter === state.filter);
    });

    const filtered = getFilteredOrders();
    const container = document.getElementById("invoicesContainer");

    if (filtered.length === 0) {
      container.innerHTML = "";
      if (state.filter === "pending" && !state.search.trim()) {
        showStatus("لا توجد فواتير جديدة حالياً", "كل الطلبات الجديدة تم تأكيد طباعتها أو لا توجد طلبات pending.");
      } else {
        showStatus("لا توجد نتائج مطابقة", "جرّب تغيير الفلتر أو البحث بكلمة أخرى.");
      }
      return;
    }

    hideStatus();
    container.innerHTML = filtered.map(buildInvoiceCard).join("");
  }

  function printSingleInvoice(orderId) {
    const card = document.querySelector(`.invoice-card[data-order-id="${CSS.escape(String(orderId))}"]`);
    if (!card) return;

    document.querySelectorAll(".invoice-card.print-target").forEach((el) => {
      el.classList.remove("print-target");
    });

    card.classList.add("print-target");
    document.body.classList.add("printing-single");

    const cleanup = () => {
      document.body.classList.remove("printing-single");
      card.classList.remove("print-target");
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
  }

  // --- Auth & App Bootstrap ---
  function unlockApp(initialOrders = null) {
    document.getElementById("loginSection").classList.add("hidden");
    document.getElementById("invoicesApp").classList.remove("hidden");

    if (Array.isArray(initialOrders)) {
      state.orders = deduplicateOrdersAscending(initialOrders);
      const now = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
      document.getElementById("lastUpdatedLabel").textContent = `آخر تحديث: ${now} — إجمالي الطلبات: ${state.orders.length}`;
      hideStatus();
      render();
    } else {
      fetchOrders();
    }
  }

  function lockApp(errorMessage = "") {
    state.password = "";
    state.orders = [];
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    document.getElementById("invoicesApp").classList.add("hidden");
    document.getElementById("loginSection").classList.remove("hidden");
    document.getElementById("passwordInput").value = "";
    document.getElementById("loginError").textContent = errorMessage;
  }

  function init() {
    if (typeof SITE_DATA !== "undefined" && SITE_DATA.brand && SITE_DATA.brand.name) {
      document.getElementById("loginBrandName").textContent = SITE_DATA.brand.name;
      document.title = `إدارة وطباعة الفواتير — ${SITE_DATA.brand.name}`;
    }

    document.getElementById("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("passwordInput");
      const err = document.getElementById("loginError");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const enteredPassword = input.value;

      err.textContent = "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "جاري التحقق...";
      }

      try {
        const res = await fetch("/api/invoices", {
          method: "GET",
          headers: { "x-invoices-password": enteredPassword }
        });

        if (res.status === 401) {
          err.textContent = "كلمة المرور غير صحيحة";
          input.focus();
          return;
        }

        if (!res.ok) {
          err.textContent = await extractApiError(res);
          return;
        }

        const data = await res.json();
        state.password = enteredPassword;
        sessionStorage.setItem(AUTH_STORAGE_KEY, enteredPassword);
        unlockApp(Array.isArray(data) ? data : []);
      } catch (e) {
        err.textContent = `تعذّر الاتصال بالسيرفر: ${e && e.message ? e.message : "خطأ في الشبكة"}`;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "دخول";
        }
      }
    });

    document.getElementById("logoutBtn").addEventListener("click", () => lockApp(""));
    document.getElementById("refreshOrdersBtn").addEventListener("click", fetchOrders);
    document.getElementById("printAllBtn").addEventListener("click", () => {
      if (getFilteredOrders().length === 0) {
        showToast("لا توجد فواتير معروضة للطباعة");
        return;
      }
      document.body.classList.remove("printing-single");
      window.print();
    });

    document.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.filter = tab.dataset.filter;
        render();
      });
    });

    document.getElementById("searchOrdersInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      render();
    });

    document.getElementById("invoicesContainer").addEventListener("click", (e) => {
      const confirmBtn = e.target.closest("[data-confirm-print]");
      if (confirmBtn) {
        markOrderAsInvoiced(confirmBtn.dataset.confirmPrint, confirmBtn);
        return;
      }

      const printBtn = e.target.closest("[data-print-single]");
      if (printBtn) {
        printSingleInvoice(printBtn.dataset.printSingle);
      }
    });

    const savedPassword = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (savedPassword) {
      state.password = savedPassword;
      unlockApp();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
