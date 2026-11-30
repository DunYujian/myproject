/* ==========================================================================
   main.js —— 全站交互（原生 JS，无依赖）
   1. 主题切换（跟随系统，记住选择，无闪屏）
   2. 滚动时页头描边
   3. 移动端菜单
   4. 当前页导航高亮
   5. 自动填充年份
   6. 代码块语言标注（可选）
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;

  /* ---------- 1. 主题切换 ------------------------------------------------ */
  // 说明：为避免首屏闪烁，<head> 里有一段内联脚本先设置 data-theme。
  // 这里只负责按钮点击与文字提示。
  var themeBtn = document.querySelector(".theme-toggle");
  var themes = ["light", "dark", "pink"];
  var themeNames = { light: "浅色", dark: "深色", pink: "胭脂粉" };

  function currentTheme() {
    var theme = root.getAttribute("data-theme");
    return themes.includes(theme) ? theme : "light";
  }

  function syncThemeLabel() {
    if (!themeBtn) return;
    var theme = currentTheme();
    var next = themes[(themes.indexOf(theme) + 1) % themes.length];
    var description = "当前" + themeNames[theme] + "主题，切换到" + themeNames[next];
    themeBtn.setAttribute("aria-label", description);
    themeBtn.setAttribute("title", description);
    themeBtn.removeAttribute("aria-pressed");
    var label = themeBtn.querySelector(".theme-toggle__label");
    if (label) label.textContent = themeNames[theme];
    var meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute("content", { light: "#f5f7f6", dark: "#141c1b", pink: "#fcf3f4" }[theme]);
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = themes[(themes.indexOf(currentTheme()) + 1) % themes.length];
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {
        /* 隐私模式下写入可能失败，忽略 */
      }
      syncThemeLabel();
    });
    syncThemeLabel();
  }

  // 用户没手动选过时，跟随系统变化
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onSchemeChange = function (e) {
      var saved = null;
      try {
        saved = localStorage.getItem("theme");
      } catch (err) {}
      if (!themes.includes(saved)) {
        root.setAttribute("data-theme", e.matches ? "dark" : "light");
        syncThemeLabel();
      }
    };
    if (mq.addEventListener) mq.addEventListener("change", onSchemeChange);
    else if (mq.addListener) mq.addListener(onSchemeChange);
  }

  /* ---------- 2. 滚动时页头描边 ------------------------------------------ */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- 3. 移动端菜单 ---------------------------------------------- */
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");

  if (navToggle && nav) {
    var closeNav = function () {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    // 点击链接后收起
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeNav();
    });

    // Esc 关闭
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });

    // 点击外部关闭
    document.addEventListener("click", function (e) {
      if (!nav.contains(e.target) && !navToggle.contains(e.target)) closeNav();
    });
  }

  /* ---------- 4. 当前页导航高亮 ------------------------------------------ */
  // 约定：<body data-page="home|posts|about|post">，导航链接用 data-nav。
  var page = document.body.getAttribute("data-page");
  if (page) {
    document.querySelectorAll(".nav a[data-nav]").forEach(function (link) {
      var target = link.getAttribute("data-nav");
      var active =
        target === page ||
        (page === "post" && target === "posts");
      if (active) link.setAttribute("aria-current", "page");
    });
  }

  /* ---------- 5. 年份 ---------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- 6. 代码块：把 data-lang 显示成角标 ------------------------- */
  var progressBar = document.createElement("div"), topButton = document.createElement("button");
  progressBar.className = "reading-progress";
  progressBar.setAttribute("aria-hidden", "true");
  topButton.type = "button"; topButton.className = "reading-top";
  topButton.textContent = "↑"; topButton.setAttribute("aria-label", "回到顶部");
  document.body.append(progressBar, topButton);
  var prose = null, frame = 0;
  function updateReading() {
    frame = 0;
    var enabled = document.body.dataset.page === "post" && prose && prose.isConnected;
    progressBar.hidden = !enabled;
    topButton.hidden = !enabled || window.scrollY <= 420;
    var fraction = 0;
    if (enabled) {
      var start = prose.getBoundingClientRect().top + window.scrollY;
      fraction = Math.max(0, Math.min(1, (window.scrollY - start) / Math.max(1, prose.offsetHeight - window.innerHeight)));
    }
    progressBar.style.transform = "scaleX(" + fraction + ")";
  }
  function scheduleReading() { if (!frame) frame = requestAnimationFrame(updateReading); }
  topButton.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  });
  async function copyCode(text) {
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(text); return; } } catch (error) {}
    var area = document.createElement("textarea"), focused = document.activeElement;
    area.value = text; area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.appendChild(area); area.select();
    try { if (!document.execCommand("copy")) throw new Error("Copy unavailable"); }
    finally { area.remove(); if (focused) focused.focus({ preventScroll: true }); }
  }
  window.ZaiyeEnhancePost = function () {
    prose = document.body.dataset.page === "post" ? document.querySelector(".prose") : null;
    if (prose) {
      prose.querySelectorAll("pre").forEach(function (pre) {
        var code = pre.querySelector("code");
        if (!code || pre.dataset.codeEnhanced === "true") return;
        pre.dataset.codeEnhanced = "true";
        if (pre.dataset.lang) {
          pre.classList.add("has-lang");
          var badge = pre.querySelector(".code-lang") || document.createElement("span");
          badge.className = "code-lang"; badge.textContent = pre.dataset.lang; pre.appendChild(badge);
        }
        var button = document.createElement("button");
        button.type = "button"; button.className = "code-copy"; button.textContent = "复制";
        button.setAttribute("aria-label", "复制代码"); button.setAttribute("aria-live", "polite");
        var timer;
        button.addEventListener("click", async function () {
          clearTimeout(timer);
          try { await copyCode(code.textContent); button.textContent = "已复制 ✓"; }
          catch (error) { button.textContent = "复制失败，请重试"; }
          timer = setTimeout(function () { button.textContent = "复制"; }, 1800);
        });
        pre.appendChild(button);
      });
      var toc = prose.querySelector('nav[aria-label="文章目录"]');
      var headings = Array.from(prose.querySelectorAll("h2, h3")).filter(function (heading) { return !heading.closest('nav[aria-label="文章目录"]'); });
      if (toc) toc.classList.add("post-toc");
      else if (headings.length >= 2) {
        toc = document.createElement("nav"); toc.className = "post-toc"; toc.setAttribute("aria-label", "文章目录");
        var label = document.createElement("p"), links = document.createElement("ol");
        label.textContent = "文章目录"; toc.append(label, links);
        headings.forEach(function (heading, index) {
          if (!heading.id) {
            var stem = "section-" + (heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || String(index + 1));
            var id = stem, suffix = 2;
            while (document.getElementById(id)) id = stem + "-" + suffix++;
            heading.id = id;
          }
          var item = document.createElement("li"), link = document.createElement("a");
          item.classList.toggle("post-toc__sub", heading.tagName === "H3");
          link.href = "#" + encodeURIComponent(heading.id); link.textContent = heading.textContent;
          item.appendChild(link); links.appendChild(item);
        });
        headings[0].before(toc);
      }
    }
    updateReading();
  };
  window.addEventListener("scroll", scheduleReading, { passive: true });
  window.addEventListener("resize", scheduleReading);
  document.addEventListener("load", scheduleReading, true);
  document.addEventListener("site:before-navigate", function () { prose = null; updateReading(); });
  document.addEventListener("site:after-navigate", window.ZaiyeEnhancePost);
  window.ZaiyeEnhancePost();
})();
