(function () {
  "use strict";

  var controls = document.querySelector("[data-category-controls]");
  if (!controls) return;
  if (controls.dataset.initialized) return;
  controls.dataset.initialized = "true";
  var items = Array.from(document.querySelectorAll(".post-item[data-categories]"));
  var buttons = Array.from(controls.querySelectorAll("[data-category]"));
  var names = buttons.map(function (button) { return button.dataset.category; }).filter(Boolean);
  var selected = new Set();
  var counter = document.querySelector("[data-category-count]");
  var empty = document.querySelector("[data-category-empty]");
  var search = controls.querySelector("[data-post-search]");
  var clear = controls.querySelector("[data-post-search-clear]");

  function update(writeHistory) {
    var visible = 0;
    var query = search.value.trim();
    var words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean).map(function (word) { return word.replace(/^#/, ""); });
    clear.hidden = !search.value;
    items.forEach(function (item) {
      var categories = item.dataset.categories.split(/\s+/);
      var haystack = (item.textContent + " " + item.dataset.categories + " " + Array.from(item.querySelectorAll("time[datetime]")).map(function (time) { return time.dateTime; }).join(" ")).toLocaleLowerCase();
      var matches = Array.from(selected).every(function (name) { return categories.includes(name); }) && words.every(function (word) { return haystack.includes(word); });
      item.hidden = !matches;
      if (matches) visible++;
    });
    buttons.forEach(function (button) {
      var name = button.dataset.category;
      button.setAttribute("aria-pressed", String(name ? selected.has(name) : selected.size === 0));
    });
    counter.textContent = selected.size || query ? "筛选出 " + visible + " 篇 / 共 " + items.length + " 篇" : "共 " + items.length + " 篇";
    empty.hidden = visible !== 0;
    document.title = (selected.size ? Array.from(selected).join(" · ") : "文章") + " · 再也的小站";

    if (writeHistory) {
      var url = new URL(location.href);
      url.searchParams.delete("category");
      names.forEach(function (name) { if (selected.has(name)) url.searchParams.append("category", name); });
      if (query) url.searchParams.set("q", query); else url.searchParams.delete("q");
      history[writeHistory === "replace" ? "replaceState" : "pushState"](history.state, "", url.pathname + url.search + url.hash);
    }
  }

  function readURL() {
    search.value = new URL(location.href).searchParams.get("q") || "";
    selected = new Set(new URL(location.href).searchParams.getAll("category").filter(function (name) {
      return names.includes(name);
    }));
    update(false);
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      var name = button.dataset.category;
      if (!name) selected.clear();
      else if (selected.has(name)) selected.delete(name);
      else selected.add(name);
      update(true);
    });
  });
  document.querySelector("[data-category-reset]").addEventListener("click", function () {
    selected.clear();
    search.value = "";
    update(true);
    buttons[0].focus();
  });
  search.addEventListener("input", function () { update("replace"); });
  clear.addEventListener("click", function () { search.value = ""; update("replace"); search.focus(); });
  window.addEventListener("popstate", readURL);
  document.addEventListener("site:before-navigate", function () { window.removeEventListener("popstate", readURL); }, { once: true });
  controls.hidden = false;
  readURL();
})();
