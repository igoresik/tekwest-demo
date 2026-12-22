(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- the workshop: each problem sends the mechanic to that part of the car ---------- */
  var JOBS = {
    revisao: { x: 830, face: 1, cta: "Marcar revisão", text: "Vemos o carro ponto por ponto. Dizemos o que precisa agora e o que pode esperar." },
    travoes: { x: 940, face: 1, cta: "Marcar travões", text: "Tiramos a roda e vemos pastilhas e discos. Se chiam ou o pedal vai ao fundo, não espere." },
    luz: { x: 826, face: 1, cta: "Marcar diagnóstico", text: "Ligamos o diagnóstico ao carro e dizemos-lhe o que a luz quer dizer. Se a luz é vermelha, pare e ligue." },
    bateria: { x: 836, face: 1, cta: "Marcar", text: "Pode ser a bateria, o alternador ou o motor de arranque. Testamos antes de trocar peças." },
    barulho: { x: 1330, face: -1, cta: "Marcar", text: "Diga-nos quando o ouve: a travar, nos buracos ou a acelerar. Com o carro no ar, procuramos a origem." }
  };
  var hero = $("inicio"), walker = hero.querySelector(".walker"), facing = hero.querySelector(".facing");
  var buttons = Array.prototype.slice.call($("jobs").children), form = $("pedido"), at = 700, walk = null, job = "";

  // Revisão: the car comes apart, floats with its parts named, then goes back together
  var timer = 0, off = false;
  function takeApart(apart) {
    clearTimeout(timer);
    if (job !== "revisao" || off) return;
    hero.classList.toggle("apart", apart); hero.classList.toggle("lit", !apart);
    if (!calm.matches) timer = setTimeout(takeApart, apart ? 6500 : 3400, !apart);
  }
  function setJob(name) {
    if (name === job) return;
    job = name;
    var j = JOBS[name], from = at;
    if (walk) { from = new DOMMatrix(getComputedStyle(walker).transform).m41; walk.onfinish = null; walk.cancel(); }
    hero.dataset.job = name;
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.job === name)); });
    $("answer").textContent = j.text; $("go").textContent = j.cta;
    form.elements.assunto.value = name; write();
    at = j.x;
    walker.style.transform = "translateX(" + j.x + "px)";
    var arrive = function () { walk = null; hero.classList.remove("walking"); facing.style.transform = "scaleX(" + j.face + ")"; hero.classList.add("working"); if (name === "revisao") timer = setTimeout(takeApart, calm.matches ? 0 : 600, true); };
    clearTimeout(timer); hero.classList.remove("working", "apart", "lit");
    var far = Math.abs(j.x - from);
    if (calm.matches || far < 4) { arrive(); return; }
    hero.classList.add("walking");
    facing.style.transform = "scaleX(" + (j.x > from ? 1 : -1) + ")";
    walk = walker.animate([{ transform: "translateX(" + from + "px)" }, { transform: "translateX(" + j.x + "px)" }], { duration: Math.max(500, far * 3.4), easing: "cubic-bezier(.45,.05,.55,.95)" });
    walk.onfinish = arrive;
  }
  buttons.forEach(function (b) { b.addEventListener("click", function () { setJob(b.dataset.job); }); });

  /* ---------- booking message ---------- */
  var note = $("estado");
  function message() {
    var f = form.elements, car = f.carro.value.trim(), plate = f.matricula.value.trim(), more = f.notas.value.trim();
    return "Olá TekWest, queria marcar. Assunto: " + f.assunto.selectedOptions[0].text + "." + (car ? " Carro: " + car + (plate ? ", matrícula " + plate : "") + "." : "") + (more ? " " + more : "");
  }
  function write() { $("mensagem").textContent = message(); }
  form.elements.matricula.addEventListener("input", function (e) {
    if (e.inputType && e.inputType.indexOf("delete") === 0) return;
    var raw = this.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    this.value = raw.replace(/(..)(?=.)/g, "$1-");
  });
  form.addEventListener("input", write);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    location.href = "sms:+351919343435?&body=" + encodeURIComponent(message());
    note.textContent = "Envie a mensagem que se abriu. Se nada abriu, copie-a ou ligue 919 343 435.";
  });
  $("copiar").addEventListener("click", function () {
    if (!form.reportValidity()) return;
    var fail = function () { note.textContent = "Não foi possível copiar. Selecione o texto da mensagem."; };
    if (!navigator.clipboard) { fail(); return; }
    navigator.clipboard.writeText(message()).then(function () { note.textContent = "Mensagem copiada."; }, fail);
  });
  setJob("revisao");

  /* ---------- the car drives past each step as you scroll ---------- */
  var road = $("oficina"), drive = $("drive"), stops = Array.prototype.slice.call($("stops").children);
  var tyres = Array.prototype.slice.call(document.querySelectorAll(".tyre")), queued = false;
  function move() {
    queued = false;
    var r = road.getBoundingClientRect(), room = r.height - innerHeight;
    var p = room > 200 ? -r.top / room : (innerHeight * .75 - r.top) / r.height;
    p = calm.matches ? 1 : Math.min(1, Math.max(0, p));
    var x = p * (drive.parentNode.clientWidth - drive.clientWidth);
    drive.style.transform = "translateX(" + x.toFixed(1) + "px)";
    tyres.forEach(function (t) { t.style.transform = "rotate(" + (x / drive.clientWidth * 760).toFixed(0) + "deg)"; });
    stops.forEach(function (s, i) { s.classList.toggle("on", p >= i * .27 + .04 || calm.matches); });
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(move); } }
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); move();

  /* ---------- odometer ---------- */
  var odo = $("odo");
  "5,0".split("").forEach(function (c, i) {
    var cell = document.createElement("span");
    if (c === ",") { cell.className = "comma"; cell.textContent = ","; } else {
      cell.className = "digit";
      var strip = document.createElement("span"), stop = (i ? 20 : 15);
      for (var k = 0; k <= stop; k++) { var d = document.createElement("i"); d.textContent = k % 10; strip.appendChild(d); }
      strip.style.setProperty("--to", (-100 * stop / (stop + 1)).toFixed(4) + "%"); cell.appendChild(strip);
    }
    cell.setAttribute("aria-hidden", "true"); odo.appendChild(cell);
  });

  /* ---------- opening hours raise or lower the shutter ---------- */
  var slots = [[540, 780], [840, 1140]], names = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  function clock(m) { return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + m % 60).slice(-2); }
  function status() {
    var p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), min = p.hour * 60 + +p.minute;
    for (var i = 0; i < 8; i++) {
      var d = (day + i) % 7;
      if (d === 0 || d === 6) continue;
      for (var j = 0; j < 2; j++) {
        if (i === 0 && min >= slots[j][0] && min < slots[j][1]) return [true, "Aberto até às " + clock(slots[j][1])];
        if (i > 0 || min < slots[j][0]) return [false, "Abre " + (i === 0 ? "hoje" : i === 1 ? "amanhã" : names[d]) + " às " + clock(slots[j][0])];
      }
    }
  }
  var now = status(), garage = $("garage");
  $("openline").textContent = now[1];
  garage.classList.add(now[0] ? "is-open" : "is-closed");

  var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }); }, { threshold: .45 });
  seen.observe(garage); seen.observe(odo);
  new IntersectionObserver(function (e) {
    off = !e[0].isIntersecting; hero.classList.toggle("is-off", off);
    if (off) clearTimeout(timer); else if (job === "revisao" && !walk) { clearTimeout(timer); timer = setTimeout(takeApart, 900, !hero.classList.contains("apart") || calm.matches); }
  }).observe(hero);
})();
