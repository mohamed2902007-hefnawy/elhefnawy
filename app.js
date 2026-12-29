/**
 * تطبيق الحفناوى (Elhefnawy) — منطق الواجهة التفاعلية، التقييمات، والطلبات
 */

(function () {
  "use strict";

  const ICONS = {
    grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
    headphones: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3ZM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3Z"/></svg>`,
    lamp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 2h8l4 10H4L8 2Z"/><path d="M12 12v8M8 22h8" stroke-linecap="round"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" stroke-linejoin="round"/><path d="M9 22V12h6v10"/></svg>`,
    briefcase: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>`,
    star: `<svg viewBox="0 0 24 24"><path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6 9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    chevronDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" stroke-linejoin="round"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0" stroke-linecap="round"/></svg>`
  };

  const state = {
    route: "home",
    category: "all",
    search: "",
    sort: "featured",
    cart: loadCart(),
    inquiryAttached: false,
    inquiryItem: null,
    buyNowItem: null,
    modalProductId: null,
    modalColor: "",
    modalQty: 1,
    reviews: [],
    reviewsLoaded: false
  };

  // --- Supabase API ---
  function isSupabaseConfigured() {
    const cfg = SITE_DATA.supabase;
    return Boolean(cfg && cfg.url && cfg.url.trim() && cfg.anonKey && cfg.anonKey.trim());
  }

  function getSupabaseUrl() {
    return SITE_DATA.supabase.url.trim().replace(/\/+$/, "");
  }

  async function fetchAllReviews() {
    if (!isSupabaseConfigured()) {
      state.reviews = [];
      state.reviewsLoaded = true;
      return;
    }

    try {
      const res = await fetch(
        `${getSupabaseUrl()}/rest/v1/reviews?select=id,product_id,author_name,rating,comment,created_at&order=created_at.desc&limit=100`,
        {
          headers: {
            apikey: SITE_DATA.supabase.anonKey.trim(),
            Authorization: `Bearer ${SITE_DATA.supabase.anonKey.trim()}`
          }
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.reviews = Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn("Could not load reviews from Supabase:", err);
      state.reviews = [];
    } finally {
      state.reviewsLoaded = true;
      updateHeroStats();
      renderHomeReviews();
      renderProductsCatalog();
      renderFeaturedProducts();
    }
  }

  async function submitReviewToSupabase({ productId, authorName, rating, comment }) {
    const res = await fetch(`${getSupabaseUrl()}/rest/v1/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SITE_DATA.supabase.anonKey.trim(),
        Authorization: `Bearer ${SITE_DATA.supabase.anonKey.trim()}`,
        Prefer: "return=minimal"
      },
      body: JSON.stringify({
        product_id: productId,
        author_name: authorName,
        rating: Number(rating),
        comment
      })
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || `HTTP ${res.status}`);
    }

    const record = {
      product_id: productId,
      author_name: authorName,
      rating: Number(rating),
      comment,
      created_at: new Date().toISOString()
    };
    state.reviews.unshift(record);
    return record;
  }

  function getProductReviewStats(productId) {
    const list = state.reviews.filter((r) => r.product_id === productId);
    if (list.length === 0) return { avg: 0, count: 0, list };
    const sum = list.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return { avg: sum / list.length, count: list.length, list };
  }

  function formatReviewDate(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
    } catch {
      return "";
    }
  }

  function updateHeroStats() {
    const prodCountEl = document.getElementById("heroProductsCount");
    const revCountEl = document.getElementById("heroReviewsCount");
    const revLabelEl = document.getElementById("heroReviewsLabel");
    if (prodCountEl) prodCountEl.textContent = String(SITE_DATA.products.length);
    if (revCountEl) {
      if (state.reviews.length === 0) {
        revCountEl.textContent = "0";
        if (revLabelEl) revLabelEl.textContent = "تقييمات حقيقية";
      } else {
        const avg = (
          state.reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / state.reviews.length
        ).toFixed(1);
        revCountEl.textContent = `${avg}/5`;
        if (revLabelEl) revLabelEl.textContent = `من ${state.reviews.length} تقييم حقيقي`;
      }
    }
  }

  // --- Helpers ---
  function loadCart() {
    try {
      const saved = localStorage.getItem("madar_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem("madar_cart", JSON.stringify(state.cart));
    } catch {
      // ignore storage errors
    }
  }

  function formatPrice(value) {
    return `${Number(value).toLocaleString("ar-EG")} ${SITE_DATA.brand.currency}`;
  }

  function showToast(message) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = ICONS.check;
    const span = document.createElement("span");
    span.textContent = message == null ? "" : String(message);
    toast.appendChild(span);
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // --- Brand Hydration ---
  function hydrateBrand() {
    const b = SITE_DATA.brand;
    document.getElementById("brandNameHeader").textContent = b.name;
    document.getElementById("brandNameFooter").textContent = b.name;
    document.getElementById("footerBrandCopy").textContent = b.name;
    document.getElementById("footerDescription").textContent = b.description;
    document.getElementById("footerYear").textContent = b.year;

    const infoEmail = document.getElementById("infoEmail");
    infoEmail.textContent = b.email;
    infoEmail.href = `mailto:${b.email}`;

    const infoPhone = document.getElementById("infoPhone");
    infoPhone.textContent = b.phone;
    infoPhone.href = `tel:${b.phone.replace(/\s+/g, "")}`;

    document.getElementById("infoAddress").textContent = b.address;
    document.getElementById("whatsappDirectLink").href = `https://wa.me/${b.whatsapp}`;

    const igLink = document.getElementById("socialInstagramLink");
    if (igLink && b.instagram) igLink.href = b.instagram;

    const ttLink = document.getElementById("socialTiktokLink");
    if (ttLink && b.tiktok) ttLink.href = b.tiktok;
  }

  // --- Routing ---
  function navigate(route, options = {}) {
    const valid = ["home", "products", "contact"];
    const target = valid.includes(route) ? route : "home";
    state.route = target;

    if (options.category) {
      state.category = options.category;
    }

    document.querySelectorAll(".page-view").forEach((view) => {
      view.classList.toggle("active", view.dataset.view === target);
    });

    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.toggle("active", link.dataset.route === target);
    });

    document.getElementById("mobileNav").classList.remove("open");

    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }

    if (target === "products") {
      renderCategoryPills();
      renderProductsCatalog();
    }

    if (target === "contact") {
      renderInquiryAttachment();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    observeReveals();
  }

  // --- Theme ---
  function initTheme() {
    const saved = localStorage.getItem("madar_theme") || "light";
    applyTheme(saved);

    document.getElementById("themeToggleBtn").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "light" ? "dark" : "light");
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("madar_theme", theme);
    const sun = document.getElementById("themeIconSun");
    const moon = document.getElementById("themeIconMoon");
    sun.style.display = theme === "dark" ? "block" : "none";
    moon.style.display = theme === "dark" ? "none" : "block";
  }

  // --- Render Product Card ---
  function buildProductCard(product) {
    const badgeHtml = product.badge
      ? `<span class="product-badge ${product.badgeType || ""}">${escapeHtml(product.badge)}</span>`
      : "";

    const oldPriceHtml = product.oldPrice
      ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>`
      : "";

    const colorsHtml = (product.colors || [])
      .map((c) => `<span class="color-dot" title="${escapeHtml(c.name)}" style="background:${c.hex}"></span>`)
      .join("");

    const stats = getProductReviewStats(product.id);
    const ratingHtml =
      stats.count > 0
        ? `<span class="product-rating">${ICONS.star}<span>${stats.avg.toFixed(1)} (${stats.count})</span></span>`
        : `<span style="font-size:0.75rem; color:var(--ink-muted);">بدون تقييمات بعد</span>`;

    return `
      <article class="product-card reveal">
        <div class="product-media" data-open-product="${product.id}">
          <img src="${product.image}" alt="${escapeHtml(product.name)}" width="400" height="400" loading="lazy" decoding="async" />
          ${badgeHtml}
          <div class="product-quick-overlay">
            <button type="button" class="quick-action-btn" data-open-product="${product.id}">
              ${ICONS.eye}
              <span>التفاصيل والطلب</span>
            </button>
            <button type="button" class="quick-action-btn" data-add-cart="${product.id}">
              ${ICONS.plus}
              <span>أضف للقائمة</span>
            </button>
          </div>
        </div>
        <div class="product-body">
          <div class="product-meta-top">
            <span>${escapeHtml(product.categoryLabel)}</span>
            ${ratingHtml}
          </div>
          <h2 class="product-title" data-open-product="${product.id}">${escapeHtml(product.name)}</h2>
          <p class="product-subtitle">${escapeHtml(product.subtitle)}</p>
          <div class="product-colors">${colorsHtml}</div>
          <div class="product-footer">
            <div class="price-wrap">
              <span class="price-current">${formatPrice(product.price)}</span>
              ${oldPriceHtml}
            </div>
            <button type="button" class="add-mini-btn" data-add-cart="${product.id}" aria-label="إضافة ${escapeHtml(product.name)}">
              ${ICONS.plus}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderFeaturedProducts() {
    const featured = SITE_DATA.products.filter((p) => p.featured).slice(0, 4);
    const grid = document.getElementById("featuredProductsGrid");
    if (grid) {
      grid.innerHTML = featured.map(buildProductCard).join("");
      observeReveals();
    }
  }

  function renderHomeReviews() {
    const testimonialsGrid = document.getElementById("testimonialsGrid");
    if (!testimonialsGrid) return;

    if (state.reviews.length === 0) {
      testimonialsGrid.style.gridTemplateColumns = "1fr";
      testimonialsGrid.innerHTML = `
        <div class="empty-state" style="padding: 44px 24px;">
          <h3>لا توجد تقييمات حقيقية بعد</h3>
          <p>كن أول من يجرّب منتجاتنا ويشارك رأيه وتقييمه بالنجوم ليظهر هنا للجميع.</p>
          <button type="button" class="btn btn-primary btn-sm" data-open-global-review="1">اكتب أول تقييم</button>
        </div>
      `;
      return;
    }

    testimonialsGrid.style.gridTemplateColumns = "";
    const latest = state.reviews.slice(0, 6);
    testimonialsGrid.innerHTML = latest
      .map((r) => {
        const product = SITE_DATA.products.find((p) => p.id === r.product_id);
        const prodName = product ? product.name : "منتج من المتجر";
        const stars = Math.min(5, Math.max(1, Number(r.rating || 5)));
        return `
          <article class="testimonial-card reveal in-view">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <div class="stars-row">${ICONS.star.repeat(stars)}</div>
              <span class="review-product-tag">${escapeHtml(prodName)}</span>
            </div>
            <p class="testimonial-text">«${escapeHtml(r.comment)}»</p>
            <div class="testimonial-author" style="display:flex; align-items:center; justify-content:space-between;">
              <strong>${escapeHtml(r.author_name)}</strong>
              <span>${escapeHtml(formatReviewDate(r.created_at))}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // --- Home Rendering ---
  function renderHome() {
    const categories = SITE_DATA.categories.filter((c) => c.id !== "all");
    const catGrid = document.getElementById("homeCategoriesGrid");
    catGrid.innerHTML = categories
      .map((cat) => {
        const count = SITE_DATA.products.filter((p) => p.category === cat.id).length;
        return `
          <button type="button" class="category-card reveal" data-cat-jump="${cat.id}">
            <div class="category-icon">${ICONS[cat.icon] || ICONS.grid}</div>
            <h3>${escapeHtml(cat.label)}</h3>
            <span>${count} ${count === 1 ? "منتج" : count === 2 ? "منتجان" : "منتجات"}</span>
          </button>
        `;
      })
      .join("");

    document.getElementById("footerCategoriesLinks").innerHTML = categories
      .map(
        (cat) =>
          `<li><button type="button" data-cat-jump="${cat.id}">${escapeHtml(cat.label)}</button></li>`
      )
      .join("");

    updateHeroStats();
    renderFeaturedProducts();
    renderHomeReviews();
  }

  // --- Products Catalog Rendering ---
  function renderCategoryPills() {
    const pills = document.getElementById("categoryFilterPills");
    pills.innerHTML = SITE_DATA.categories
      .map(
        (cat) => `
        <button
          type="button"
          class="filter-pill ${state.category === cat.id ? "active" : ""}"
          data-filter-cat="${cat.id}"
          role="tab"
          aria-selected="${state.category === cat.id}"
        >
          ${escapeHtml(cat.label)}
        </button>
      `
      )
      .join("");
  }

  function renderProductsCatalog() {
    let list = [...SITE_DATA.products];

    if (state.category !== "all") {
      list = list.filter((p) => p.category === state.category);
    }

    const q = state.search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (state.sort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (state.sort === "rating") {
      list.sort((a, b) => getProductReviewStats(b.id).avg - getProductReviewStats(a.id).avg);
    } else {
      list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    const grid = document.getElementById("allProductsGrid");
    const empty = document.getElementById("productsEmptyState");
    const countLabel = document.getElementById("productsCountLabel");
    const resetBtn = document.getElementById("resetFiltersBtn");

    const hasFilters = state.category !== "all" || q.length > 0 || state.sort !== "featured";
    resetBtn.style.display = hasFilters ? "inline-block" : "none";

    if (list.length === 0) {
      grid.innerHTML = "";
      grid.classList.add("is-empty");
      empty.style.display = "block";
      countLabel.textContent = "لا توجد منتجات مطابقة";
    } else {
      grid.classList.remove("is-empty");
      empty.style.display = "none";
      grid.innerHTML = list.map(buildProductCard).join("");
      countLabel.textContent = `عرض ${list.length} من أصل ${SITE_DATA.products.length} منتجات`;
      observeReveals();
    }
  }

  function resetFilters() {
    state.category = "all";
    state.search = "";
    state.sort = "featured";
    document.getElementById("productSearchInput").value = "";
    document.getElementById("productSortSelect").value = "featured";
    renderCategoryPills();
    renderProductsCatalog();
  }

  // --- FAQ ---
  function renderFaqs() {
    const container = document.getElementById("faqList");
    container.innerHTML = SITE_DATA.faqs
      .map(
        (faq, idx) => `
        <div class="faq-item ${idx === 0 ? "open" : ""}">
          <button type="button" class="faq-question" aria-expanded="${idx === 0}">
            <span>${escapeHtml(faq.q)}</span>
            ${ICONS.chevronDown}
          </button>
          <div class="faq-answer" style="${idx === 0 ? "max-height: 240px;" : ""}">
            <div class="faq-answer-inner">${escapeHtml(faq.a)}</div>
          </div>
        </div>
      `
      )
      .join("");

    container.addEventListener("click", (e) => {
      const btn = e.target.closest(".faq-question");
      if (!btn) return;
      const item = btn.closest(".faq-item");
      const answer = item.querySelector(".faq-answer");
      const isOpen = item.classList.contains("open");

      container.querySelectorAll(".faq-item").forEach((other) => {
        other.classList.remove("open");
        other.querySelector(".faq-question").setAttribute("aria-expanded", "false");
        other.querySelector(".faq-answer").style.maxHeight = null;
      });

      if (!isOpen) {
        item.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
        answer.style.maxHeight = `${answer.scrollHeight}px`;
      }
    });
  }

  // --- Product Modal ---
  function openProductModal(productId) {
    const product = SITE_DATA.products.find((p) => p.id === productId);
    if (!product) return;

    state.modalProductId = product.id;
    state.modalColor = product.colors?.[0]?.name || "";
    state.modalQty = 1;

    const specsHtml = (product.specs || [])
      .map((s) => `<li>${ICONS.check}<span>${escapeHtml(s)}</span></li>`)
      .join("");

    const swatchesHtml = (product.colors || [])
      .map(
        (c, i) => `
        <button type="button" class="swatch-btn ${i === 0 ? "active" : ""}" data-swatch="${escapeHtml(c.name)}">
          <span class="color-dot" style="background:${c.hex}"></span>
          <span>${escapeHtml(c.name)}</span>
        </button>
      `
      )
      .join("");

    const stats = getProductReviewStats(product.id);
    const modalRatingHtml =
      stats.count > 0
        ? `<span class="product-rating">${ICONS.star}<span>${stats.avg.toFixed(1)}</span></span><span>(${stats.count} تقييم حقيقي)</span>`
        : `<span>بدون تقييمات بعد</span>`;

    const reviewsListHtml =
      stats.list.length === 0
        ? `<p style="color:var(--ink-muted); font-size:0.9rem;">لا توجد تعليقات على هذا المنتج بعد. كن أول من يشارك تجربته!</p>`
        : stats.list
            .map(
              (r) => `
            <div class="review-card">
              <div class="review-card-top">
                <div>
                  <span class="review-author">${escapeHtml(r.author_name)}</span>
                  <div class="stars-row" style="margin-top:3px;">${ICONS.star.repeat(Math.min(5, Math.max(1, Number(r.rating))))}</div>
                </div>
                <span class="review-date">${escapeHtml(formatReviewDate(r.created_at))}</span>
              </div>
              <p class="review-comment">${escapeHtml(r.comment)}</p>
            </div>
          `
            )
            .join("");

    document.getElementById("productModalContent").innerHTML = `
      <div class="modal-grid">
        <div class="modal-image">
          <img src="${product.image}" alt="${escapeHtml(product.name)}" />
        </div>
        <div class="modal-body">
          <span class="modal-cat">${escapeHtml(product.categoryLabel)}</span>
          <h2 class="modal-title" id="modalTitle">${escapeHtml(product.name)}</h2>
          <div style="display:flex; align-items:center; gap:10px; font-size:0.86rem; color:var(--ink-muted)">
            ${modalRatingHtml}
            <span>•</span>
            <span style="color:var(--sage); font-weight:700">متوفر — دفع عند الاستلام</span>
          </div>
          <div class="modal-price-row">
            <span class="modal-price">${formatPrice(product.price)}</span>
            ${product.oldPrice ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ""}
          </div>
          <p class="modal-desc">${escapeHtml(product.description)}</p>
          <ul class="modal-specs">${specsHtml}</ul>
          ${swatchesHtml ? `<div><div style="font-size:0.84rem; font-weight:700; margin-bottom:8px;">اللون المختار:</div><div class="swatch-group">${swatchesHtml}</div></div>` : ""}
          <div class="modal-actions">
            <div class="qty-stepper">
              <button type="button" id="modalQtyMinus" aria-label="تقليل الكمية">−</button>
              <span id="modalQtyValue">1</span>
              <button type="button" id="modalQtyPlus" aria-label="زيادة الكمية">+</button>
            </div>
            <button type="button" class="btn btn-primary" id="modalOrderNowBtn" style="flex:1">
              <span>اطلب الآن (كاش عند الاستلام)</span>
            </button>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="modalAddCartBtn" style="flex:1">
              أضف إلى قائمة الطلبات
            </button>
            <button type="button" class="btn btn-outline btn-sm" id="modalInquireNowBtn" style="flex:1">
              استفسر عن المنتج
            </button>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding-top:8px; border-top:1px solid var(--border); font-size:0.83rem; color:var(--ink-muted);">
            <span>استبدال أو استرجاع خلال 48 ساعة من الاستلام</span>
            <button type="button" class="footer-policy-btn" id="modalReturnPolicyBtn" style="font-size:0.83rem;">سياسة الاستبدال والاسترجاع</button>
          </div>
        </div>

        <div class="reviews-section">
          <div class="reviews-section-head">
            <h3>تقييمات العملاء (${stats.count})</h3>
          </div>
          <form class="review-form-box" id="productReviewForm">
            <div style="font-weight:700; margin-bottom:12px;">أضف تقييمك وتعليقك</div>
            <div class="form-group">
              <label>تقييمك بالنجوم</label>
              <div class="star-picker" id="modalStarPicker" data-rating="5">
                ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="active" data-star="${n}" aria-label="${n} نجوم">${ICONS.star}</button>`).join("")}
              </div>
            </div>
            <div class="form-group">
              <label for="reviewAuthorInput">اسمك *</label>
              <input type="text" id="reviewAuthorInput" class="form-control" placeholder="اكتب اسمك" required minlength="2" maxlength="80" />
            </div>
            <div class="form-group">
              <label for="reviewCommentInput">رأيك في المنتج *</label>
              <textarea id="reviewCommentInput" class="form-control" style="min-height:86px;" placeholder="شارك تجربتك الحقيقية مع هذا المنتج..." required maxlength="1000"></textarea>
            </div>
            <div class="field-error" id="reviewFormError" style="margin-bottom:8px;"></div>
            <button type="submit" class="btn btn-primary btn-sm" id="submitReviewBtn">نشر التقييم</button>
          </form>
          <div class="reviews-list" id="modalReviewsList">${reviewsListHtml}</div>
        </div>
      </div>
    `;

    closeAllOverlays();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById("productModal").classList.add("open");
    document.body.style.overflow = "hidden";

    document.querySelectorAll("[data-swatch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-swatch]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.modalColor = btn.dataset.swatch;
      });
    });

    document.getElementById("modalQtyMinus").addEventListener("click", () => {
      if (state.modalQty > 1) {
        state.modalQty--;
        document.getElementById("modalQtyValue").textContent = state.modalQty;
      }
    });

    document.getElementById("modalQtyPlus").addEventListener("click", () => {
      if (state.modalQty < 20) {
        state.modalQty++;
        document.getElementById("modalQtyValue").textContent = state.modalQty;
      }
    });

    document.getElementById("modalOrderNowBtn").addEventListener("click", () => {
      openCheckoutModal(buildSingleItem(product, state.modalColor, state.modalQty));
    });

    document.getElementById("modalAddCartBtn").addEventListener("click", () => {
      addToCart(product.id, state.modalColor, state.modalQty);
      closeAllOverlays();
    });

    document.getElementById("modalInquireNowBtn").addEventListener("click", () => {
      state.inquiryItem = buildSingleItem(product, state.modalColor, state.modalQty);
      state.inquiryAttached = true;
      closeAllOverlays();
      navigate("contact");
      document.getElementById("contactSubject").value = "استفسار عن منتج";
      document.getElementById("contactMessage").focus();
    });

    document.getElementById("modalReturnPolicyBtn")?.addEventListener("click", openReturnPolicyModal);

    const starPicker = document.getElementById("modalStarPicker");
    if (starPicker) {
      let chosenRating = 5;
      starPicker.addEventListener("click", (e) => {
        const starBtn = e.target.closest("[data-star]");
        if (!starBtn) return;
        chosenRating = Number(starBtn.dataset.star);
        starPicker.dataset.rating = String(chosenRating);
        starPicker.querySelectorAll("[data-star]").forEach((btn) => {
          btn.classList.toggle("active", Number(btn.dataset.star) <= chosenRating);
        });
      });

      document.getElementById("productReviewForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const errEl = document.getElementById("reviewFormError");
        const submitBtn = document.getElementById("submitReviewBtn");
        const author = document.getElementById("reviewAuthorInput").value.trim();
        const comment = document.getElementById("reviewCommentInput").value.trim();

        errEl.textContent = "";

        if (!isSupabaseConfigured()) {
          errEl.textContent = "الموقع غير مربوط بقاعدة بيانات Supabase بعد.";
          return;
        }
        if (author.length < 2 || author.length > 80) {
          errEl.textContent = "يرجى كتابة اسمك (من 2 إلى 80 حرفاً).";
          return;
        }
        if (!comment.trim()) {
          errEl.textContent = "يرجى كتابة تعليقك.";
          return;
        }
        if (comment.length > 1000) {
          errEl.textContent = "الحد الأقصى للتعليق هو 1000 حرف.";
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "جاري النشر...";

        try {
          await submitReviewToSupabase({
            productId: product.id,
            authorName: author,
            rating: chosenRating,
            comment
          });
          showToast("شكراً لك! تم حفظ ونشر تقييمك بنجاح");
          updateHeroStats();
          renderHomeReviews();
          renderFeaturedProducts();
          renderProductsCatalog();
          openProductModal(product.id);
        } catch (err) {
          errEl.textContent = "تعذّر حفظ التقييم الآن. تأكد من إعداد Supabase.";
          submitBtn.disabled = false;
          submitBtn.textContent = "نشر التقييم";
        }
      });
    }
  }

  function openGlobalReviewModal() {
    const firstProduct = SITE_DATA.products[0];
    if (firstProduct) {
      openProductModal(firstProduct.id);
      setTimeout(() => {
        const form = document.getElementById("productReviewForm");
        if (form) form.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    }
  }

  // --- Cart / Inquiry Bag ---
  // منتج منفرد للطلب المباشر أو الاستفسار بدون إضافته للسلة
  function buildSingleItem(product, color, qty) {
    return { id: product.id, name: product.name, price: product.price, image: product.image, color, qty };
  }

  function getCheckoutItems() {
    return state.buyNowItem ? [state.buyNowItem] : state.cart;
  }

  function getInquiryItems() {
    return state.inquiryItem ? [state.inquiryItem] : state.cart;
  }

  function addToCart(productId, colorName = "", qty = 1, silent = false) {
    const product = SITE_DATA.products.find((p) => p.id === productId);
    if (!product) return;

    const chosenColor = colorName || product.colors?.[0]?.name || "";
    const key = `${product.id}__${chosenColor}`;
    const existing = state.cart.find((item) => item.key === key);

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key,
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        color: chosenColor,
        qty
      });
    }

    saveCart();
    renderCart();
    if (!silent) {
      showToast(`تمت إضافة «${product.name}» إلى القائمة`);
    }
  }

  function updateCartQty(key, delta) {
    const item = state.cart.find((i) => i.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.key !== key);
    }
    saveCart();
    renderCart();
    renderInquiryAttachment();
    updateCheckoutSummary();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveCart();
    renderCart();
    renderInquiryAttachment();
    updateCheckoutSummary();
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, i) => sum + (Number(i.qty) || 1), 0);
    const totalValue = state.cart.reduce((sum, i) => sum + i.price * (Number(i.qty) || 1), 0);

    const badge = document.getElementById("cartCountBadge");
    badge.textContent = totalCount;
    badge.classList.toggle("hidden", totalCount === 0);

    const body = document.getElementById("cartDrawerBody");
    const footer = document.getElementById("cartDrawerFooter");

    if (state.cart.length === 0) {
      body.innerHTML = `
        <div class="drawer-empty">
          ${ICONS.bag}
          <h4 style="color:var(--ink); margin-bottom:6px;">القائمة فارغة حالياً</h4>
          <p style="font-size:0.9rem;">أضف المنتجات التي ترغب في شرائها لحساب الشحن وإتمام الطلب.</p>
        </div>
      `;
      footer.style.display = "none";
      return;
    }

    footer.style.display = "flex";
    document.getElementById("cartTotalValue").textContent = formatPrice(totalValue);

    body.innerHTML = state.cart
      .map((item) => {
        const canonical = SITE_DATA.products.find((p) => p.id === item.id);
        const safeImg = escapeHtml(canonical ? canonical.image : "assets/hero.jpg");
        return `
        <div class="cart-item">
          <img src="${safeImg}" alt="${escapeHtml(item.name)}" />
          <div>
            <div class="cart-item-title">${escapeHtml(item.name)}</div>
            <div class="cart-item-meta">${item.color ? `اللون: ${escapeHtml(item.color)} • ` : ""}${formatPrice(item.price)}</div>
            <div class="cart-item-bottom">
              <div class="cart-qty">
                <button type="button" data-cart-dec="${escapeHtml(item.key)}" aria-label="تقليل">−</button>
                <span>${Number(item.qty) || 1}</span>
                <button type="button" data-cart-inc="${escapeHtml(item.key)}" aria-label="زيادة">+</button>
              </div>
              <button type="button" class="cart-remove" data-cart-rem="${escapeHtml(item.key)}">حذف</button>
            </div>
          </div>
        </div>
      `;
      })
      .join("");
  }

  function renderInquiryAttachment() {
    const box = document.getElementById("inquirySummaryBox");
    const content = document.getElementById("inquirySummaryContent");
    if (!state.inquiryAttached || getInquiryItems().length === 0) {
      box.classList.add("hidden");
      return;
    }

    const lines = getInquiryItems().map(
      (i) => `• ${escapeHtml(i.name)}${i.color ? ` (${escapeHtml(i.color)})` : ""} — الكمية: ${Number(i.qty) || 1}`
    );
    const total = getInquiryItems().reduce((s, i) => s + i.price * (Number(i.qty) || 1), 0);
    content.innerHTML = `${lines.join("<br>")}<div style="margin-top:6px; font-weight:700;">الإجمالي التقديري: ${formatPrice(total)}</div>`;
    box.classList.remove("hidden");
  }

  function openCartDrawer() {
    closeAllOverlays();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById("cartDrawer").classList.add("open");
    document.body.style.overflow = "hidden";
  }

  // --- Cash on Delivery Checkout Modal (Supabase + Telegram Bot) ---
  function getShippingInfo() {
    const govSelect = document.getElementById("checkoutGov");
    const selectedName = govSelect ? govSelect.value : "";
    const govObj = (SITE_DATA.shipping?.governorates || []).find((g) => g.name === selectedName);
    return {
      governorate: selectedName,
      shippingCost: govObj ? Number(govObj.cost) : null
    };
  }

  function updateCheckoutSummary() {
    const container = document.getElementById("checkoutSummaryContent");
    if (!container) return;

    if (getCheckoutItems().length === 0) {
      container.innerHTML = `<span style="color: var(--ink-muted);">لا توجد منتجات في قائمة الطلبات حالياً.</span>`;
      return;
    }

    const itemsHtml = getCheckoutItems()
      .map((item) => {
        const colorPart = item.color ? ` (${escapeHtml(item.color)})` : "";
        return `• ${escapeHtml(item.name)}${colorPart} × ${Number(item.qty) || 1} = <strong>${formatPrice(item.price * (Number(item.qty) || 1))}</strong>`;
      })
      .join("<br>");

    const subtotal = getCheckoutItems().reduce((s, i) => s + i.price * (Number(i.qty) || 1), 0);
    const { governorate, shippingCost } = getShippingInfo();

    const shippingLine =
      shippingCost !== null
        ? `مصاريف الشحن (${escapeHtml(governorate)}): <strong>${formatPrice(shippingCost)}</strong>`
        : `مصاريف الشحن: <span style="color: var(--ink-muted);">اختر المحافظة بالأعلى لحساب الشحن</span>`;

    const grandTotal = shippingCost !== null ? subtotal + shippingCost : subtotal;
    const totalLabel = shippingCost !== null ? "الإجمالي المطلوب دفعه كاش:" : "سعر المنتجات:";

    container.innerHTML = `
      ${itemsHtml}
      <hr style="border: 0; border-top: 1px solid var(--border); margin: 8px 0;" />
      <div>سعر المنتجات: <strong>${formatPrice(subtotal)}</strong></div>
      <div>${shippingLine}</div>
      <div style="margin-top: 6px; font-size: 1.02rem; color: var(--accent); font-weight: 800;">
        ${totalLabel} ${formatPrice(grandTotal)}
      </div>
    `;
  }

  function openCheckoutModal(singleItem = null) {
    state.buyNowItem = singleItem;
    if (getCheckoutItems().length === 0) {
      showToast("أضف منتجاً واحداً على الأقل لإتمام الطلب");
      return;
    }

    closeAllOverlays();
    const form = document.getElementById("checkoutForm");
    const success = document.getElementById("checkoutSuccess");
    const submitBtn = document.getElementById("submitCheckoutBtn");

    form.style.display = "block";
    success.classList.remove("visible");
    submitBtn.disabled = false;
    submitBtn.innerHTML = `
      <span>تأكيد الطلب</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20 6 9 17l-5-5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `;

    updateCheckoutSummary();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById("checkoutModal").classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function initCheckout() {
    const govSelect = document.getElementById("checkoutGov");
    const govs = SITE_DATA.shipping?.governorates || [];

    govSelect.innerHTML =
      `<option value="">-- اختر المحافظة --</option>` +
      govs
        .map(
          (g) =>
            `<option value="${escapeHtml(g.name)}">${escapeHtml(g.name)} — شحن ${formatPrice(g.cost)}</option>`
        )
        .join("");

    govSelect.addEventListener("change", updateCheckoutSummary);

    document.getElementById("checkoutModalCloseBtn").addEventListener("click", closeAllOverlays);
    document.getElementById("closeCheckoutSuccessBtn").addEventListener("click", closeAllOverlays);

    document.getElementById("checkoutForm").addEventListener("submit", async (e) => {
      e.preventDefault();

      if (getCheckoutItems().length === 0) {
        showToast("قائمة الطلبات فارغة");
        return;
      }

      const nameInput = document.getElementById("checkoutName");
      const phoneInput = document.getElementById("checkoutPhone");
      const altPhoneInput = document.getElementById("checkoutAltPhone");
      const addressInput = document.getElementById("checkoutAddress");
      const notesInput = document.getElementById("checkoutNotes");
      const submitBtn = document.getElementById("submitCheckoutBtn");

      let valid = true;
      const setErr = (input, errId, msg) => {
        const errEl = document.getElementById(errId);
        errEl.textContent = msg;
        input.classList.toggle("error", Boolean(msg));
        if (msg) valid = false;
      };

      const cleanName = nameInput.value.trim();
      const cleanPhone = phoneInput.value.trim().replace(/\s+/g, "");
      const cleanAltPhone = altPhoneInput.value.trim().replace(/\s+/g, "");
      const cleanAddress = addressInput.value.trim();
      const cleanNotes = notesInput.value.trim();
      const { governorate, shippingCost } = getShippingInfo();

      setErr(
        nameInput,
        "errorCheckoutName",
        cleanName.length < 3 || cleanName.length > 80 ? "يرجى إدخال اسمك بالكامل (3 إلى 80 حرفاً)" : ""
      );
      setErr(
        phoneInput,
        "errorCheckoutPhone",
        !/^01[0125]\d{8}$/.test(cleanPhone) ? "يرجى إدخال رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)" : ""
      );
      let altPhoneErr = "";
      if (!/^01[0125][0-9]{8}$/.test(cleanAltPhone)) {
        altPhoneErr = "يرجى إدخال رقم هاتف بديل مصري صحيح (11 رقم يبدأ بـ 01)";
      } else if (cleanAltPhone === cleanPhone) {
        altPhoneErr = "يجب أن يكون رقم الهاتف البديل مختلفاً عن رقم الموبايل الأساسي";
      }
      setErr(altPhoneInput, "errorCheckoutAltPhone", altPhoneErr);
      setErr(govSelect, "errorCheckoutGov", !governorate || shippingCost === null ? "يرجى اختيار المحافظة لحساب الشحن" : "");
      setErr(
        addressInput,
        "errorCheckoutAddress",
        cleanAddress.length < 8 || cleanAddress.length > 300
          ? "يرجى كتابة العنوان بالتفصيل (من 8 إلى 300 حرف)"
          : ""
      );

      if (!valid) return;

      const itemsPayload = getCheckoutItems().map((item) => ({
        id: item.id,
        color: item.color || "",
        qty: Number(item.qty) || 1
      }));

      submitBtn.disabled = true;
      submitBtn.textContent = "جاري تأكيد وإرسال الطلب...";

      let savedData = null;
      try {
        const orderRes = await fetch("/api/send-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: cleanName,
            customerPhone: cleanPhone,
            alt_phone: cleanAltPhone,
            governorate,
            address: cleanAddress,
            notes: cleanNotes.slice(0, 500) || null,
            items: itemsPayload
          })
        });
        if (!orderRes.ok) {
          throw new Error(`HTTP ${orderRes.status}`);
        }
        savedData = await orderRes.json();
      } catch (err) {
        console.warn("Could not submit order:", err);
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>تأكيد الطلب</span>`;
        showToast("تعذّر إرسال الطلب الآن، تأكد من الاتصال وحاول مرة أخرى");
        return;
      }

      const returnedOrderId = savedData && savedData.id !== undefined ? savedData.id : null;
      const returnedOrderRef = (savedData && savedData.order_ref) || "";

      const orderIdText = document.getElementById("checkoutOrderIdText");
      orderIdText.textContent =
        returnedOrderId !== null
          ? `رقم طلبك المرجعي: #${returnedOrderRef} (رقم الطلب: ${returnedOrderId})`
          : `رقم طلبك المرجعي: #${returnedOrderRef}`;

      if (state.buyNowItem) {
        state.buyNowItem = null;
      } else {
        state.cart = [];
        state.inquiryAttached = false;
        saveCart();
        renderCart();
      }

      document.getElementById("checkoutForm").reset();
      document.getElementById("checkoutForm").style.display = "none";
      document.getElementById("checkoutSuccess").classList.add("visible");
      showToast("تم استلام طلبك بنجاح!");
    });
  }

  // --- Global Search ---
  function openSearchModal() {
    closeAllOverlays();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById("searchModal").classList.add("open");
    const input = document.getElementById("globalSearchInput");
    input.value = "";
    renderGlobalSearch("");
    setTimeout(() => input.focus(), 60);
  }

  function renderGlobalSearch(query) {
    const q = query.trim().toLowerCase();
    const list = q
      ? SITE_DATA.products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.categoryLabel.toLowerCase().includes(q) ||
            p.subtitle.toLowerCase().includes(q)
        )
      : SITE_DATA.products.slice(0, 4);

    const container = document.getElementById("globalSearchResults");
    if (list.length === 0) {
      container.innerHTML = `<div style="padding:18px; text-align:center; color:var(--ink-muted); font-size:0.9rem;">لا توجد نتائج مطابقة</div>`;
      return;
    }

    container.innerHTML = list
      .map(
        (p) => `
        <button type="button" class="search-result-item" data-open-product="${p.id}">
          <img src="${p.image}" alt="${escapeHtml(p.name)}" />
          <div style="flex:1">
            <div style="font-weight:700; font-size:0.95rem;">${escapeHtml(p.name)}</div>
            <div style="font-size:0.82rem; color:var(--ink-muted);">${escapeHtml(p.categoryLabel)}</div>
          </div>
          <div style="font-weight:800; font-size:0.92rem; color:var(--accent);">${formatPrice(p.price)}</div>
        </button>
      `
      )
      .join("");
  }

  function openReturnPolicyModal() {
    closeAllOverlays();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById("returnPolicyModal")?.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeAllOverlays() {
    document.getElementById("backdrop").classList.remove("open");
    document.getElementById("productModal").classList.remove("open");
    document.getElementById("checkoutModal")?.classList.remove("open");
    document.getElementById("returnPolicyModal")?.classList.remove("open");
    document.getElementById("cartDrawer").classList.remove("open");
    document.getElementById("searchModal").classList.remove("open");
    document.body.style.overflow = "";
  }

  // --- Contact Form Validation ---
  function initContactForm() {
    const form = document.getElementById("contactForm");
    const success = document.getElementById("contactSuccess");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const name = document.getElementById("contactName");
      const phone = document.getElementById("contactPhone");
      const email = document.getElementById("contactEmail");
      const message = document.getElementById("contactMessage");

      let valid = true;

      const setErr = (input, errId, msg) => {
        const errEl = document.getElementById(errId);
        errEl.textContent = msg;
        input.classList.toggle("error", Boolean(msg));
        if (msg) valid = false;
      };

      const cleanContactName = name.value.trim();
      const cleanContactEmail = email.value.trim();
      const cleanContactPhone = phone.value.trim();
      const cleanContactMessage = message.value.trim();

      setErr(
        name,
        "errorName",
        cleanContactName.length < 2 || cleanContactName.length > 80
          ? "يرجى إدخال اسمك الكامل (2 إلى 80 حرفاً)"
          : ""
      );
      setErr(
        email,
        "errorEmail",
        cleanContactEmail.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContactEmail)
          ? "يرجى إدخال بريد إلكتروني صحيح"
          : ""
      );
      setErr(
        phone,
        "errorPhone",
        cleanContactPhone &&
          (cleanContactPhone.replace(/\D/g, "").length < 8 || cleanContactPhone.length > 20)
          ? "رقم الجوال غير صحيح"
          : ""
      );
      setErr(
        message,
        "errorMessage",
        cleanContactMessage.length < 10 || cleanContactMessage.length > 2000
          ? "يرجى كتابة رسالة واضحة (من 10 إلى 2000 حرف)"
          : ""
      );

      if (!valid) return;

      const subject = document.getElementById("contactSubject").value;
      const lines = [
        `مرحباً، لدي رسالة من موقع ${SITE_DATA.brand.name}:`,
        `• الاسم: ${name.value.trim()}`,
        `• البريد الإلكتروني: ${email.value.trim()}`
      ];

      if (phone.value.trim()) {
        lines.push(`• رقم الجوال: ${phone.value.trim()}`);
      }

      lines.push(`• نوع الاستفسار: ${subject}`);
      lines.push("");
      lines.push(`الرسالة:`);
      lines.push(message.value.trim());

      if (state.inquiryAttached && getInquiryItems().length > 0) {
        lines.push("");
        lines.push("المنتجات المرفقة:");
        getInquiryItems().forEach((item) => {
          const colorPart = item.color ? ` (${item.color})` : "";
          const qty = Number(item.qty) || 1;
          lines.push(`- ${item.name}${colorPart} × ${qty} = ${formatPrice(item.price * qty)}`);
        });
        const total = getInquiryItems().reduce((s, i) => s + i.price * (Number(i.qty) || 1), 0);
        lines.push(`الإجمالي التقديري: ${formatPrice(total)}`);
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      const btnLabel = submitBtn.querySelector("span");
      submitBtn.disabled = true;
      btnLabel.textContent = "جاري الإرسال...";

      try {
        const res = await fetch(`https://formsubmit.co/ajax/${SITE_DATA.brand.email}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `${subject} - رسالة من موقع ${SITE_DATA.brand.name}`,
            name: name.value.trim(),
            email: email.value.trim(),
            message: lines.join("\n")
          })
        });
        const data = await res.json();
        if (!res.ok || String(data.success) !== "true") {
          throw new Error(data.message || `HTTP ${res.status}`);
        }
      } catch (err) {
        console.warn("Could not send contact email:", err);
        showToast("تعذّر إرسال الرسالة الآن، حاول مرة أخرى");
        return;
      } finally {
        submitBtn.disabled = false;
        btnLabel.textContent = "إرسال الرسالة";
      }

      form.style.display = "none";
      document.getElementById("inquirySummaryBox").classList.add("hidden");
      success.classList.add("visible");
      showToast("تم إرسال رسالتك بنجاح");

      if (state.inquiryAttached) {
        state.inquiryAttached = false;
        if (state.inquiryItem) {
          state.inquiryItem = null;
        } else {
          state.cart = [];
          saveCart();
          renderCart();
        }
      }
    });

    document.getElementById("sendAnotherBtn").addEventListener("click", () => {
      form.reset();
      form.style.display = "block";
      success.classList.remove("visible");
    });

    document.getElementById("clearInquiryAttachmentBtn").addEventListener("click", () => {
      state.inquiryAttached = false;
      state.inquiryItem = null;
      renderInquiryAttachment();
    });
  }

  // --- Reveal Animations ---
  let revealObserver;
  function observeReveals() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in-view"));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
    }

    document.querySelectorAll(".reveal:not(.in-view)").forEach((el) => {
      revealObserver.observe(el);
    });
  }

  // --- Global Event Delegation ---
  function bindEvents() {
    document.body.addEventListener("click", (e) => {
      const routeEl = e.target.closest("[data-route]");
      if (routeEl) {
        e.preventDefault();
        navigate(routeEl.dataset.route);
        return;
      }

      const catJump = e.target.closest("[data-cat-jump]");
      if (catJump) {
        e.preventDefault();
        navigate("products", { category: catJump.dataset.catJump });
        return;
      }

      const filterPill = e.target.closest("[data-filter-cat]");
      if (filterPill) {
        state.category = filterPill.dataset.filterCat;
        renderCategoryPills();
        renderProductsCatalog();
        return;
      }

      const addBtn = e.target.closest("[data-add-cart]");
      if (addBtn) {
        e.stopPropagation();
        addToCart(addBtn.dataset.addCart);
        return;
      }

      const openProd = e.target.closest("[data-open-product]");
      if (openProd) {
        openProductModal(openProd.dataset.openProduct);
        return;
      }

      const openGlobalRev = e.target.closest("[data-open-global-review]");
      if (openGlobalRev) {
        openGlobalReviewModal();
        return;
      }

      const incBtn = e.target.closest("[data-cart-inc]");
      if (incBtn) {
        updateCartQty(incBtn.dataset.cartInc, 1);
        return;
      }

      const decBtn = e.target.closest("[data-cart-dec]");
      if (decBtn) {
        updateCartQty(decBtn.dataset.cartDec, -1);
        return;
      }

      const remBtn = e.target.closest("[data-cart-rem]");
      if (remBtn) {
        removeCartItem(remBtn.dataset.cartRem);
        return;
      }
    });

    const openGlobalReviewBtn = document.getElementById("openGlobalReviewBtn");
    if (openGlobalReviewBtn) {
      openGlobalReviewBtn.addEventListener("click", openGlobalReviewModal);
    }

    // Header actions
    document.getElementById("cartToggleBtn").addEventListener("click", openCartDrawer);
    document.getElementById("drawerCloseBtn").addEventListener("click", closeAllOverlays);
    document.getElementById("modalCloseBtn").addEventListener("click", closeAllOverlays);
    document.getElementById("openReturnPolicyBtn")?.addEventListener("click", openReturnPolicyModal);
    document.getElementById("returnPolicyCloseBtn")?.addEventListener("click", closeAllOverlays);
    document.getElementById("backdrop").addEventListener("click", closeAllOverlays);
    document.getElementById("searchToggleBtn").addEventListener("click", openSearchModal);

    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      document.getElementById("mobileNav").classList.toggle("open");
    });

    document.getElementById("clearCartBtn").addEventListener("click", () => {
      state.cart = [];
      state.inquiryAttached = false;
      saveCart();
      renderCart();
      renderInquiryAttachment();
      showToast("تم إفراغ قائمة الطلبات");
    });

    document.getElementById("proceedCheckoutBtn").addEventListener("click", () => openCheckoutModal());

    document.getElementById("proceedInquiryBtn").addEventListener("click", () => {
      state.inquiryItem = null;
      state.inquiryAttached = true;
      closeAllOverlays();
      navigate("contact");
      document.getElementById("contactSubject").value = "طلب شراء / كميات";
      document.getElementById("contactName").focus();
    });

    // Catalog filters
    document.getElementById("productSearchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderProductsCatalog();
    });

    document.getElementById("productSortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderProductsCatalog();
    });

    document.getElementById("resetFiltersBtn").addEventListener("click", resetFilters);
    document.getElementById("emptyResetBtn").addEventListener("click", resetFilters);

    // Global search
    document.getElementById("globalSearchInput").addEventListener("input", (e) => {
      renderGlobalSearch(e.target.value);
    });

    // Keyboard Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllOverlays();
    });

    // Scroll effects
    const header = document.getElementById("siteHeader");
    const scrollTopBtn = document.getElementById("scrollTopBtn");
    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY;
        header.classList.toggle("scrolled", y > 16);
        scrollTopBtn.classList.toggle("visible", y > 420);
      },
      { passive: true }
    );

    scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Browser hash change
    window.addEventListener("hashchange", () => {
      const hash = window.location.hash.replace("#", "") || "home";
      if (hash !== state.route) navigate(hash);
    });
  }

  // --- Init ---
  function init() {
    hydrateBrand();
    initTheme();
    renderHome();
    renderCategoryPills();
    renderProductsCatalog();
    renderFaqs();
    renderCart();
    initCheckout();
    initContactForm();
    bindEvents();

    const initialHash = window.location.hash.replace("#", "") || "home";
    navigate(initialHash);
    observeReveals();
    fetchAllReviews();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();