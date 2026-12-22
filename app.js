/**
 * تطبيق الحفناوى (Elhefnawy) — منطق الواجهة التفاعلية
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
    modalProductId: null,
    modalColor: "",
    modalQty: 1
  };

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
    return `${Number(value).toLocaleString("ar-SA")} ${SITE_DATA.brand.currency}`;
  }

  function showToast(message) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `${ICONS.check}<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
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

    return `
      <article class="product-card reveal">
        <div class="product-media" data-open-product="${product.id}">
          <img src="${product.image}" alt="${escapeHtml(product.name)}" loading="lazy" />
          ${badgeHtml}
          <div class="product-quick-overlay">
            <button type="button" class="quick-action-btn" data-open-product="${product.id}">
              ${ICONS.eye}
              <span>التفاصيل</span>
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
            <span class="product-rating">${ICONS.star}<span>${product.rating}</span></span>
          </div>
          <h3 class="product-title" data-open-product="${product.id}">${escapeHtml(product.name)}</h3>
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

    // Footer categories links
    document.getElementById("footerCategoriesLinks").innerHTML = categories
      .map(
        (cat) =>
          `<li><button type="button" data-cat-jump="${cat.id}">${escapeHtml(cat.label)}</button></li>`
      )
      .join("");

    // Featured Products
    const featured = SITE_DATA.products.filter((p) => p.featured).slice(0, 4);
    document.getElementById("featuredProductsGrid").innerHTML = featured.map(buildProductCard).join("");

    // Testimonials
    document.getElementById("testimonialsGrid").innerHTML = SITE_DATA.testimonials
      .map(
        (t) => `
        <article class="testimonial-card reveal">
          <div class="stars-row">${ICONS.star.repeat(t.rating)}</div>
          <p class="testimonial-text">«${escapeHtml(t.text)}»</p>
          <div class="testimonial-author">
            <strong>${escapeHtml(t.name)}</strong>
            <span>${escapeHtml(t.role)}</span>
          </div>
        </article>
      `
      )
      .join("");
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
      list.sort((a, b) => b.rating - a.rating);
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
      empty.style.display = "block";
      countLabel.textContent = "لا توجد منتجات مطابقة";
    } else {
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

    document.getElementById("productModalContent").innerHTML = `
      <div class="modal-grid">
        <div class="modal-image">
          <img src="${product.image}" alt="${escapeHtml(product.name)}" />
        </div>
        <div class="modal-body">
          <span class="modal-cat">${escapeHtml(product.categoryLabel)}</span>
          <h2 class="modal-title" id="modalTitle">${escapeHtml(product.name)}</h2>
          <div style="display:flex; align-items:center; gap:10px; font-size:0.86rem; color:var(--ink-muted)">
            <span class="product-rating">${ICONS.star}<span>${product.rating}</span></span>
            <span>(${product.reviews} تقييم)</span>
            <span>•</span>
            <span style="color:var(--sage); font-weight:700">متوفر</span>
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
            <button type="button" class="btn btn-primary" id="modalAddCartBtn" style="flex:1">
              <span>أضف إلى قائمة الطلبات</span>
            </button>
          </div>
          <button type="button" class="btn btn-outline btn-sm btn-block" id="modalInquireNowBtn">
            استفسر عن هذا المنتج مباشرة
          </button>
        </div>
      </div>
    `;

    closeAllOverlays();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById("productModal").classList.add("open");
    document.body.style.overflow = "hidden";

    // Bind modal interactions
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

    document.getElementById("modalAddCartBtn").addEventListener("click", () => {
      addToCart(product.id, state.modalColor, state.modalQty);
      closeAllOverlays();
    });

    document.getElementById("modalInquireNowBtn").addEventListener("click", () => {
      addToCart(product.id, state.modalColor, state.modalQty, true);
      state.inquiryAttached = true;
      closeAllOverlays();
      navigate("contact");
      document.getElementById("contactSubject").value = "استفسار عن منتج";
      document.getElementById("contactMessage").focus();
    });
  }

  // --- Cart / Inquiry Bag ---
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
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveCart();
    renderCart();
    renderInquiryAttachment();
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, i) => sum + i.qty, 0);
    const totalValue = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);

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
          <p style="font-size:0.9rem;">أضف المنتجات التي تهمك لتسهيل إرسال طلب الاستفسار أو الشراء.</p>
        </div>
      `;
      footer.style.display = "none";
      return;
    }

    footer.style.display = "flex";
    document.getElementById("cartTotalValue").textContent = formatPrice(totalValue);

    body.innerHTML = state.cart
      .map(
        (item) => `
        <div class="cart-item">
          <img src="${item.image}" alt="${escapeHtml(item.name)}" />
          <div>
            <div class="cart-item-title">${escapeHtml(item.name)}</div>
            <div class="cart-item-meta">${item.color ? `اللون: ${escapeHtml(item.color)} • ` : ""}${formatPrice(item.price)}</div>
            <div class="cart-item-bottom">
              <div class="cart-qty">
                <button type="button" data-cart-dec="${escapeHtml(item.key)}" aria-label="تقليل">−</button>
                <span>${item.qty}</span>
                <button type="button" data-cart-inc="${escapeHtml(item.key)}" aria-label="زيادة">+</button>
              </div>
              <button type="button" class="cart-remove" data-cart-rem="${escapeHtml(item.key)}">حذف</button>
            </div>
          </div>
        </div>
      `
      )
      .join("");
  }

  function renderInquiryAttachment() {
    const box = document.getElementById("inquirySummaryBox");
    const content = document.getElementById("inquirySummaryContent");
    if (!state.inquiryAttached || state.cart.length === 0) {
      box.classList.add("hidden");
      return;
    }

    const lines = state.cart.map(
      (i) => `• ${escapeHtml(i.name)}${i.color ? ` (${escapeHtml(i.color)})` : ""} — الكمية: ${i.qty}`
    );
    const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
    content.innerHTML = `${lines.join("<br>")}<div style="margin-top:6px; font-weight:700;">الإجمالي التقديري: ${formatPrice(total)}</div>`;
    box.classList.remove("hidden");
  }

  function openCartDrawer() {
    closeAllOverlays();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById("cartDrawer").classList.add("open");
    document.body.style.overflow = "hidden";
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

  function closeAllOverlays() {
    document.getElementById("backdrop").classList.remove("open");
    document.getElementById("productModal").classList.remove("open");
    document.getElementById("cartDrawer").classList.remove("open");
    document.getElementById("searchModal").classList.remove("open");
    document.body.style.overflow = "";
  }

  // --- Contact Form Validation ---
  function initContactForm() {
    const form = document.getElementById("contactForm");
    const success = document.getElementById("contactSuccess");

    form.addEventListener("submit", (e) => {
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

      setErr(name, "errorName", name.value.trim().length < 2 ? "يرجى إدخال اسمك الكامل" : "");
      setErr(
        email,
        "errorEmail",
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "يرجى إدخال بريد إلكتروني صحيح" : ""
      );
      setErr(
        phone,
        "errorPhone",
        phone.value.trim() && phone.value.trim().replace(/\D/g, "").length < 8
          ? "رقم الجوال غير مكتمل"
          : ""
      );
      setErr(message, "errorMessage", message.value.trim().length < 10 ? "يرجى كتابة رسالة واضحة (10 أحرف على الأقل)" : "");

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

      if (state.inquiryAttached && state.cart.length > 0) {
        lines.push("");
        lines.push("المنتجات المرفقة:");
        state.cart.forEach((item) => {
          const colorPart = item.color ? ` (${item.color})` : "";
          lines.push(`- ${item.name}${colorPart} × ${item.qty} = ${formatPrice(item.price * item.qty)}`);
        });
        const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
        lines.push(`الإجمالي التقديري: ${formatPrice(total)}`);
      }

      const whatsappUrl = `https://wa.me/${SITE_DATA.brand.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
      document.getElementById("whatsappRetryLink").href = whatsappUrl;
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");

      form.style.display = "none";
      document.getElementById("inquirySummaryBox").classList.add("hidden");
      success.classList.add("visible");
      showToast("تم تجهيز رسالتك وفتح واتساب");

      if (state.inquiryAttached) {
        state.inquiryAttached = false;
        state.cart = [];
        saveCart();
        renderCart();
      }
    });

    document.getElementById("sendAnotherBtn").addEventListener("click", () => {
      form.reset();
      form.style.display = "block";
      success.classList.remove("visible");
    });

    document.getElementById("clearInquiryAttachmentBtn").addEventListener("click", () => {
      state.inquiryAttached = false;
      renderInquiryAttachment();
    });
  }

  // --- Newsletter ---
  function initNewsletter() {
    document.getElementById("newsletterForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("newsletterEmail");
      if (!input.value.trim()) return;
      input.value = "";
      showToast("شكراً لاشتراكك في نشرتنا البريدية!");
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

    // Header actions
    document.getElementById("cartToggleBtn").addEventListener("click", openCartDrawer);
    document.getElementById("drawerCloseBtn").addEventListener("click", closeAllOverlays);
    document.getElementById("modalCloseBtn").addEventListener("click", closeAllOverlays);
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

    document.getElementById("proceedInquiryBtn").addEventListener("click", () => {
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
    initContactForm();
    initNewsletter();
    bindEvents();

    const initialHash = window.location.hash.replace("#", "") || "home";
    navigate(initialHash);
    observeReveals();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
