// Mobile navigation toggle
document.addEventListener("click", function (e) {
  var btn = e.target.closest(".nav-toggle");
  if (!btn) return;
  var nav = document.querySelector(".main-nav");
  var open = nav.classList.toggle("open");
  btn.setAttribute("aria-expanded", open ? "true" : "false");
});

// Article search (articles.html?q=...)
(function () {
  var list = document.querySelector("[data-filter-list]");
  if (!list) return;
  var input = document.querySelector("[data-filter-input]");
  var empty = document.querySelector(".no-results");
  var items = Array.prototype.slice.call(list.querySelectorAll(".article"));

  function run(q) {
    q = (q || "").trim().toLowerCase();
    var shown = 0;
    items.forEach(function (li) {
      var hit = !q || li.textContent.toLowerCase().indexOf(q) !== -1;
      li.style.display = hit ? "" : "none";
      if (hit) shown++;
    });
    if (empty) empty.style.display = shown ? "none" : "block";
  }

  var q = new URLSearchParams(location.search).get("q") || "";
  if (input) {
    input.value = q;
    input.addEventListener("input", function () { run(input.value); });
  }
  run(q);
})();
