/* Remi Dawgs play register. Prices live in menu.js. The stand code lives in config.js. */
(function () {
  const state = {
    unlocked: false,
    entry: "",
    lockMsg: "",
    shake: false,
    tab: "register",
    category: "hotdogs",
    bannerHidden: false,
    cart: [],
    sales: [],
    kitchen: [],
    overlay: null,
  };

  const CAT_ICONS = {
    hotdogs:
      '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M4 10c0-2 2.2-3 8-3s8 1 8 3-2.2 3-8 3-8-1-8-3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 12.2c.7 2 3.2 3.6 7 3.6s6.3-1.6 7-3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7 10.8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    toppings:
      '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M12 3c1.6 2.6 1.6 4.4 0 7-1.6-2.6-1.6-4.4 0-7z" fill="currentColor"/><circle cx="7" cy="14" r="2" fill="currentColor"/><circle cx="12" cy="18" r="2" fill="currentColor"/><circle cx="17" cy="14" r="2" fill="currentColor"/></svg>',
    sodas:
      '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M8 8h8l-1 12H9L8 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8c.3-2 1.3-3.2 3-3.2h4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lemonades:
      '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><circle cx="12" cy="13" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7V4M10 4.2h4M12 10v6M9.2 13h5.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    combos:
      '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path fill="currentColor" d="M12 3.2l2.3 4.7 5.2.7-3.8 3.6.9 5.2L12 15.2 7.4 17.4l.9-5.2L4.5 8.6l5.2-.7L12 3.2z"/></svg>',
  };

  const $ = (id) => document.getElementById(id);

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function money(cents) {
    const neg = cents < 0;
    const abs = Math.abs(Math.round(cents));
    const dollars = Math.floor(abs / 100);
    const pennies = String(abs % 100).padStart(2, "0");
    return (neg ? "-$" : "$") + dollars + "." + pennies;
  }

  function toCents(dollars) {
    return Math.round(Number(dollars) * 100);
  }

  function passcode() {
    return String(REMI_CONFIG.PASSCODE);
  }

  function getCategory(id) {
    return REMI_MENU.categories.find((category) => category.id === id) || REMI_MENU.categories[0];
  }

  function getItem(id) {
    for (const category of REMI_MENU.categories) {
      const item = category.items.find((entry) => entry.id === id);
      if (item) return item;
    }
    return null;
  }

  function addonById(id) {
    return REMI_MENU.addons[id];
  }

  function sizeOf(item, sizeId) {
    if (!item.sizes) return null;
    return item.sizes.find((size) => size.id === sizeId) || item.sizes[0];
  }

  function needsFlavor(item, addonIds) {
    if (item.flavors) return true;
    return Boolean(item.flavorGroup && addonIds.includes("flavor"));
  }

  function flavorList(item) {
    const group = item.flavors || item.flavorGroup;
    return group ? REMI_MENU.flavors[group] : [];
  }

  function unitCents(item, sizeId, addonIds) {
    const size = sizeOf(item, sizeId);
    let cents = size ? toCents(size.price) : toCents(item.price);
    addonIds.forEach((id) => {
      cents += toCents(addonById(id).price);
    });
    return cents;
  }

  function lineKey(itemId, sizeId, addonIds, flavor) {
    return [itemId, sizeId || "", addonIds.slice().sort().join("+"), flavor || ""].join("|");
  }

  function cartCount() {
    return state.cart.reduce((sum, line) => sum + line.qty, 0);
  }

  function cartTotals() {
    const subtotal = state.cart.reduce((sum, line) => sum + line.unitCents * line.qty, 0);
    const tax = Math.round((subtotal * REMI_CONFIG.TAX_PERCENT) / 100);
    return { subtotal, tax, total: subtotal + tax };
  }

  function lineDetail(line) {
    const parts = [];
    if (line.sizeName) parts.push(line.sizeName);
    if (line.included.length) parts.push(line.included.join(", "));
    if (line.addons.length) parts.push(line.addons.map((addon) => addon.name).join(", "));
    if (line.flavor) parts.push(line.flavor);
    return parts.join(" · ");
  }

  function addLine(item, sizeId, addonIds, flavor) {
    const size = sizeOf(item, sizeId);
    const key = lineKey(item.id, size && size.id, addonIds, flavor);
    const existing = state.cart.find((line) => line.key === key);
    if (existing) {
      existing.qty = Math.min(20, existing.qty + 1);
      return;
    }
    state.cart.push({
      key,
      itemId: item.id,
      name: item.name,
      sizeName: size ? size.name : "",
      included: item.included ? item.included.slice() : [],
      addons: addonIds.map((id) => ({ ...addonById(id) })),
      flavor: flavor || "",
      qty: 1,
      unitCents: unitCents(item, sizeId, addonIds),
    });
  }

  function quickAdd(itemId) {
    const item = getItem(itemId);
    if (!item) return;
    const size = item.sizes ? item.sizes[0] : null;
    const flavor = item.flavors ? flavorList(item)[0] : "";
    addLine(item, size && size.id, [], flavor);
    renderCart();
  }

  function openOptions(itemId) {
    const item = getItem(itemId);
    if (!item) return;
    state.overlay = {
      type: "options",
      itemId: item.id,
      sizeId: item.sizes ? item.sizes[0].id : "",
      addonIds: [],
      flavor: item.flavors ? flavorList(item)[0] : "",
    };
    renderOverlay();
  }

  function tenderCents(buffer) {
    if (!buffer || buffer === ".") return 0;
    const amount = Number(buffer);
    if (!Number.isFinite(amount) || amount < 0) return 0;
    return Math.round(amount * 100);
  }

  function completeSale(payment, tender) {
    const totals = cartTotals();
    const sale = {
      id: "s" + Date.now(),
      at: new Date().toISOString(),
      payment,
      lines: state.cart.map((line) => ({
        ...line,
        addons: line.addons.map((addon) => ({ ...addon })),
        included: line.included.slice(),
      })),
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      tendered: payment === "cash" ? tender : null,
      change: payment === "cash" ? tender - totals.total : null,
    };
    state.sales.push(sale);
    state.kitchen.push(sale);
    state.cart = [];
    state.overlay = { type: "success", saleId: sale.id };
    renderCart();
    renderOverlay();
    if (state.tab !== "register") renderTab();
  }

  function renderLock() {
    const length = Math.max(passcode().length, 1);
    const dots = $("dots");
    dots.classList.toggle("shake", state.shake);
    dots.innerHTML = Array.from({ length }, (_, index) => {
      const filled = index < state.entry.length ? " filled" : "";
      return `<span class="dot${filled}"></span>`;
    }).join("");
    $("lock-msg").textContent = state.lockMsg;
    if (state.shake) {
      window.setTimeout(() => {
        state.shake = false;
        dots.classList.remove("shake");
      }, 450);
    }
  }

  function enterDigit(digit) {
    const code = passcode();
    if (state.entry.length >= code.length) return;
    state.entry += digit;
    state.lockMsg = "";
    if (state.entry.length === code.length) {
      if (state.entry === code) {
        unlock();
        return;
      }
      state.entry = "";
      state.lockMsg = "Try again, Hollis!";
      state.shake = true;
    }
    renderLock();
  }

  function unlock() {
    state.unlocked = true;
    state.entry = "";
    state.lockMsg = "";
    $("lock").hidden = true;
    const shell = $("shell");
    shell.hidden = false;
    shell.inert = false;
    shell.dataset.screen = "register";
    renderCats();
    renderTab();
    renderCart();
  }

  function lockRegister() {
    state.unlocked = false;
    state.overlay = null;
    state.tab = "register";
    $("overlay").hidden = true;
    $("shell").hidden = true;
    $("shell").inert = true;
    $("lock").hidden = false;
    renderLock();
  }

  function renderCats() {
    $("cats").innerHTML = REMI_MENU.categories.map((category) => {
      const active = category.id === state.category ? " active" : "";
      const pressed = category.id === state.category ? "true" : "false";
      return `<button type="button" class="cat${active}" data-action="category" data-category="${esc(category.id)}" data-testid="cat-${esc(category.id)}" aria-pressed="${pressed}">${CAT_ICONS[category.id] || ""}${esc(category.name)}</button>`;
    }).join("");
  }

  function priceLabel(item) {
    if (item.sizes) {
      const low = Math.min(...item.sizes.map((size) => size.price));
      return "Starts at " + money(toCents(low));
    }
    return money(toCents(item.price));
  }

  function sizeHint(item) {
    if (item.sizes) {
      return item.sizes.map((size) => size.name + " " + money(toCents(size.price))).join(" · ");
    }
    return "";
  }

  function renderMenu() {
    const category = getCategory(state.category);
    const cards = category.items.map((item) => {
      const quick = item.sizes ? "Add " + item.sizes[0].name : "Add";
      const hint = sizeHint(item);
      return `<article class="card" data-testid="item-${esc(item.id)}">
        <div class="card-top">
          <h3>${esc(item.name)}</h3>
          <span class="badge">SAMPLE</span>
        </div>
        <p class="blurb">SAMPLE PRICE. ${esc(item.blurb)}</p>
        <p class="price">${esc(priceLabel(item))}</p>
        ${hint ? `<p class="size-hint">${esc(hint)}</p>` : ""}
        <div class="card-actions">
          <button type="button" class="add-btn" data-action="quick-add" data-item="${esc(item.id)}" data-testid="add-${esc(item.id)}">${esc(quick)}</button>
          <button type="button" class="opt-btn" data-action="open-options" data-item="${esc(item.id)}" data-testid="options-${esc(item.id)}">Options</button>
        </div>
      </article>`;
    }).join("");
    $("panel").innerHTML = `<div class="menu-head">${CAT_ICONS[category.id] || ""}<h2>${esc(category.name)}</h2></div>
      <div class="menu-scroll"><div class="grid">${cards}</div></div>`;
  }

  function renderCart() {
    const el = $("cart");
    const previous = el.querySelector(".cart-lines");
    const scrollTop = previous ? previous.scrollTop : 0;
    const totals = cartTotals();
    const count = cartCount();
    const ready = count > 0;
    let lines;
    if (!count) {
      lines = `<div class="cart-lines empty">
        <svg class="empty-paw" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="42" rx="12" ry="10" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="14" cy="28" rx="6" ry="8" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="26" cy="16" rx="5.5" ry="7.5" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="40" cy="16" rx="5.5" ry="7.5" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="50" cy="28" rx="6" ry="8" fill="none" stroke="currentColor" stroke-width="3"/></svg>
        <p class="empty-title">The cart is empty</p>
        <p>Tap Add on a dawg, drink, or combo.</p>
      </div>`;
    } else {
      const rows = state.cart.map((line) => {
        const detail = lineDetail(line);
        const each = line.qty > 1 ? `<span>${line.qty} × ${money(line.unitCents)}</span>` : "";
        return `<div class="line" data-testid="cart-line">
          <div>
            <div class="line-name">${esc(line.name)}</div>
            ${detail ? `<div class="line-detail">${esc(detail)}</div>` : ""}
          </div>
          <div class="line-price">${money(line.unitCents * line.qty)}${each}</div>
          <div class="line-controls">
            <div class="qty">
              <button type="button" data-action="qty" data-dir="-1" data-key="${esc(line.key)}" aria-label="Fewer ${esc(line.name)}">−</button>
              <span>${line.qty}</span>
              <button type="button" data-action="qty" data-dir="1" data-key="${esc(line.key)}" aria-label="More ${esc(line.name)}">+</button>
            </div>
            <button type="button" class="remove-line" data-action="remove-line" data-key="${esc(line.key)}">Remove</button>
          </div>
        </div>`;
      }).join("");
      lines = `<div class="cart-lines">${rows}</div>`;
    }
    el.innerHTML = `<div class="cart-head"><h2>Cart</h2><span class="cart-count">${count} ${count === 1 ? "item" : "items"}</span></div>
      ${lines}
      <div class="summary">
        <div class="sum-row"><span>Subtotal</span><span data-testid="subtotal">${money(totals.subtotal)}</span></div>
        <div class="sum-row"><span>Tax (${esc(REMI_CONFIG.TAX_PERCENT)}%)</span><span data-testid="tax">${money(totals.tax)}</span></div>
        <div class="sum-row total"><span>Total</span><span data-testid="total">${money(totals.total)}</span></div>
      </div>
      <button type="button" class="checkout${ready ? " ready" : ""}" data-action="checkout" data-testid="checkout" ${ready ? "" : "disabled"}>
        <span class="paw-inline" aria-hidden="true"></span> Checkout
      </button>`;
    const next = el.querySelector(".cart-lines");
    if (next) next.scrollTop = scrollTop;
  }

  function saleWhen(iso) {
    return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function salesSummary() {
    const cash = state.sales.filter((sale) => sale.payment === "cash");
    const card = state.sales.filter((sale) => sale.payment === "card");
    const sum = (rows) => rows.reduce((total, sale) => total + sale.total, 0);
    return {
      cash: sum(cash),
      card: sum(card),
      all: sum(state.sales),
      cashCount: cash.length,
      cardCount: card.length,
    };
  }

  function renderSales() {
    const summary = salesSummary();
    const rows = state.sales.length
      ? state.sales.slice().reverse().map((sale) => {
          const items = sale.lines.map((line) => `${line.qty} ${line.name}`).join(", ");
          return `<article class="sale" data-testid="sale-row">
            <div class="sale-top">
              <span>${esc(saleWhen(sale.at))}</span>
              <span class="pay-pill ${sale.payment}">${sale.payment === "cash" ? "CASH" : "CARD"}</span>
            </div>
            <p class="sale-meta">${esc(items)}</p>
            <div class="sale-top"><span>Total</span><span>${money(sale.total)}</span></div>
          </article>`;
        }).join("")
      : `<div class="empty-block" data-testid="sales-empty">No sales yet. Go sell a dawg!</div>`;
    $("panel").innerHTML = `<div class="menu-head"><h2>Today's sales</h2></div>
      <div class="menu-scroll">
        <div class="stat-row">
          <div class="stat cash"><p>Cash</p><strong data-testid="sales-cash">${money(summary.cash)}</strong><em>${summary.cashCount} ${summary.cashCount === 1 ? "sale" : "sales"}</em></div>
          <div class="stat card"><p>Card</p><strong data-testid="sales-card">${money(summary.card)}</strong><em>${summary.cardCount} ${summary.cardCount === 1 ? "sale" : "sales"}</em></div>
          <div class="stat all"><p>All sales</p><strong data-testid="sales-all">${money(summary.all)}</strong><em>this play session</em></div>
        </div>
        ${rows}
      </div>`;
  }

  function renderKitchen() {
    const tickets = state.kitchen.length
      ? state.kitchen.slice().reverse().map((sale) => {
          const items = sale.lines.map((line) => `<li>${line.qty} × ${esc(line.name)}${lineDetail(line) ? " · " + esc(lineDetail(line)) : ""}</li>`).join("");
          return `<article class="ticket">
            <div class="ticket-top"><span>Order on the grill</span><span>${esc(saleWhen(sale.at))}</span></div>
            <ul>${items}</ul>
            <button type="button" class="ready-btn" data-action="kitchen-ready" data-id="${esc(sale.id)}">Ready!</button>
          </article>`;
        }).join("")
      : `<div class="empty-block">The grill is quiet. Sell a dawg and it shows up here.</div>`;
    $("panel").innerHTML = `<div class="menu-head"><h2>Kitchen</h2></div><div class="menu-scroll">${tickets}</div>`;
  }

  function renderSettings() {
    const bannerButton = state.bannerHidden
      ? `<button type="button" class="text-btn" data-action="show-banner">Show the sample banner</button>`
      : `<button type="button" class="text-btn" data-action="hide-banner">Hide the sample banner</button>`;
    $("panel").innerHTML = `<div class="menu-head"><h2>Settings</h2></div>
      <div class="menu-scroll">
        <article class="setting-card">
          <h3>Hollis's play register</h3>
          <p>This is a pretend stand for ${esc(REMI_CONFIG.KID_NAME)} and King. Sample prices are not a real menu.</p>
        </article>
        <article class="setting-card">
          <h3>Sample menu</h3>
          <p>Prices live in <code>js/menu.js</code>. King can change them there. Every card stays marked SAMPLE until that file says otherwise.</p>
        </article>
        <article class="setting-card">
          <h3>Stand code</h3>
          <p>The launch keypad checks <code>PASSCODE</code> in <code>js/config.js</code>. Tax is ${esc(REMI_CONFIG.TAX_PERCENT)}%, from <code>TAX_PERCENT</code> in that same file.</p>
          <div class="setting-actions">
            <button type="button" class="lock-btn" data-action="lock" data-testid="lock-register">Lock the register</button>
            ${bannerButton}
          </div>
        </article>
      </div>`;
  }

  function renderTab() {
    document.querySelectorAll(".tab").forEach((tab) => {
      const on = tab.dataset.tab === state.tab;
      tab.classList.toggle("active", on);
      tab.setAttribute("aria-current", on ? "page" : "false");
    });
    $("workspace").classList.toggle("single", state.tab !== "register");
    $("shell").dataset.screen = state.tab;
    if (state.tab === "register") renderMenu();
    else if (state.tab === "sales") renderSales();
    else if (state.tab === "kitchen") renderKitchen();
    else renderSettings();
  }

  function setBanner(hidden) {
    state.bannerHidden = hidden;
    $("banner").hidden = hidden;
    if (state.tab === "settings") renderSettings();
  }

  function optionsPrice(overlay) {
    const item = getItem(overlay.itemId);
    return unitCents(item, overlay.sizeId, overlay.addonIds);
  }

  function renderOverlay() {
    const root = $("overlay");
    if (!state.overlay) {
      root.hidden = true;
      root.innerHTML = "";
      root.className = "overlay";
      return;
    }
    const sheet = root.querySelector(".sheet, .success-card");
    const scrollTop = sheet ? sheet.scrollTop : 0;
    root.hidden = false;
    root.className = "overlay overlay-" + state.overlay.type;
    root.innerHTML = overlayHTML(state.overlay);
    const next = root.querySelector(".sheet, .success-card");
    if (next) next.scrollTop = scrollTop;
  }

  function overlayHTML(overlay) {
    if (overlay.type === "options") return optionsHTML(overlay);
    if (overlay.type === "pay") return payHTML();
    if (overlay.type === "cash") return cashHTML(overlay);
    if (overlay.type === "card") return cardHTML();
    if (overlay.type === "success") return successHTML(overlay);
    return "";
  }

  function optionsHTML(overlay) {
    const item = getItem(overlay.itemId);
    const sizes = item.sizes || [];
    const addons = (item.addonIds || []).map(addonById);
    const flavorsOn = needsFlavor(item, overlay.addonIds);
    const flavors = flavorsOn ? flavorList(item) : [];
    const sizePicks = sizes.map((size) => {
      const on = size.id === (overlay.sizeId || sizes[0].id) ? " on" : "";
      return `<button type="button" class="pick${on}" data-action="size" data-size="${esc(size.id)}" data-testid="size-${esc(size.id)}">${esc(size.name)}<small>${money(toCents(size.price))}</small></button>`;
    }).join("");
    const addonPicks = addons.map((addon) => {
      const on = overlay.addonIds.includes(addon.id) ? " on" : "";
      const price = addon.price ? money(toCents(addon.price)) : "Free";
      return `<button type="button" class="pick${on}" data-action="toggle-addon" data-addon="${esc(addon.id)}" data-testid="addon-${esc(addon.id)}">${esc(addon.name)}<small>${price}</small></button>`;
    }).join("");
    const flavorPicks = flavors.map((flavor) => {
      const on = overlay.flavor === flavor ? " on" : "";
      return `<button type="button" class="pick${on}" data-action="flavor" data-flavor="${esc(flavor)}" data-testid="flavor-${esc(flavor)}">${esc(flavor)}</button>`;
    }).join("");
    const included = item.included && item.included.length
      ? `<p class="included-note">Already on it: ${esc(item.included.join(", "))}</p>`
      : "";
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(item.name)}">
      <div class="sheet-head">
        <h2>${esc(item.name)}</h2>
        <button type="button" class="sheet-close" data-action="close-overlay">Close</button>
      </div>
      <p class="blurb">SAMPLE PRICE. ${esc(item.blurb)}</p>
      ${sizes.length ? `<p class="pick-label">Size</p><div class="picks">${sizePicks}</div>` : ""}
      ${included}
      ${addons.length ? `<p class="pick-label">Add-ons</p><div class="picks">${addonPicks}</div>` : ""}
      ${flavors.length ? `<p class="pick-label">Flavor</p><div class="picks">${flavorPicks}</div>` : ""}
      <button type="button" class="confirm-add" data-action="confirm-add" data-testid="confirm-add">Add to cart · <span data-testid="options-price">${money(optionsPrice(overlay))}</span></button>
    </div>`;
  }

  function payHTML() {
    const totals = cartTotals();
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="How are they paying">
      <div class="sheet-head">
        <h2>How are they paying?</h2>
        <button type="button" class="sheet-close" data-action="close-overlay">Close</button>
      </div>
      <p class="due-line">Total due<strong data-testid="pay-total">${money(totals.total)}</strong></p>
      <div class="pay-choices">
        <button type="button" class="choice" data-action="pay-cash" data-testid="pay-cash">Cash</button>
        <button type="button" class="choice card" data-action="pay-card" data-testid="pay-card">Card</button>
      </div>
    </div>`;
  }

  function cashHTML(overlay) {
    const totals = cartTotals();
    const tender = tenderCents(overlay.buffer);
    const remaining = totals.total - tender;
    let panelClass = "is-wait";
    let label = "CHANGE DUE";
    let amount = "—";
    let hint = "Tap the bills they handed you.";
    let testAmount = "";
    if (tender > 0 && remaining > 0) {
      panelClass = "is-short";
      label = "STILL NEED";
      amount = money(remaining);
      hint = "Not enough yet.";
      testAmount = ` data-testid="still-need"`;
    } else if (tender >= totals.total && totals.total >= 0 && tender > 0) {
      panelClass = "is-due";
      label = "CHANGE DUE";
      amount = money(tender - totals.total);
      hint = "Count this back.";
      testAmount = ` data-testid="change-due"`;
    } else if (totals.total === 0 && tender === 0) {
      panelClass = "is-due";
      amount = money(0);
      testAmount = ` data-testid="change-due"`;
    }
    const canTake = tender >= totals.total && cartCount() > 0;
    const digit = (n) => `<button type="button" class="key-sm" data-action="cash-digit" data-digit="${n}">${n}</button>`;
    return `<div class="sheet sheet-wide" role="dialog" aria-modal="true" aria-label="Cash">
      <div class="sheet-head">
        <h2>Cash</h2>
        <button type="button" class="back-btn" data-action="back-pay">Back</button>
      </div>
      <div class="cash-grid">
        <div>
          <p class="due-line">Total due<strong>${money(totals.total)}</strong></p>
          <p class="tender-label">They handed you</p>
          <p class="tender-amount" data-testid="tendered">${money(tender)}</p>
          <div class="change-panel ${panelClass}" data-testid="change-panel">
            <div class="change-label">${label}</div>
            <div class="change-amount"${testAmount}>${amount}</div>
            <div class="change-hint">${hint}</div>
          </div>
        </div>
        <div>
          <div class="quick-row">
            <button type="button" class="bill" data-action="quick-bill" data-amount="1" data-testid="quick-1">$1</button>
            <button type="button" class="bill" data-action="quick-bill" data-amount="5" data-testid="quick-5">$5</button>
            <button type="button" class="bill" data-action="quick-bill" data-amount="10" data-testid="quick-10">$10</button>
            <button type="button" class="bill" data-action="quick-bill" data-amount="20" data-testid="quick-20">$20</button>
            <button type="button" class="bill exact" data-action="cash-exact" data-testid="quick-exact">Exact</button>
          </div>
          <div class="cash-pad" data-testid="cash-pad">
            ${digit(1)}${digit(2)}${digit(3)}
            ${digit(4)}${digit(5)}${digit(6)}
            ${digit(7)}${digit(8)}${digit(9)}
            <button type="button" class="key-sm action" data-action="cash-decimal">.</button>
            ${digit(0)}
            <button type="button" class="key-sm action" data-action="cash-back" aria-label="Backspace"><svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path fill="currentColor" d="M8 5h11.2A1.8 1.8 0 0 1 21 6.8v10.4a1.8 1.8 0 0 1-1.8 1.8H8l-5.5-7L8 5zm2.4 3.1 1.3 1.3L13.8 7.3l1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1-2.1-2.1 1.4-1.4z"/></svg></button>
          </div>
        </div>
      </div>
      <button type="button" class="take" data-action="take-cash" data-testid="take-cash" ${canTake ? "" : "disabled"}>Take the cash</button>
    </div>`;
  }

  function cardHTML() {
    const totals = cartTotals();
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="Card">
      <div class="sheet-head">
        <h2>Card</h2>
        <button type="button" class="back-btn" data-action="back-pay">Back</button>
      </div>
      <p class="blurb">The card reader is the other device. Tap the button when that payment goes through.</p>
      <p class="due-line">Total due<strong>${money(totals.total)}</strong></p>
      <button type="button" class="take" data-action="take-card" data-testid="take-card">Paid with card</button>
    </div>`;
  }

  function pawFloat(left, top, rot, delay, color) {
    return `<svg class="paw-float" style="left:${left};top:${top};--rot:${rot};animation-delay:${delay};color:${color}" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="42" rx="12" ry="10" fill="currentColor"/><ellipse cx="14" cy="28" rx="6" ry="8" fill="currentColor"/><ellipse cx="26" cy="16" rx="5.5" ry="7.5" fill="currentColor"/><ellipse cx="40" cy="16" rx="5.5" ry="7.5" fill="currentColor"/><ellipse cx="50" cy="28" rx="6" ry="8" fill="currentColor"/></svg>`;
  }

  function successHTML(overlay) {
    const sale = state.sales.find((entry) => entry.id === overlay.saleId) || state.sales[state.sales.length - 1];
    const orderNumber = state.sales.indexOf(sale) + 1;
    const change = sale && sale.payment === "cash"
      ? `<div class="success-change"><span>CHANGE DUE</span><strong data-testid="success-change">${money(sale.change)}</strong></div>`
      : `<p class="recap">Paid with card on the other device.</p>`;
    const paws = [
      pawFloat("6%", "12%", "-18deg", "0s", "#1f7eae"),
      pawFloat("18%", "70%", "12deg", ".08s", "#e23b3b"),
      pawFloat("78%", "16%", "20deg", ".12s", "#e0a010"),
      pawFloat("86%", "62%", "-12deg", ".05s", "#1f7eae"),
      pawFloat("48%", "8%", "8deg", ".16s", "#111"),
      pawFloat("8%", "40%", "16deg", ".1s", "#f0b429"),
      pawFloat("88%", "38%", "-8deg", ".18s", "#e23b3b"),
    ].join("");
    return `${paws}<div class="success-card" data-testid="success-screen">
      <img src="icons/logo.png" alt="">
      <h2>Thanks for helping shelter pups!</h2>
      <p class="recap">Order ${orderNumber} · ${money(sale ? sale.total : 0)} · ${sale && sale.payment === "cash" ? "Cash" : "Card"}</p>
      ${change}
      <button type="button" class="take" data-action="next-customer" data-testid="next-customer">Next customer</button>
    </div>`;
  }

  function setCashBuffer(next) {
    if (tenderCents(next) > 50000) return;
    state.overlay.buffer = next;
    renderOverlay();
  }

  function cashDigit(digit) {
    let buffer = state.overlay.buffer || "";
    if (/^\d+\.\d{2}$/.test(buffer)) buffer = "";
    if (buffer.includes(".")) {
      if (buffer.split(".")[1].length >= 2) return;
    } else if (buffer.length >= 3) {
      return;
    }
    if (buffer === "0") buffer = "";
    setCashBuffer(buffer + digit);
  }

  function quickBill(amount) {
    const next = tenderCents(state.overlay.buffer) + Math.round(Number(amount) * 100);
    setCashBuffer((Math.min(next, 50000) / 100).toFixed(2));
  }

  function confirmOptions() {
    const overlay = state.overlay;
    const item = getItem(overlay.itemId);
    let flavor = overlay.flavor;
    if (needsFlavor(item, overlay.addonIds)) {
      if (!flavor) flavor = flavorList(item)[0];
    } else {
      flavor = "";
    }
    addLine(item, overlay.sizeId, overlay.addonIds.slice(), flavor);
    state.overlay = null;
    renderOverlay();
    renderCart();
  }

  function onAction(action, el) {
    switch (action) {
      case "passcode-digit":
        enterDigit(el.dataset.digit);
        break;
      case "passcode-clear":
        state.entry = "";
        state.lockMsg = "";
        renderLock();
        break;
      case "passcode-back":
        state.entry = state.entry.slice(0, -1);
        state.lockMsg = "";
        renderLock();
        break;
      case "tab":
        state.tab = el.dataset.tab;
        renderTab();
        break;
      case "category":
        state.category = el.dataset.category;
        renderCats();
        renderMenu();
        break;
      case "quick-add":
        quickAdd(el.dataset.item);
        break;
      case "open-options":
        openOptions(el.dataset.item);
        break;
      case "hide-banner":
        setBanner(true);
        break;
      case "show-banner":
        setBanner(false);
        break;
      case "size":
        state.overlay.sizeId = el.dataset.size;
        renderOverlay();
        break;
      case "toggle-addon": {
        const id = el.dataset.addon;
        const ids = state.overlay.addonIds;
        const index = ids.indexOf(id);
        if (index >= 0) ids.splice(index, 1);
        else ids.push(id);
        const item = getItem(state.overlay.itemId);
        if (needsFlavor(item, ids) && !state.overlay.flavor) {
          state.overlay.flavor = flavorList(item)[0];
        }
        if (!needsFlavor(item, ids)) state.overlay.flavor = item.flavors ? flavorList(item)[0] : "";
        renderOverlay();
        break;
      }
      case "flavor":
        state.overlay.flavor = el.dataset.flavor;
        renderOverlay();
        break;
      case "confirm-add":
        confirmOptions();
        break;
      case "close-overlay":
        state.overlay = null;
        renderOverlay();
        break;
      case "qty": {
        const line = state.cart.find((entry) => entry.key === el.dataset.key);
        if (!line) return;
        const next = line.qty + Number(el.dataset.dir);
        if (next < 1 || next > 20) return;
        line.qty = next;
        renderCart();
        break;
      }
      case "remove-line":
        state.cart = state.cart.filter((line) => line.key !== el.dataset.key);
        renderCart();
        break;
      case "checkout":
        if (!cartCount()) return;
        state.overlay = { type: "pay" };
        renderOverlay();
        break;
      case "pay-cash":
        state.overlay = { type: "cash", buffer: "" };
        renderOverlay();
        break;
      case "pay-card":
        state.overlay = { type: "card" };
        renderOverlay();
        break;
      case "back-pay":
        state.overlay = { type: "pay" };
        renderOverlay();
        break;
      case "cash-digit":
        cashDigit(el.dataset.digit);
        break;
      case "cash-decimal": {
        let buffer = state.overlay.buffer || "";
        if (/^\d+\.\d{2}$/.test(buffer)) buffer = "0";
        if (buffer.includes(".")) return;
        setCashBuffer((buffer || "0") + ".");
        break;
      }
      case "cash-back":
        state.overlay.buffer = (state.overlay.buffer || "").slice(0, -1);
        renderOverlay();
        break;
      case "quick-bill":
        quickBill(el.dataset.amount);
        break;
      case "cash-exact":
        setCashBuffer((cartTotals().total / 100).toFixed(2));
        break;
      case "take-cash": {
        const tender = tenderCents(state.overlay.buffer);
        if (tender < cartTotals().total) return;
        completeSale("cash", tender);
        break;
      }
      case "take-card":
        completeSale("card", null);
        break;
      case "next-customer":
        state.overlay = null;
        state.tab = "register";
        renderOverlay();
        renderTab();
        break;
      case "kitchen-ready":
        state.kitchen = state.kitchen.filter((sale) => sale.id !== el.dataset.id);
        renderKitchen();
        break;
      case "lock":
        lockRegister();
        break;
      default:
        break;
    }
  }

  document.body.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    onAction(button.dataset.action, button);
  });

  document.addEventListener("keydown", (event) => {
    if (!state.unlocked) {
      if (/^\d$/.test(event.key)) enterDigit(event.key);
      else if (event.key === "Backspace") onAction("passcode-back", document.body);
      else if (event.key === "Escape") onAction("passcode-clear", document.body);
      return;
    }
    if (!state.overlay) return;
    if (event.key === "Escape") {
      if (state.overlay.type === "success") onAction("next-customer", document.body);
      else if (state.overlay.type === "cash" || state.overlay.type === "card") onAction("back-pay", document.body);
      else onAction("close-overlay", document.body);
    } else if (state.overlay.type === "cash" && /^\d$/.test(event.key)) {
      cashDigit(event.key);
    } else if (state.overlay.type === "cash" && event.key === "Backspace") {
      onAction("cash-back", document.body);
    } else if (state.overlay.type === "cash" && event.key === ".") {
      onAction("cash-decimal", document.body);
    }
  });

  renderLock();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
