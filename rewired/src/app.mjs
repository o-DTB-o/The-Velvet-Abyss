import {
  tables,
  choices,
  lines,
  symbols,
  pay,
  cardName,
  blackjackTotal,
} from "./rules.mjs";
import {
  floors,
  curses,
  relics,
  supplies,
  contracts,
  fresh,
  circuitMove,
  ready,
  reserve,
  wager,
  move,
  transfer,
  buy,
  prices,
  consume,
  saveKey,
  recover,
} from "./run.mjs";
import { createStage } from "./scene.mjs";
import slotsArt from "../../dev-workspace/web/slots.webp";
import plinkoArt from "../../dev-workspace/web/plinko.webp";
import wheelArt from "../../dev-workspace/web/wheel.webp";
import bjArt from "../../dev-workspace/web/bj.webp";
import crashArt from "../../dev-workspace/web/crash.webp";
import minesArt from "../../dev-workspace/web/mines.webp";
import hiloArt from "../../dev-workspace/web/hilo.webp";
import rouletteArt from "../../dev-workspace/web/roul.webp";
import casinoArt from "../../dev-workspace/web/abyss.webp";
import diceArt from "../assets/dice.png";
import baccaratArt from "../assets/baccarat.png";
const art = {
  slots: slotsArt,
  plinko: plinkoArt,
  wheel: wheelArt,
  bj: bjArt,
  crash: crashArt,
  mines: minesArt,
  hilo: hiloArt,
  roulette: rouletteArt,
  sicbo: diceArt,
  baccarat: baccaratArt,
};
const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const fmt = (v) => Number(v).toLocaleString("en-GB"),
  keys = Object.keys(tables),
  stage = createStage();
let s = null,
  route = "title",
  stake = 250,
  picks = {},
  serial = 0,
  lockedUntil = 0,
  noticeTimer,
  settings = { crt: false, sfx: true, music: false, rapid: false };
try {
  Object.assign(
    settings,
    JSON.parse(localStorage.getItem(saveKey + "-options") || "{}"),
  );
} catch {}
let audio, drone;
function sound(note = 196) {
  if (!settings.sfx) return;
  try {
    audio ||= new AudioContext();
    audio.resume();
    const o = audio.createOscillator(),
      v = audio.createGain();
    o.type = "triangle";
    o.frequency.value = note;
    v.gain.setValueAtTime(0.035, audio.currentTime);
    v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.15);
    o.connect(v).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.16);
  } catch {}
}
function music() {
  if (drone) {
    drone.stop();
    drone = null;
  }
  if (settings.music)
    try {
      audio ||= new AudioContext();
      audio.resume();
      drone = audio.createOscillator();
      const gain = audio.createGain();
      gain.gain.value = 0.012;
      drone.frequency.value = 73.42;
      drone.connect(gain).connect(audio.destination);
      drone.start();
    } catch {}
}
function tell(msg) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = msg;
  noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 3000);
}
function save() {
  if (!s) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify(s));
    $("#save-status").textContent = "Session saved";
  } catch {
    $("#save-status").textContent = "Save unavailable";
  }
}
function load() {
  try {
    s = recover(localStorage.getItem(saveKey));
    route = s.round?.game || "lobby";
    tell("Session restored");
  } catch {
    tell("No usable Rewired save");
  }
  render();
}
function hasSave() {
  try {
    return !!localStorage.getItem(saveKey);
  } catch {
    return false;
  }
}
function start() {
  s = fresh(crypto.getRandomValues(new Uint32Array(1))[0]);
  route = "lobby";
  save();
  music();
  render();
}
function btn(action, label, off = false, cls = "") {
  return (
    '<button data-a="' +
    esc(action) +
    '" class="' +
    esc(cls) +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    esc(label) +
    "</button>"
  );
}
function dialog(name, html) {
  $("#dialog-name").textContent = name;
  $("#dialog-body").innerHTML = html;
  const d = $("#dialog");
  if (!d.open) {
    d.style.inset = "";
    d.style.margin = "";
    d.showModal();
  }
}
function nav() {
  const blocked = !!s?.round,
    menu = (r, n) =>
      btn(
        "go/" + r,
        n,
        !s || s.phase !== "floor" || (blocked && s.round.game !== r),
        route === r ? "on" : "",
      );
  return (
    '<p class="navlabel">Exchange directory</p>' +
    menu("lobby", "Casino lobby") +
    '<p class="navlabel">Gaming rooms</p>' +
    keys.map((k) => menu(k, tables[k][0])).join("") +
    '<p class="navlabel">Member services</p>' +
    [
      ["map", "Floor map & contracts"],
      ["circuit", s?.circuit ? "Glitch Circuit · open" : "Glitch Circuit"],
      ["inventory", "Relics & supplies"],
      ["log", "Action log"],
      ["market", "Black Market"],
      ["save", "Save session"],
      ["load", "Load session"],
      ["settings", "Options"],
    ]
      .map(([a, n]) => btn(a, n, !s && !["load", "settings"].includes(a)))
      .join("")
  );
}
function hud() {
  return (
    '<div class="hud">' +
    [
      ["Bankroll", fmt(s.bank) + " cr"],
      ["Ransom target", fmt(s.quota) + " cr"],
      ["Turns remaining", s.turns],
      ["Floor " + (s.floor + 1) + " / 8", floors[s.floor]],
    ]
      .map(([a, b]) => "<div><small>" + a + "</small><b>" + b + "</b></div>")
      .join("") +
    "</div>"
  );
}
function inventory() {
  return (
    '<h3>Relic rack</h3><p class="sub">Scored left to right. Select a relic to move it one place left.</p><div class="chips">' +
    s.relics
      .map(
        (x, i) =>
          '<button data-a="relic/' +
          i +
          '" title="' +
          esc(relics[x]) +
          '" ' +
          (s.round ? "disabled" : "") +
          ">" +
          esc(x) +
          "</button>",
      )
      .join("") +
    '</div><h3>Consumables</h3><div class="chips">' +
    (s.items
      .map(
        (x, i) =>
          '<button data-a="use/' +
          i +
          '" title="' +
          esc(supplies[x]) +
          '" ' +
          (s.round || s.phase !== "floor" ? "disabled" : "") +
          ">" +
          esc(x) +
          "</button>",
      )
      .join("") || "Empty") +
    "</div>" +
    (s.boost ? "<p>Fixer armed for the next profitable return.</p>" : "")
  );
}
function log(n) {
  return (
    '<ul class="log">' +
    (s.log
      .slice(0, n)
      .map((v) => "<li>" + esc(v) + "</li>")
      .join("") || "<li>Line opened. No wagers recorded.</li>") +
    "</ul>"
  );
}
function side() {
  return (
    '<aside class="side"><section class="panel">' +
    inventory() +
    '</section><section class="panel"><h3>Action log</h3>' +
    log(3) +
    btn("log", "Full ledger") +
    "</section></aside>"
  );
}
function hero(title, copy, actions) {
  return (
    '<section class="hero"><div class="stage" style="background:center/cover url(' +
    casinoArt +
    ')"></div><div class="hero-copy"><div class="kicker">Mirage Exchange · established 1999</div><h1>' +
    title +
    "</h1><p>" +
    copy +
    "</p>" +
    actions +
    "</div></section>"
  );
}
function lobby() {
  return (
    hero(
      "The Satin<br>Wire",
      "The cashier still takes chips. Somebody else owns the exit.",
      btn("go/slots", "Enter Reelity Check", false, "primary"),
    ) +
    '<div class="strip"><b>Intercepted receipt · </b>' +
    esc(curses[s.floor]) +
    ". " +
    btn("transfer", "Pay ransom", !ready(s)) +
    " " +
    btn("map", "View contract") +
    '</div><div class="section-title"><h2>Casino directory</h2><small>10 rooms open</small></div><div class="cards">' +
    keys
      .map(
        (k) =>
          '<button class="card" data-a="go/' +
          k +
          '"><img alt="" src="' +
          art[k] +
          '"><strong>' +
          tables[k][0] +
          "</strong><small>" +
          tables[k][1] +
          "</small></button>",
      )
      .join("") +
    '</div><div class="mobile-inventory">' +
    side() +
    "</div>"
  );
}
function map() {
  return (
    "<p>" +
    floors
      .map((f, i) => (i === s.floor ? "<b>◆ " + f + "</b>" : esc(f)))
      .join(" · ") +
    "</p><p>Cashier requires " +
    fmt(s.quota) +
    " chips plus " +
    fmt(reserve(s)) +
    " in reserve. Shortfall: " +
    fmt(Math.max(0, s.quota + reserve(s) - s.bank)) +
    ".</p><p>Current curse: " +
    curses[s.floor] +
    ".</p><h3>Countermeasure contracts</h3>" +
    Object.entries(contracts)
      .map(
        ([k, v]) =>
          "<p>" +
          btn(
            "contract/" + k,
            k,
            !!s.contract || s.phase !== "floor" || !!s.round,
          ) +
          " " +
          v +
          "</p>",
      )
      .join("") +
    (s.contract
      ? "<p>" +
        esc(s.contract) +
        " · " +
        (s.contractDone ? "paid" : "active") +
        "</p>"
      : "") +
    (s.circuit ? btn("circuit", "Glitch Circuit · prize available") : "") +
    btn("transfer", "Pay ransom", !ready(s) || !!s.round || s.phase !== "floor")
  );
}
function market() {
  return (
    '<div class="tablehead"><small>Between floors</small><h1>Black Market</h1></div><p class="strip">The cashier issued your next floor float. Keep at least 1,500 chips after purchases.</p><div class="cards">' +
    Object.entries(prices)
      .map(
        ([k, v]) =>
          '<div class="panel"><h3>' +
          k +
          "</h3><p>" +
          (relics[k] || supplies[k]) +
          "</p>" +
          btn(
            "buy/" + k,
            "Buy · " + fmt(v),
            s.bank - v < 1500 || (relics[k] ? s.relics : s.items).length >= 6,
          ) +
          "</div>",
      )
      .join("") +
    '</div><div class="buttons">' +
    btn("continue", "Enter " + floors[s.floor], false, "primary") +
    "</div>"
  );
}
function diagram(line) {
  return (
    '<span class="diagram">' +
    Array.from(
      { length: 25 },
      (_, j) =>
        '<i class="' +
        (line[j % 5] === Math.floor(j / 5) ? "mark" : "") +
        '"></i>',
    ).join("") +
    "</span>"
  );
}
function paytable() {
  return (
    "<p>25 fixed lines pay left to right. Each receives 1/25 of the stake. The table shows 3 / 4 / 5 matching symbols as multiples of the line bet.</p>" +
    symbols
      .slice(0, 7)
      .map(
        (v, i) =>
          "<div>" +
          v +
          " · " +
          [1, 3, 8].map((x) => x * pay[i]).join(" / ") +
          "</div>",
      )
      .join("") +
    '<p>Film is scatter-only. Each winning line rounds to the nearest whole chip.</p><div class="line-list">' +
    lines
      .map(
        (l, i) =>
          '<button data-a="line/' +
          i +
          '">' +
          diagram(l) +
          "Line " +
          (i + 1) +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function grid(q) {
  return (
    '<div class="fallback-grid">' +
    Array.from(
      { length: 25 },
      (_, j) =>
        "<span>" +
        symbols[q?.grid?.[(j % 5) * 5 + Math.floor(j / 5)] ?? j % 8] +
        "</span>",
    ).join("") +
    "</div>"
  );
}
function roundText(q) {
  if (!q) return "Table ready";
  if (q.base !== undefined) return q.label;
  if (q.feature)
    return "Recovered footage · " + fmt(2 * q.stake) + " chips at stake";
  if (q.game === "bj")
    return (
      "Your hand: " +
      q.p.map(cardName).join(" ") +
      " (" +
      blackjackTotal(q.p) +
      ") · dealer shows " +
      cardName(q.b[0])
    );
  if (q.game === "hilo") return "Up card: " + cardName(q.card);
  if (q.game === "mines" || q.game === "crash")
    return "Cash-out value · " + fmt(Math.round(q.stake * q.mult)) + " chips";
  return "Awaiting decision";
}
function controls(q) {
  const a = (k, t, off = false) => btn("move/" + q.id + "/" + k, t, off);
  if (q.feature)
    return (
      '<div class="feature">The Betrix has two tapes. Keep the 2× award, or risk half. Decrypt pays 3× on success and 1× on failure. Both outcomes keep line wins.<div class="buttons">' +
      a("bank", "Bank footage") +
      a("decrypt", "Decrypt · 50/50") +
      "</div></div>"
    );
  if (q.game === "bj") return a("hit", "Hit") + a("stand", "Stand");
  if (q.game === "crash")
    return (
      a(
        "send",
        "Send packet · " + Math.min(65, 20 + 4 * q.steps) + "% failure",
      ) + a("cash", "Cash out", q.steps === 0)
    );
  if (q.game === "hilo")
    return (
      a("higher", "Higher", q.card % 13 === 12) +
      a("lower", "Lower", q.card % 13 === 0)
    );
  if (q.game === "mines")
    return (
      '<div class="tiles">' +
      Array.from({ length: 16 }, (_, i) =>
        a(
          "tile-" + i,
          q.safe.includes(i) ? "Clear" : String(i + 1),
          q.safe.includes(i),
        ),
      ).join("") +
      "</div>" +
      a("cash", "Cash out", !q.safe.length)
    );
  return "";
}
function table(g) {
  const q = s.round || (s.last?.game === g ? s.last : null),
    live = !!s.round;
  const options = choices[g] || [],
    pick = picks[g] || options[0];
  return (
    '<div class="layout"><section><div class="tablehead"><small>' +
    tables[g][1] +
    " · Mirage Exchange</small><h1>" +
    tables[g][0] +
    '</h1></div><div class="playfield stage">' +
    (g === "slots"
      ? grid(q)
      : '<div class="fallback">' + esc(roundText(q)) + "</div>") +
    '</div><div class="receipt" role="status"><b>' +
    esc(roundText(q)) +
    "</b>" +
    (q?.returned != null
      ? "<small>Stake " +
        fmt(q.stake) +
        " · Base " +
        fmt(q.base) +
        " · Modifiers " +
        (q.adjust >= 0 ? "+" : "") +
        fmt(q.adjust) +
        " · Returned " +
        fmt(q.returned) +
        " · Net " +
        fmt(q.net) +
        "</small><p>" +
        esc(q.effects.join(" · ")) +
        "</p>"
      : "") +
    '</div><div class="actionbox">' +
    (live
      ? controls(q)
      : '<div class="choices">' +
        options
          .map((o) => btn("pick/" + o, o, false, o === pick ? "sel" : ""))
          .join("") +
        '</div><div class="buttons"><label>Stake <select id="stake">' +
        [100, 250, 500, 1000]
          .map(
            (v) =>
              "<option " +
              (v === stake ? "selected" : "") +
              ">" +
              v +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        btn(
          "wager",
          {
            slots: "Spin reels",
            sicbo: "Roll dice",
            bj: "Deal hand",
            baccarat: "Deal coup",
            plinko: "Drop packet",
          }[g] || "Place wager",
          s.bank < stake || s.turns < 1,
          "primary",
        ) +
        "</div>") +
    '<div class="buttons">' +
    btn("rules", "Table rules") +
    (g === "slots" ? btn("paytable", "Paytable & lines") : "") +
    btn("map", "Cashier & map") +
    "</div></div>" +
    (g === "slots" && q?.hits?.length
      ? '<div class="panel"><h3>Inspect a winning line</h3><div class="chips">' +
        q.hits
          .map((h) =>
            btn(
              "line/" + h.id,
              "Line " +
                (h.id + 1) +
                " · " +
                symbols[h.symbol] +
                " ×" +
                h.count +
                " · " +
                fmt(h.amount),
            ),
          )
          .join("") +
        "</div></div>"
      : "") +
    "</section>" +
    side() +
    "</div>"
  );
}
function render() {
  serial++;
  document.body.classList.toggle("crt", settings.crt);
  $("#nav").innerHTML = nav();
  $("#address").textContent =
    "mirage://velvet-abyss.net/" + (s && s.phase !== "floor" ? s.phase : route);
  let content;
  if (!s)
    content =
      hero(
        "The Velvet<br>Abyss",
        "Eight floors. Twelve turns on the clock. Buy your line back before the house disconnects it.",
        btn("start", "Open a new line", false, "primary") +
          " " +
          btn("load", "Load session"),
      ) +
      '<div class="strip">Cashier bulletin · All wagers use fictional chips. Your session saves on this device.</div>';
  else if (s.phase === "shop") content = market();
  else if (["won", "lost"].includes(s.phase))
    content =
      hero(
        s.phase === "won" ? "Line reclaimed" : "Line dropped",
        "Ransoms paid: " +
          fmt(s.paid) +
          " chips. Closed wagers: " +
          s.serial +
          ". Final bankroll: " +
          fmt(s.bank) +
          ".",
        btn("start", "Dial again", false, "primary"),
      ) +
      '<div class="panel">' +
      log(8) +
      "</div>";
  else content = route === "lobby" ? lobby() : table(route);
  $("#page").innerHTML = (s ? hud() : "") + content;
  const host = $(".stage");
  if (host)
    stage.attach(
      host,
      !s || route === "lobby" || s.phase !== "floor" ? "lobby" : route,
      s?.round || (s?.last?.game === route ? s.last : null),
    );
}
function after() {
  save();
  render();
}
function handle(action) {
  const [a, b, c] = action.split("/");
  if (a === "close") {
    if ($("#dialog").open) $("#dialog").close();
    return;
  }
  if (a === "drawer") {
    document.body.classList.toggle("drawer-open");
    return;
  }
  if (a === "settings") {
    dialog(
      "Navigator options",
      '<div class="buttons">' +
        Object.keys(settings)
          .map((k) =>
            btn(
              "option/" + k,
              {
                crt: "CRT scanlines",
                sfx: "Sound effects",
                music: "Ambient audio",
                rapid: "Quick reels",
              }[k] +
                " · " +
                (settings[k] ? "on" : "off"),
            ),
          )
          .join("") +
        "</div><p>Motion also follows your device’s reduced-motion setting.</p>",
    );
    return;
  }
  if (a === "option") {
    settings[b] = !settings[b];
    try {
      localStorage.setItem(saveKey + "-options", JSON.stringify(settings));
    } catch {}
    if (b === "music") music();
    document.body.classList.toggle("crt", settings.crt);
    handle("settings");
    return;
  }
  if (a === "start") {
    if (!s && hasSave()) {
      dialog(
        "New line",
        "<p>Opening a new run replaces your saved Rewired session.</p>" +
          btn("confirmstart", "Start new run") +
          " " +
          btn("close", "Cancel"),
      );
      return;
    }
    start();
    return;
  }
  if (a === "confirmstart") {
    $("#dialog").close();
    start();
    return;
  }
  if (a === "load") {
    load();
    return;
  }
  if (!s) return;
  if (a === "save") {
    save();
    tell($("#save-status").textContent);
    return;
  }
  if (a === "inventory") {
    dialog("Relics & supplies", inventory());
    return;
  }
  if (a === "log") {
    dialog("Action log", log(100));
    return;
  }
  if (a === "circuit" || a === "routec" || a === "collectc") {
    if (a !== "circuit") {
      circuitMove(s, a === "routec" ? "route" : "collect");
      after();
    }
    const q = s.circuit;
    dialog(
      "Glitch Circuit",
      q
        ? "<p>Recovered pot: <b>" +
            fmt(q.pot) +
            " chips</b>. Hops " +
            q.hops +
            "/3.</p><p>Roll a single die. A one wipes this pot. Two through six add 35 chips per pip. The third successful hop banks the pot automatically. Unclaimed footage expires on a floor transfer.</p>" +
            btn("routec", "Route packet", !!s.round) +
            btn("collectc", "Bank pot", !!s.round)
        : "<p>Complete a countermeasure contract to unlock one bonus route on this floor.</p>" +
            log(2),
    );
    return;
  }
  if (a === "map") {
    dialog("Floor map & contracts", map());
    return;
  }
  if (a === "market") {
    if (s.phase !== "shop")
      tell("Black Market opens after a paid floor transfer.");
    else render();
    return;
  }
  if (a === "rules") {
    dialog(
      tables[route][0] + " · table rules",
      "<p>" +
        tables[route][2] +
        "</p><p>Displayed returns include the stake. Relics and floor effects apply to profitable returns.</p>",
    );
    return;
  }
  if (a === "paytable") {
    dialog("Reelity Check · paytable", paytable());
    return;
  }
  if (a === "line") {
    if ($("#dialog").open) $("#dialog").close();
    stage.highlight(lines[Number(b)]);
    tell(
      "Line " +
        (Number(b) + 1) +
        " · rows " +
        lines[b].map((v) => v + 1).join("–"),
    );
    return;
  }
  if (a === "go" || a === "lobby") {
    if (s.round && s.round.game !== b) {
      tell("Finish this wager before changing rooms.");
      return;
    }
    route = b || "lobby";
    document.body.classList.remove("drawer-open");
    render();
    return;
  }
  if (a === "pick") {
    picks[route] = b;
    render();
    return;
  }
  if (a === "wager") {
    if (performance.now() < lockedUntil) return;
    if (wager(s, route, stake, picks[route] || choices[route]?.[0])) {
      lockedUntil = performance.now() + (settings.rapid ? 240 : 700);
      sound(220);
      after();
      stage.animate(route, settings.rapid);
    }
    return;
  }
  if (a === "move") {
    if (performance.now() < lockedUntil) return;
    move(s, Number(b), c);
    lockedUntil = performance.now() + 160;
    sound(248);
    after();
    return;
  }
  if (
    a === "contract" &&
    !s.round &&
    !s.contract &&
    Object.hasOwn(contracts, b)
  ) {
    s.contract = b;
    s.profitable = [];
    s.lost = false;
    after();
    handle("map");
    return;
  }
  if (a === "transfer" && ready(s) && !s.round) {
    dialog(
      "Ransom transfer",
      "<p>Pay " +
        fmt(s.quota) +
        " chips to clear " +
        floors[s.floor] +
        "?</p>" +
        btn("pay", "Confirm payment") +
        " " +
        btn("close", "Cancel"),
    );
    return;
  }
  if (a === "pay") {
    transfer(s);
    $("#dialog").close();
    route = "lobby";
    after();
    return;
  }
  if (a === "continue" && s.phase === "shop") {
    s.phase = "floor";
    route = "lobby";
    after();
    return;
  }
  if (a === "buy") {
    buy(s, b);
    after();
    return;
  }
  if (a === "use" || a === "relic") {
    const i = Number(b);
    if (a === "use") consume(s, i);
    else if (!s.round && i > 0 && i < s.relics.length)
      [s.relics[i - 1], s.relics[i]] = [s.relics[i], s.relics[i - 1]];
    after();
    if ($("#dialog").open) handle("inventory");
    return;
  }
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-a]");
  if (t && !t.disabled) handle(t.dataset.a);
});
document.addEventListener("change", (e) => {
  if (e.target.id === "stake") stake = Number(e.target.value);
});
const bar = $("dialog header"),
  d = $("#dialog");
let drag;
bar.onpointerdown = (e) => {
  if (e.target.closest("button")) return;
  const box = d.getBoundingClientRect();
  drag = [e.clientX - box.left, e.clientY - box.top];
  bar.setPointerCapture(e.pointerId);
};
bar.onpointermove = (e) => {
  if (!drag) return;
  d.style.margin = "0";
  d.style.inset =
    Math.max(0, Math.min(innerHeight - 45, e.clientY - drag[1])) +
    "px auto auto " +
    Math.max(0, Math.min(innerWidth - d.offsetWidth, e.clientX - drag[0])) +
    "px";
};
bar.onpointerup = bar.onpointercancel = () => (drag = null);
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(render, 100);
});
render();
