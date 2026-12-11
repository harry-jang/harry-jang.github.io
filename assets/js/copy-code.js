// 코드 블록 복사 버튼 — 글 페이지에서만 로드됨
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("pre").forEach(function (pre) {
    if (pre.querySelector(".copy-btn")) return;
    pre.style.position = "relative";
    var btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.type = "button";
    btn.textContent = "복사";
    btn.addEventListener("click", function () {
      var code = pre.querySelector("code");
      var text = code ? code.innerText : pre.innerText;
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = "복사됨!";
        setTimeout(function () { btn.textContent = "복사"; }, 1500);
      });
    });
    pre.appendChild(btn);
  });
});
