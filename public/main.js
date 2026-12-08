(function () {
  "use strict";

  // English text lives in index.html so the page reads fine without JavaScript.
  // Thai text is swapped in from here.
  var TH = {
    "skip": "ข้ามไปที่เนื้อหา",
    "about.h": "เกี่ยวกับ",
    "about.p1": "ผมทำงานตรงจุดที่ governance กับเทคโนโลยีมาบรรจบกัน คือดูว่าระบบต่าง ๆ ถูกควบคุมอย่างไร และทำไมถึงควบคุมแบบนั้น เส้นทางของผมผ่านมาทั้ง HR, communications, IT และ audit เลยมักมองระบบจากมากกว่าหนึ่งมุม",
    "about.p2": "นอกเวลางาน ผมชอบสร้างเครื่องมือเล็ก ๆ ไว้แก้ปัญหาที่เจอเองจริง ๆ ส่วนใหญ่อยู่บน GitHub",
    "projects.h": "โปรเจกต์",
    "p.csw": "เฝ้าดูสถานะบริการของ Microsoft, AWS และ Claude แล้วส่งแจ้งเตือนเข้า Discord เมื่อมีปัญหา จะได้รู้เรื่องระบบล่มได้เร็ว",
    "p.form": "ฟอร์มบนเว็บสำหรับกรอกแบบรายงานผล IT Audit ของ ก.ล.ต. แล้ว export กลับเป็น Excel และ PDF ทุกอย่างทำงานใน browser ไม่มีข้อมูลถูกเก็บบน server",
    "p.ticker": "Widget แสดงราคาคริปโตและอัตราแลกเปลี่ยน บนจอสัมผัสของเคส HYTE Y70 ทำงานเป็น web-view widget ของ Nexus",
    "links.h": "ลิงก์"
  };

  var nodes = Array.prototype.slice.call(document.querySelectorAll("[data-i18n]"));
  var EN = {};
  nodes.forEach(function (el) { EN[el.getAttribute("data-i18n")] = el.textContent; });

  var buttons = Array.prototype.slice.call(document.querySelectorAll(".lang button"));

  function apply(lang) {
    var dict = lang === "th" ? TH : EN;
    nodes.forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    document.documentElement.lang = lang;
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
  }

  function saved() {
    try { return localStorage.getItem("lang"); } catch (e) { return null; }
  }
  function save(lang) {
    try { localStorage.setItem("lang", lang); } catch (e) { /* storage unavailable: ignore */ }
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var lang = b.getAttribute("data-lang");
      apply(lang);
      save(lang);
    });
  });

  var initial = saved();
  if (initial === "th") apply("th");
})();
