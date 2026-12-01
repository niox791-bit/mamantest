/* Script commun à toutes les pages */

const euro = (n) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const byId = (id) => PRODUCTS.find((p) => p.id === id);
const level = (n) => LEVELS.find((l) => l.n === n);

/* ---------- Panier (stocké dans le navigateur) ---------- */
const Cart = {
  read() { try { return JSON.parse(localStorage.getItem("cart") || "{}"); } catch { return {}; } },
  write(c) { try { localStorage.setItem("cart", JSON.stringify(c)); } catch {} },
  add(id) {
    const p = byId(id); if (!p || p.stock <= 0) return false;
    const c = this.read(); c[id] = Math.min((c[id] || 0) + 1, p.stock); this.write(c); return true;
  },
  set(id, qty) {
    const c = this.read(); const p = byId(id);
    if (qty <= 0) delete c[id]; else c[id] = Math.min(qty, p ? p.stock : qty);
    this.write(c);
  },
  clear() { this.write({}); },
  count() { return Object.values(this.read()).reduce((a, b) => a + b, 0); },
  total() { return Object.entries(this.read()).reduce((s, [id, q]) => s + (byId(id)?.price || 0) * q, 0); }
};

/* ---------- En-tête et pied de page partagés ---------- */
const NAV = [
  ["index.html", "Accueil"],
  ["catalogue.html", "Catalogue"],
  ["paiement.html", "Paiement"],
  ["a-propos.html", "La boutique"],
  ["contact.html", "Contact"]
];

function renderChrome() {
  const here = document.body.dataset.page;
  const header = document.getElementById("site-header");
  if (header) {
    header.innerHTML = `
      <div class="pattern-band" aria-hidden="true"></div>
      <div class="site-header">
        <div class="container header-inner">
          <a href="index.html" class="logo"><span class="logo-mark" aria-hidden="true">◆</span><span>Tous les mains <em>exotiques</em></span></a>
          <button class="menu-toggle" aria-label="Ouvrir le menu" aria-expanded="false">☰</button>
          <nav class="main-nav" id="main-nav">
            ${NAV.map(([href, label]) => `<a href="${href}" ${here === href ? 'class="current"' : ""}>${label}</a>`).join("")}
            <a href="panier.html" class="btn btn-small cart-link">🛒 Panier <span class="cart-count" id="cart-count">0</span></a>
          </nav>
        </div>
      </div>`;
    const toggle = header.querySelector(".menu-toggle");
    const nav = header.querySelector("#main-nav");
    toggle.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", nav.classList.toggle("open"));
    });
  }
  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <div class="pattern-band" aria-hidden="true"></div>
        <div class="container footer-grid">
          <div><strong>Tous les mains exotiques</strong><p>Les saveurs d'Afrique et d'ailleurs.</p></div>
          <div>${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join("")}</div>
          <div><p>© ${new Date().getFullYear()} Tous les mains exotiques</p></div>
        </div>
      </footer>`;
  }
  updateCartCount();
}

function updateCartCount() {
  const el = document.getElementById("cart-count");
  if (el) el.textContent = Cart.count();
}

function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 1800);
}

/* ---------- Carte produit ---------- */
function stockInfo(p) {
  if (p.stock <= 0) return { cls: "out", txt: "Rupture de stock" };
  if (p.stock <= 5) return { cls: "low", txt: `Plus que ${p.stock} en stock` };
  return { cls: "ok", txt: `${p.stock} en stock` };
}

function productCard(p) {
  const lv = level(p.level), st = stockInfo(p);
  const media = p.img
    ? `<img src="${p.img}" alt="${p.name}" loading="lazy">`
    : `<span class="emoji" role="img" aria-label="Illustration ${p.name}">${p.emoji}</span>`;
  return `
    <article class="product" style="--lv:${lv.color}">
      <div class="product-media">
        ${media}
        <span class="level-badge">Niveau ${lv.n} · ${lv.name}</span>
      </div>
      <div class="product-body">
        <p class="product-cat">${CATEGORIES[p.cat]}</p>
        <h3>${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
        <div class="product-meta">
          <span class="price">${euro(p.price)} <small>/ ${p.unit}</small></span>
          <span class="stock ${st.cls}">${st.txt}</span>
        </div>
        <button class="btn btn-small add-btn" data-id="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>${p.stock <= 0 ? "Indisponible" : "Ajouter au panier"}</button>
      </div>
    </article>`;
}

function bindAddButtons(root) {
  root.querySelectorAll(".add-btn").forEach((b) =>
    b.addEventListener("click", () => {
      if (Cart.add(b.dataset.id)) { updateCartCount(); toast(`${byId(b.dataset.id).name} ajouté au panier`); }
    })
  );
}

/* ---------- Accueil ---------- */
function initHome() {
  const lv = document.getElementById("levels-grid");
  if (lv) lv.innerHTML = LEVELS.map((l) => `
    <a class="level-card reveal" href="catalogue.html?niveau=${l.n}" style="--lv:${l.color}">
      <span class="level-num">${l.n}</span><h3>${l.name}</h3><p>${l.desc}</p>
      <span class="level-count">${PRODUCTS.filter((p) => p.level === l.n).length} produits</span>
    </a>`).join("");

  const fe = document.getElementById("featured-grid");
  if (fe) { fe.innerHTML = PRODUCTS.filter((p) => p.featured).slice(0, 4).map(productCard).join(""); bindAddButtons(fe); }

  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set("stat-products", PRODUCTS.length);
  set("stat-cats", Object.keys(CATEGORIES).length);
  set("stat-stock", PRODUCTS.reduce((s, p) => s + p.stock, 0));
  const prices = PRODUCTS.map((p) => p.price);
  set("stat-from", euro(Math.min(...prices)));
}

/* ---------- Catalogue ---------- */
function initCatalogue() {
  const grid = document.getElementById("catalogue-grid"); if (!grid) return;
  const q = document.getElementById("q"), cat = document.getElementById("cat"),
        lvl = document.getElementById("lvl"), sort = document.getElementById("sort"),
        count = document.getElementById("result-count");

  cat.innerHTML = `<option value="">Toutes les catégories</option>` +
    Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  lvl.innerHTML = `<option value="">Tous les niveaux</option>` +
    LEVELS.map((l) => `<option value="${l.n}">Niveau ${l.n} · ${l.name}</option>`).join("");

  const params = new URLSearchParams(location.search);
  if (params.get("niveau")) lvl.value = params.get("niveau");
  if (params.get("cat")) cat.value = params.get("cat");

  function render() {
    const term = q.value.trim().toLowerCase();
    let list = PRODUCTS.filter((p) =>
      (!cat.value || p.cat === cat.value) &&
      (!lvl.value || p.level === Number(lvl.value)) &&
      (!term || (p.name + " " + p.desc).toLowerCase().includes(term)));
    const s = sort.value;
    if (s === "prix-asc") list.sort((a, b) => a.price - b.price);
    if (s === "prix-desc") list.sort((a, b) => b.price - a.price);
    if (s === "exo-asc") list.sort((a, b) => a.level - b.level);
    if (s === "exo-desc") list.sort((a, b) => b.level - a.level);
    if (s === "nom") list.sort((a, b) => a.name.localeCompare(b.name, "fr"));
    count.textContent = `${list.length} produit${list.length > 1 ? "s" : ""} sur ${PRODUCTS.length}`;
    grid.innerHTML = list.length ? list.map(productCard).join("") : `<p class="empty">Aucun produit ne correspond à votre recherche.</p>`;
    bindAddButtons(grid);
  }
  [q, cat, lvl, sort].forEach((el) => el.addEventListener("input", render));
  render();
}

/* ---------- Panier ---------- */
function initCart() {
  const root = document.getElementById("cart-root"); if (!root) return;
  function render() {
    const c = Cart.read(), ids = Object.keys(c).filter(byId);
    if (!ids.length) {
      root.innerHTML = `<div class="empty-cart"><p>Votre panier est vide.</p><a class="btn" href="catalogue.html">Voir le catalogue</a></div>`;
      updateCartCount(); return;
    }
    root.innerHTML = `
      <div class="cart-list">
        ${ids.map((id) => { const p = byId(id), q = c[id]; return `
          <div class="cart-row" style="--lv:${level(p.level).color}">
            <div class="cart-thumb">${p.emoji}</div>
            <div class="cart-info"><strong>${p.name}</strong><span>${euro(p.price)} / ${p.unit}</span></div>
            <div class="qty">
              <button data-act="dec" data-id="${id}" aria-label="Retirer un">−</button>
              <span>${q}</span>
              <button data-act="inc" data-id="${id}" aria-label="Ajouter un" ${q >= p.stock ? "disabled" : ""}>+</button>
            </div>
            <div class="cart-line">${euro(p.price * q)}</div>
            <button class="remove" data-act="del" data-id="${id}" aria-label="Supprimer">✕</button>
          </div>`; }).join("")}
      </div>
      <div class="cart-summary">
        <p class="cart-total">Total : <strong>${euro(Cart.total())}</strong></p>
        <label>Votre nom <input type="text" id="cart-name" placeholder="Pour retirer ou recevoir la commande"></label>
        <button class="btn" id="order-btn">Envoyer la commande sur WhatsApp</button>
        <button class="btn btn-ghost" id="clear-btn">Vider le panier</button>
        <p class="hint">Aucun paiement en ligne : le règlement se fait selon les <a href="paiement.html">moyens de paiement</a> de la boutique.</p>
      </div>`;
    updateCartCount();
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const c = Cart.read();
    if (b.dataset.act === "inc") Cart.set(b.dataset.id, (c[b.dataset.id] || 0) + 1);
    if (b.dataset.act === "dec") Cart.set(b.dataset.id, (c[b.dataset.id] || 0) - 1);
    if (b.dataset.act === "del") Cart.set(b.dataset.id, 0);
    if (b.id === "clear-btn") Cart.clear();
    if (b.id === "order-btn") {
      const name = document.getElementById("cart-name").value.trim();
      const lines = Object.entries(Cart.read()).filter(([id]) => byId(id))
        .map(([id, q]) => `- ${q} × ${byId(id).name} (${euro(byId(id).price * q)})`);
      const msg = `Bonjour, je souhaite commander${name ? " (" + name + ")" : ""} :\n${lines.join("\n")}\nTotal : ${euro(Cart.total())}`;
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      return;
    }
    render();
  });
  render();
}

/* ---------- Paiement ---------- */
function initPayment() {
  const g = document.getElementById("payment-grid"); if (!g) return;
  g.innerHTML = PAYMENTS.map((m) => `
    <article class="pay-card ${m.active ? "" : "inactive"} reveal">
      <div class="icon">${m.icon}</div><h3>${m.name}</h3><p>${m.detail}</p>
      <span class="pay-tag">${m.active ? "Accepté" : "Bientôt"}</span>
    </article>`).join("");
}

/* ---------- Contact ---------- */
function initContact() {
  const form = document.getElementById("contact-form"); if (!form) return;
  const status = form.querySelector(".form-status");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nom = form.elements.nom.value.trim(), message = form.elements.message.value.trim();
    if (!nom || !message) { status.className = "form-status error"; status.textContent = "Merci d'indiquer votre nom et votre message."; return; }
    status.className = "form-status ok"; status.textContent = "Ouverture de WhatsApp…";
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Bonjour, je suis " + nom + ". " + message)}`, "_blank", "noopener");
  });
}

/* ---------- Galerie « photos illustratives » ---------- */
function initGallery() {
  const g = document.getElementById("gallery"); if (!g) return;
  const items = [["🛒", "Les rayons", 3], ["🌶️", "Épices", 5], ["🥭", "Fruits", 1], ["🌾", "Céréales", 2], ["🌺", "Boissons", 4], ["🧈", "Soins", 2]];
  g.innerHTML = items.map(([e, t, n]) => `
    <figure class="gallery-item reveal" style="--lv:${level(n).color}"><span>${e}</span><figcaption>${t} · photo illustrative</figcaption></figure>`).join("");
}

/* ---------- Apparition au défilement ---------- */
function initReveal() {
  const obs = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("visible"); obs.unobserve(en.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
}

renderChrome();
initHome(); initCatalogue(); initCart(); initPayment(); initContact(); initGallery();
initReveal();
