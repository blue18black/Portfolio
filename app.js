/* =========================================================
   works.json を読み込んで、プロフィール・注目作品・作品一覧を描画する
   作品の追加・編集は works.json だけで完結します（このファイルは通常編集不要）
   ========================================================= */
(() => {
  "use strict";

  const VIEW_KEY = "portfolio-view";
  const $ = (sel) => document.querySelector(sel);

  /** 要素を作る小さなヘルパー（データは textContent で入れるので HTML として解釈されない） */
  function h(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "style") for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val); // "--c" などの CSS 変数にも対応
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of [].concat(children)) {
      if (c === null || c === undefined || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  const state = { data: null, category: "all", sub: "all", sort: "recommend", view: "card" };
  try { state.view = localStorage.getItem(VIEW_KEY) === "list" ? "list" : "card"; } catch (_) {}
  // URL の ?view=list / ?view=card で表示形式を指定できる（共有用）
  const qView = new URLSearchParams(location.search).get("view");
  if (qView === "list" || qView === "card") state.view = qView;

  // ---------------------------------------------------------
  // 読み込み
  // ---------------------------------------------------------
  fetch("works.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status + " " + r.statusText); return r.json(); })
    .then((data) => { state.data = normalize(data); renderAll(); })
    .catch((err) => {
      const box = $("#loadError");
      box.hidden = false;
      box.textContent = location.protocol === "file:"
        ? "works.json を読み込めませんでした。ファイルを直接開くと読み込めないため、ローカルサーバー経由で開いてください（README 参照）。"
        : "works.json を読み込めませんでした（" + err.message + "）。";
      console.error(err);
    });

  function normalize(data) {
    const cats = data.categories || [];
    const catMap = new Map(cats.map((c) => [c.id, c]));
    const works = (data.works || []).map((w, i) => ({
      ...w,
      no: i + 1,
      tech: Array.isArray(w.tech) ? w.tech : [],
      priority: Number(w.priority) || 0,
      level: Math.max(0, Math.min(4, Number(w.level) || 0)),
      soon: w.status === "coming-soon",
      cat: catMap.get(w.category) || { id: w.category || "その他", en: "ETC", mark: "●", color: "#6b7280", dark: "#4b5563", tint: "#f1f2f4" },
    }));
    return { ...data, categories: cats, works, others: data.others || [] };
  }

  // ---------------------------------------------------------
  // 描画
  // ---------------------------------------------------------
  function renderAll() {
    renderProfile();
    renderFilters();
    renderOthers();
    bindControls();
    renderWorks();
  }

  function renderProfile() {
    const p = state.data.profile || {};
    const works = state.data.works;
    if (p.name) { $("#pName").textContent = p.name; }
    $("#pRole").textContent = p.role || "";
    $("#pRole").hidden = !p.role; // 空のときは、ふちの丸も出さない
    if (p.github) $("#pGithub").href = p.github;
    $("#pSkills").replaceChildren(...(p.skills || []).map((t) => h("li", { text: t })));

    // CARDS は全作品、PLAYABLE は制作中を除いた数
    const released = works.filter((w) => !w.soon).length;
    const latest = works.map((w) => w.updated || "").sort().pop() || "";
    const stat = (label, value, unit) => h("div", {}, [h("dt", { text: label }), h("dd", {}, [String(value), unit ? h("small", { text: unit }) : null])]);
    $("#pStats").replaceChildren(
      stat("CARDS", works.length, "作品"),
      stat("PLAYABLE", released, "本"),
      stat("LAST UPDATE", latest ? latest.slice(0, 7).replace("-", ".") : "—"),
    );
  }

  function renderFilters() {
    const works = state.data.works;
    const counts = new Map();
    works.forEach((w) => counts.set(w.cat.id, (counts.get(w.cat.id) || 0) + 1));
    const used = state.data.categories.filter((c) => counts.has(c.id));
    // works.json の categories に無いカテゴリが作品側にあっても拾う
    works.forEach((w) => { if (!used.some((c) => c.id === w.cat.id)) used.push(w.cat); });

    const btn = (id, label, n, cat) => h("button", {
      type: "button", class: "filter", "data-cat": id, "aria-pressed": String(state.category === id),
      style: cat ? { "--c": cat.color, "--c-dark": cat.dark } : { "--c": "#1c2230", "--c-dark": "#000" },
    }, [cat ? h("span", { class: "mark", "aria-hidden": "true", text: cat.mark }) : null, label, h("span", { class: "n", text: String(n) })]);

    $("#filters").replaceChildren(
      btn("all", "すべて", works.length),
      ...used.map((c) => btn(c.id, c.id, counts.get(c.id) || 0, c)),
    );
    renderSubFilters();
  }

  // 「推し活」のように subs を持つカテゴリを選んだときだけ、2段目（ハロプロ・とき宣…）を出す
  function renderSubFilters() {
    const box = $("#subFilters");
    const cat = state.data.categories.find((c) => c.id === state.category);
    const subs = (cat && cat.subs) || [];
    box.hidden = subs.length === 0;
    if (!subs.length) { box.replaceChildren(); return; }
    const inCat = state.data.works.filter((w) => w.cat.id === cat.id);
    const btn = (id, label, n) => h("button", {
      type: "button", class: "filter", "data-sub": id, "aria-pressed": String(state.sub === id),
      style: { "--c": cat.color, "--c-dark": cat.dark },
    }, [label, h("span", { class: "n", text: String(n) })]);
    box.setAttribute("aria-label", `${cat.id}をさらに絞り込み`);
    box.replaceChildren(
      btn("all", `${cat.id}すべて`, inCat.length),
      ...subs.map((s) => btn(s, s, inCat.filter((w) => w.sub === s).length)),
    );
  }

  function sorted(list) {
    const byUpdated = (a, b) => (b.updated || "").localeCompare(a.updated || "");
    const arr = [...list];
    if (state.sort === "new") arr.sort((a, b) => byUpdated(a, b) || a.no - b.no);
    else if (state.sort === "level") arr.sort((a, b) => (a.soon - b.soon) || (b.level - a.level) || byUpdated(a, b));
    else arr.sort((a, b) => (a.soon - b.soon) || (b.priority - a.priority) || (b.level - a.level) || byUpdated(a, b) || a.no - b.no);
    return arr;
  }

  function renderWorks() {
    const { works } = state.data;
    const match = (w) => (state.category === "all" || w.cat.id === state.category) && (state.sub === "all" || w.sub === state.sub);

    // 注目（featured）は絞り込みに関係なく、上の大きな枠にいつも全部出す。
    // 一覧は「すべて」のときは注目以外、絞り込み中は注目も含めて当てはまる物を全部出す
    const filtering = state.category !== "all";
    const featured = sorted(works.filter((w) => w.featured));
    const rest = sorted(works.filter((w) => (filtering || !w.featured) && match(w)));

    $("#featured").hidden = featured.length === 0;
    $("#featuredGrid").replaceChildren(...featured.map((w) => card(w, true)));

    const grid = $("#worksGrid");
    grid.classList.toggle("is-list", state.view === "list");
    grid.replaceChildren(...rest.map((w) => card(w, false)));
    $("#empty").hidden = rest.length > 0;
    fitRows();

    $("#count").textContent = !filtering
      ? `全 ${works.length} 枚`
      : `${state.category}${state.sub === "all" ? "" : "・" + state.sub}：${rest.length} 枚`;
  }

  // カードの高さを、絞り込みを変えても同じにする。これまでに出した中で一番背の高いカードに合わせる
  // (枚数が少ない絞り込みだけ低くなるのを防ぐ)。列の幅が変わると高さも変わるので、そのときは測り直す
  let tallest = 0, tallWidth = 0;
  function fitRows() {
    const grid = $("#worksGrid");
    if (state.view === "list") { grid.style.gridAutoRows = ""; return; }
    if (grid.clientWidth !== tallWidth) { tallWidth = grid.clientWidth; tallest = 0; }
    grid.style.gridAutoRows = "";
    for (const c of grid.children) tallest = Math.max(tallest, c.offsetHeight);
    if (tallest) grid.style.gridAutoRows = `minmax(${tallest}px, auto)`;
  }
  addEventListener("resize", () => { tallWidth = 0; fitRows(); });
  document.fonts?.ready.then(() => { tallWidth = 0; fitRows(); });

  const cardData = new Map(); // カードの番号 → 作品。押したカードを大きく出すときに使う
  function card(w, big) {
    const c = w.cat;
    cardData.set(w.no, w);
    const style = { "--c": c.color, "--c-dark": c.dark, "--c-tint": c.tint };
    const rarity = h("span", { class: "rarity", title: `完成度 ${w.level} / 4`, "aria-label": `完成度 ${w.level} / 4` },
      [ "★".repeat(w.level), h("span", { class: "off", text: "★".repeat(4 - w.level) }) ]);

    const art = h("div", { class: "card-art" }, [
      w.soon ? h("span", { class: "stamp", text: "COMING SOON" }) : null,
      w.image
        ? h("button", { type: "button", class: "art-zoom", "data-src": w.image, "data-title": w.title, "aria-label": `${w.title} の絵を全画面で見る` },
            h("img", { src: w.image, alt: `${w.title} の画面`, loading: "lazy", decoding: "async" }))
        : h("div", { class: "ph", "aria-hidden": "true" }, [
            h("div", { class: "ph-inner" }, [h("span", { class: "ph-mark", text: c.mark }), h("span", { class: "ph-title", text: w.title })]),
            h("span", { class: "ph-tag", text: "NO IMAGE" }),
          ]),
    ]);

    // リンクは「GitHub Pages」「Cloudflare」「Render」「リポジトリ」の4種類。あるものだけ出す
    const link = (cls, href, label, what) => h("a", { class: "btn " + cls, href, target: "_blank", rel: "noopener", "aria-label": `${w.title} の${what}（新しいタブ）` }, label);
    const deploys = [
      w.pages ? link("btn-play", w.pages, "▶ GitHub Pages", "GitHub Pages 版") : null,
      w.cloudflare ? link("btn-play btn-cf", w.cloudflare, "▶ Cloudflare", "Cloudflare 版") : null,
      w.render ? link("btn-play", w.render, "▶ Render", "Render 版") : null,
    ].filter(Boolean);
    const actions = h("div", { class: "card-actions" + (deploys.length > 1 ? " has-2" : "") }, [
      ...deploys,
      deploys.length ? null : h("span", { class: "btn-disabled", text: w.soon ? "制作中" : "公開ページなし" }),
      w.github ? link("btn-gh", w.github, "リポジトリ", "リポジトリ") : null,
    ]);

    return h("article", { class: "card" + (w.soon ? " is-soon" : "") + (big ? " is-featured" : ""), style, "data-no": w.no, tabindex: "0", "aria-haspopup": "dialog" }, [
      h("div", { class: "card-left" }, [
        h("div", { class: "card-head" }, [
          h("span", { class: "card-no", text: "No." + String(w.no).padStart(3, "0") }),
          h("span", { class: "card-attr" }, [h("span", { "aria-hidden": "true", text: c.mark }), h("span", { class: "en", text: c.en }), c.id !== c.en ? " " + c.id : ""]),
          rarity,
        ]),
        art,
      ]),
      h("div", { class: "card-body" }, [
        h("h3", { class: "card-title" }, [w.sub ? h("span", { class: "card-sub", text: w.sub }) : null, w.title]),
        h("p", { class: "card-desc", text: w.description || "" }),
        w.tech.length ? h("ul", { class: "tech", "aria-label": "使用技術" }, w.tech.map((t) => h("li", { text: t }))) : null,
      ]),
      actions, // カードの直下（スマホではカードの横幅いっぱいに1段で並べる）
    ]);
  }

  function renderOthers() {
    const others = state.data.others;
    $("#others").hidden = others.length === 0;
    $("#othersCount").textContent = `(${others.length})`;
    $("#othersList").replaceChildren(...others.map((o) => h("li", {}, [
      h("span", { class: "o-title", text: o.title }),
      h("span", { class: "o-note", text: o.note || "" }),
      h("span", { class: "o-links" }, [
        o.pages ? h("a", { href: o.pages, target: "_blank", rel: "noopener", text: "GitHub Pages ↗" }) : null,
        o.cloudflare ? h("a", { href: o.cloudflare, target: "_blank", rel: "noopener", text: "Cloudflare ↗" }) : null,
        o.render ? h("a", { href: o.render, target: "_blank", rel: "noopener", text: "Render ↗" }) : null,
        o.github ? h("a", { href: o.github, target: "_blank", rel: "noopener", text: "リポジトリ ↗" }) : null,
      ]),
    ])));
  }

  // ---------------------------------------------------------
  // 操作
  // ---------------------------------------------------------
  function bindControls() {
    // カードを押すと、そのカードを画面の真ん中に大きく出す(説明は途中で切らずに全部)。
    // 大きいカードの絵を押すと、絵だけを全画面で見る。ボタン(リンク)は押せばそのまま開く
    const viewer = $("#viewer"), vImg = $("#viewerImg"), vTitle = $("#viewerTitle");
    const cv = $("#cardView"), cvBody = $("#cardViewBody");
    const openCard = (el) => {
      const w = cardData.get(+el.dataset.no);
      if (!w || !cv.showModal) return;
      cvBody.replaceChildren(card(w, true));
      cv.showModal();
      cvBody.scrollTop = 0;
    };
    document.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const inView = e.target.closest("#cardView");
      const z = e.target.closest(".art-zoom");
      if (z && inView && viewer.showModal) {
        vImg.src = z.dataset.src;
        vImg.alt = `${z.dataset.title} の画面`;
        vTitle.textContent = z.dataset.title;
        viewer.showModal();
        return;
      }
      const c = e.target.closest(".card[data-no]");
      if (c && !inView) openCard(c);
    });
    document.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".card[data-no]") && !e.target.closest("#cardView")) { e.preventDefault(); openCard(e.target); }
    });
    cv.addEventListener("click", (e) => { if (e.target === cv || e.target.closest(".viewer-close")) cv.close(); }); // カードの外か × で閉じる
    cv.addEventListener("close", () => cvBody.replaceChildren());
    viewer.addEventListener("click", () => viewer.close());
    viewer.addEventListener("close", () => { vImg.removeAttribute("src"); });

    // 絞り込みを変えても、ボタンが画面の同じ場所にとどまるようにする。
    // 枚数が少ないとページが短くなり、ブラウザが画面を上へ戻してしまうので、そのぶんの高さを作品一覧に残す
    const worksSec = $("#works"), toolbar = $(".toolbar");
    const keepPlace = (fn) => {
      const top = toolbar.getBoundingClientRect().top, bottom = scrollY + innerHeight;
      worksSec.style.minHeight = "";
      fn();
      const lack = bottom - document.documentElement.scrollHeight;
      if (lack > 0) worksSec.style.minHeight = worksSec.offsetHeight + lack + "px";
      scrollTo({ top: scrollY + toolbar.getBoundingClientRect().top - top, behavior: "instant" });
    };

    $("#filters").addEventListener("click", (e) => {
      const b = e.target.closest(".filter");
      if (!b) return;
      state.category = b.dataset.cat;
      state.sub = "all";
      document.querySelectorAll("#filters .filter").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      keepPlace(() => { renderSubFilters(); renderWorks(); });
    });

    $("#subFilters").addEventListener("click", (e) => {
      const b = e.target.closest(".filter");
      if (!b) return;
      state.sub = b.dataset.sub;
      document.querySelectorAll("#subFilters .filter").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      keepPlace(renderWorks);
    });

    const sortSel = $("#sort");
    sortSel.value = state.sort;
    sortSel.addEventListener("change", () => { state.sort = sortSel.value; keepPlace(renderWorks); });

    const viewBtns = document.querySelectorAll(".view-toggle button");
    const syncView = () => viewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === state.view)));
    syncView();
    viewBtns.forEach((b) => b.addEventListener("click", () => {
      state.view = b.dataset.view;
      try { localStorage.setItem(VIEW_KEY, state.view); } catch (_) {}
      syncView();
      keepPlace(renderWorks);
    }));
  }
})();
