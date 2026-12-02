// Archive page: search and filter all articles in data/archive.js
(function () {
  var data = window.IEMS_ARCHIVE || [];
  var PAGE = 40;
  var list = document.getElementById("arc-list");
  var count = document.getElementById("arc-count");
  var more = document.getElementById("arc-more");
  var q = document.getElementById("arc-q");
  var issueSel = document.getElementById("arc-issue");
  var shown = PAGE;
  var results = data;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // Build the issue dropdown: newest first
  var seen = {};
  data.forEach(function (r) {
    var key = r.v + "-" + r.n;
    if (seen[key]) { seen[key].count++; return; }
    seen[key] = { v: r.v, n: r.n, y: r.y, count: 1 };
  });
  Object.keys(seen).map(function (k) { return seen[k]; })
    .sort(function (a, b) { return b.v - a.v || b.n - a.n; })
    .forEach(function (i) {
      var o = document.createElement("option");
      o.value = i.v + "-" + i.n;
      o.textContent = "Vol. " + i.v + " No. " + i.n + " (" + i.y + ") · " + i.count + " articles";
      issueSel.appendChild(o);
    });

  function render() {
    var html = results.slice(0, shown).map(function (r) {
      var url = "https://doi.org/" + r.doi;
      return '<li class="article">' +
        '<h3><a href="' + url + '">' + esc(r.t) + "</a></h3>" +
        '<div class="authors">' + esc(r.a) + "</div>" +
        '<div class="cite">Vol. ' + r.v + " No. " + r.n + (r.p ? ", pp. " + esc(r.p) : "") + " (" + r.y + ")" +
        ' · DOI: <a href="' + url + '">' + esc(r.doi) + "</a></div></li>";
    }).join("");
    list.innerHTML = html;
    count.textContent = results.length === data.length
      ? "Showing " + Math.min(shown, results.length) + " of " + data.length + " articles"
      : results.length + " article" + (results.length === 1 ? "" : "s") + " found";
    more.style.display = results.length > shown ? "" : "none";
    document.querySelector(".no-results").style.display = results.length ? "none" : "block";
  }

  function apply() {
    var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var issue = issueSel.value;
    results = data.filter(function (r) {
      if (issue && r.v + "-" + r.n !== issue) return false;
      if (!words.length) return true;
      var hay = (r.t + " " + r.a + " " + r.doi + " " + r.y).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
    shown = PAGE;
    render();
  }

  var params = new URLSearchParams(location.search);
  q.value = params.get("q") || "";
  if (params.get("issue")) issueSel.value = params.get("issue");

  q.addEventListener("input", apply);
  issueSel.addEventListener("change", apply);
  more.addEventListener("click", function () { shown += PAGE; render(); });
  apply();
})();
