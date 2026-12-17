/**
 * @OnlyCurrentDoc
 * Trainer Academy - shared storage. Only this spreadsheet can be touched.
 * Paste into Extensions > Apps Script of the Google Sheet, then
 * Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 */

var KIDS = {
  taiga: { maths: true, target: 7, mathsTarget: 2500, practices: [], practiceGoals: {} },
  leo: { maths: true, target: 7, mathsTarget: 2500, practices: [], practiceGoals: {} },
  yudai: { maths: false, target: 10, mathsTarget: 0, practices: ["latin", "mymaths", "french", "seneca"],
    practiceGoals: { latin: 10000, mymaths: 1500, french: 5000, seneca: 10000 } }
};
// Extra practice types and the name stored in the "site" column.
var PRACTICE_SITES = { latin: "Latin", mymaths: "MyMaths", french: "French", seneca: "Seneca" };
// Seneca is saved as XP (not correct answers): one session can be much more than MAX_CORRECT.
var MAX_PRACTICE_AMOUNT = { seneca: 20000 };
// Practice goals (correct answers), saved as "<kid>.<type>Goal". Only shown as progress, not used for prizes.
var MIN_PRACTICE_GOAL = 10;
var MAX_PRACTICE_GOAL = 100000;
// Day numbers count from Sat 24 Oct 2026 and have no end (about 10 years allowed).
var MAX_DAY = 3650;
var MAX_TITLE = 120;
var MAX_SCORE = 50;
var MAX_CORRECT = 2000;
var MAX_TARGET = 60;
var MIN_MATHS_TARGET = 10;
var MAX_MATHS_TARGET = 20000;
var MAX_FORM = 20000;
var MAX_RANK = 20;
var READ_SITES = ["ReadnQuiz", "Free Book Quiz", "School AR", "No quiz"];
var MATHS_SITE = "Times Tables Rock Stars";
// "mon": national dex number of the Pokémon a record caught, saved once so it can never change later.
// "partner": the Pokémon (id of the record that caught it) that got the experience of a study record.
// "shiny": 1 when the Pokémon a record caught is shiny (saved once, like "mon").
var ENTRY_HEADERS = ["id", "kid", "type", "day", "title", "site", "score", "total", "correct", "createdAt", "mon", "partner", "shiny"];
var MON_COL = 11;
var PARTNER_COL = 12;
var SHINY_COL = 13;
var MAX_ID = 40;
// Pages older than this may work out Pokémon differently, so their changes are refused.
var MIN_CLIENT_GEN = 20;
// Tells pages that this sheet code knows trades (2) and levels, level-up evolutions and Mega Stones (3), the Poké Ball meter (4), all 1,025 Pokémon and regions (5), shiny Pokémon (6), French (7), prize Pokémon (8), no end date, holiday events (9; the parent PIN was dropped on 14 Nov), prize balls from books again (10), school awards (11), gym badges (12), rank legends (13), great weeks (14), Seneca (15), resting Pokémon (17; 16 took them away for good and was never used), Beyblades (18), bonus Beyblades (19), Tera Shards (20), Form Shards (21).
var SERVER_GEN = 21;
// A gym badge or rank legend can give a Beyblade instead of a Pokémon: the row keeps "mon" empty and the Beyblade
// id (1-MAX_BEY, see bey-data.js) in "total". Such rows are only sent to pages from this gen: an older page would
// show the badge as a Pokémon with none.
var BEY_GEN = 18;
var BEY_COL = 8;
// Bonus Beyblades (type "bonus"): extra Beyblades a child may choose, one per reason (the same as BONUS_BEYS in
// index.html). Only sent to pages from BONUS_GEN: an older page would file the row as a book.
var BONUS_BEYS = { taiga: ["Sorry: the times tables bar showed 12,500, but there was no badge there"], yudai: ["Well done: a positive incident in Geography"] };
var BONUS_GEN = 19;
var MAX_BEY = 999;
// Tera Shards (type "shard"): a win reward of 10 shards of one type, paid for by the record that won it.
// Changing a Pokémon's Tera Type (type "tera") spends 50 shards of the new type. Only sent to pages from
// SHARD_GEN: an older page would file the rows as books. The same as SHARDS_PER_REWARD, SHARDS_TO_CHANGE
// and TERA_TYPES in index.html.
var SHARD_GEN = 20;
var SHARDS_PER_REWARD = 10;
var SHARDS_TO_CHANGE = 50;
var TERA_TYPES = ["Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"];
// Form Shards (17 Dec 2026): a win reward of 10 shards like Tera Shards, saved as a "shard" row of the type FORM_SHARD.
// 50 of them change a Pokémon into another form of its species (Alolan, Galarian, Hisuian, Paldean, or back): an
// "evolve" row of the kind "form" (like a level-up evolution, so later evolutions start from the new form). Such rows
// are only sent to pages from FORM_GEN: an older page cannot show the new forms. FORM_GROUPS: each species with its
// regional forms (national dex / form ids), the same as REGIONAL_DATA.groups in regional-data.js.
var FORM_GEN = 21;
var FORM_SHARD = "Form";
var FORM_GROUPS = [[19,10091],[20,10092],[26,10100],[27,10101],[28,10102],[37,10103],[38,10104],[50,10105],[51,10106],[52,10107,10161],[53,10108],[58,10229],[59,10230],[74,10109],[75,10110],[76,10111],[77,10162],[78,10163],[79,10164],[80,10165],[83,10166],[88,10112],[89,10113],[100,10231],[101,10232],[103,10114],[105,10115],[110,10167],[122,10168],[128,10250,10251,10252],[144,10169],[145,10170],[146,10171],[157,10233],[194,10253],[199,10172],[211,10234],[215,10235],[222,10173],[263,10174],[264,10175],[503,10236],[549,10237],[554,10176],[555,10177],[562,10179],[570,10238],[571,10239],[618,10180],[628,10240],[705,10241],[706,10242],[713,10243],[724,10244]];
function sameFormGroup_(a, b) {
  return a !== b && FORM_GROUPS.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; });
}
// Resting Pokémon (types "sleep" and "wake") are only sent to pages from this gen: an older page would file them as books.
var REST_GEN = 17;
var REST_TYPES = ["sleep", "wake"];
var MAX_REASON = 120;
var EVENT_BOOKS = 5;
// Prize Pokémon (type "prize"), one per ball per child once the ball is reached (the books goal, and for children
// with times tables the lower of the two goals): "title" = ball (1-3), "mon" = the legendary chosen (Great and
// Ultra Ball), "score" = the prize record made shiny (Master Ball). They are never caught the normal way and are
// not offered as event Pokémon. The same as TIERS and PRIZE_MONS in index.html.
var PRIZE_PCTS = [100, 150, 200];
var PRIZE_MONS = { 1: [144, 145, 146], 2: [150, 151] };
var SHINY_PRIZE_TIER = 3;
// School awards (type "award"), added by the child and given at once (no grown-up check): "title" = what for,
// "site" = the kind (Certificate for TAIGA and LEO, Positive incident for YUDAI), "score" = the subject,
// "mon" = the Pokémon chosen. At most AWARDS_PER_DAY a day per child, so a double tap cannot add many.
var AWARD_KINDS = { taiga: "Certificate", leo: "Certificate", yudai: "Positive incident" };
var AWARDS_PER_DAY = 3;
var MAX_AWARD_TEXT = 120, MAX_AWARD_SUBJECT = 30;
// Gym badges (type "badge"): one every BADGE_STEPS correct answers in a subject, each with a Pokémon the child
// chooses. "title" = subject, "score" = which badge (1, 2, ...). The same as BADGES in index.html.
var BADGE_STEPS = { maths: 5000, latin: 5000, french: 5000, mymaths: 1000, seneca: 10000 };
// Rank legends (type "legend"): a legendary Pokémon the child chooses at these ranks (0-based like "peak":
// Rank 10, Rank 15 and CHAMPION). "title" = the rank. The same as RANK_LEGENDS in index.html.
var RANK_LEGENDS = [9, 14, 20];
// Great weeks (type "week"): a bonus Pokémon for a week (Monday to Sunday, UK days) with study on every day
// (WEEK_DAYS = 7), from WEEK_FROM, once the week is over. The first week (16 Nov) needed 5 days (WEEK_DAYS_BEFORE).
// A day counts when a book, times tables or practice record was logged on it (the time in its id, like the page).
// "title" = the Monday. The same as in index.html.
var WEEK_FROM = "2026-11-16";
var WEEK_DAYS = 7;
var WEEK_DAYS_BEFORE = { "2026-11-16": 5 };
function weekDays_(week) { return WEEK_DAYS_BEFORE[week] || WEEK_DAYS; }
var STUDY_TYPES = ["read", "maths", "latin", "mymaths", "french", "seneca"];
var BADGE_NAMES = { maths: "Times tables", latin: "Latin", french: "French", mymaths: "MyMaths", seneca: "Seneca" };
var PASS_RATE = 0.8;
var NO_QUIZ = "No quiz";
// Evolutions from a level or a Mega Stone: "title" holds this word instead of the record that paid for it.
var GROWTH_KINDS = ["level", "stone", "form"];

function doGet(e) {
  return json_(snapshot_(Number(e && e.parameter && e.parameter.gen) || 0));
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!(Number(body.gen) >= MIN_CLIENT_GEN)) throw new Error("Old page: please reload");
    if (body.action === "add") addWithReward_(body.entry, body.evolve, body.trade, body.shard);
    else if (body.action === "trade") addTicketTrade_(body.trade);
    else if (body.action === "evolve") addGrowthEvolve_(body.evolve);
    else if (body.action === "tera") addTera_(body.tera);
    else if (body.action === "peak") savePeak_(String(body.kid || ""), Number(body.rank));
    else if (body.action === "freeze") freezeMons_(body.mons);
    else if (body.action === "delete") deleteEntry_(String(body.id || ""));
    else if (body.action === "settings") saveSettings_(String(body.kid || ""), body.settings);
    else if (body.action === "partner") savePartner_(String(body.kid || ""), String(body.partnerId || ""));
    else if (body.action === "parentCheck") { /* no parent PIN any more: an old page asking is just told OK */ }
    else if (body.action === "event") saveEvent_(String(body.start || ""), String(body.end || ""));
    else if (body.action === "eventmon") addEventMon_(body.entry);
    else if (body.action === "prize") addPrize_(body.prize);
    else if (body.action === "award") addAward_(body.entry);
    else if (body.action === "badge") addBadge_(body.entry);
    else if (body.action === "legend") addLegend_(body.entry);
    else if (body.action === "bonusbey") addBonusBey_(body.entry);
    else if (body.action === "week") addWeek_(body.entry);
    else if (body.action === "sleep") addSleep_(body.pin, body.entry);
    else if (body.action === "wake") addWake_(body.pin, body.entry);
    else throw new Error("Unknown action");
    return json_(snapshot_(Number(body.gen)));
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function snapshot_(gen) {
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var entries = rows.filter(function (r) {
    return r[0] !== "" && r[2] !== "release" && (REST_TYPES.indexOf(r[2]) < 0 || gen >= REST_GEN) && (!isBeyRow_(r) || gen >= BEY_GEN) && (r[2] !== "bonus" || gen >= BONUS_GEN) && (r[2] !== "shard" && r[2] !== "tera" || gen >= SHARD_GEN) && (!isFormRow_(r) || gen >= FORM_GEN);
  }).map(function (r) {
    var base = { id: String(r[0]), kid: String(r[1]), type: String(r[2]), day: Number(r[3]), site: String(r[5]), mon: Number(r[MON_COL - 1]) || 0 };
    // When the sheet wrote a book (the holiday event counts books by this, see addEventMon_).
    if (base.type === "read" && r[9] instanceof Date) base.savedAt = r[9].getTime();
    if (base.type === "maths" || PRACTICE_SITES.hasOwnProperty(base.type)) {
      base.correct = Number(r[8]);
      base.partner = String(r[PARTNER_COL - 1] || "");
      base.shiny = r[SHINY_COL - 1] === 1 || r[SHINY_COL - 1] === "1" ? 1 : 0;
    }
    else if (base.type === "evolve") {
      var kind = String(r[4]);
      if (GROWTH_KINDS.indexOf(kind) >= 0) {
        base.kind = kind;
        base.source = "";
        base.to = Number(r[6]) || 0;
        base.from = Number(r[7]) || 0;
        base.stone = Number(r[8]) || 0;
      } else {
        base.kind = "old";
        base.source = kind;
      }
    }
    else if (base.type === "prize") {
      base.tier = Number(r[4]) || 0;
      base.target = String(r[6] || "");
    }
    else if (base.type === "week") {
      // Sent as a "gift" marked week: 1 (like awards), so older pages show it as a prize badge.
      base.type = "gift";
      base.week = cellDay_(r[4], "week");
      base.title = "Great week from " + base.week;
      base.weekBonus = 1;
    }
    else if (base.type === "legend") {
      // Sent as a "gift" marked legend: 1 (like awards and badges), so older pages show it as a prize badge.
      base.type = "gift";
      base.legend = 1;
      base.rank = Number(r[4]) || 0;
      base.title = "Rank " + (base.rank + 1) + " legendary";
      if (isBeyRow_(r)) base.bey = Number(r[BEY_COL - 1]);
    }
    else if (base.type === "badge") {
      // Sent as a "gift" marked badge: 1 (like awards), so older pages show it as a prize badge.
      base.type = "gift";
      base.badge = 1;
      base.subject = String(r[4]);
      base.n = Number(r[6]) || 0;
      base.title = "Gym badge: " + (BADGE_NAMES[base.subject] || base.subject) + " " + String(base.n * (BADGE_STEPS[base.subject] || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      if (isBeyRow_(r)) base.bey = Number(r[BEY_COL - 1]);
    }
    else if (base.type === "award") {
      // Sent as a "gift" marked award: 1, so pages from before awards (gen 9-10) show it as a prize badge with its
      // Pokémon instead of filing it with the books.
      base.type = "gift";
      base.award = 1;
      base.title = String(r[4]);
      base.subject = String(r[6]);
    }
    else if (base.type === "bonus") {
      base.title = String(r[4]);
      base.bey = Number(r[BEY_COL - 1]) || 0;
    }
    else if (base.type === "sleep" || base.type === "wake") {
      // sleep: "site" = the Pokémon (record that caught it); wake: "site" = the sleep it ends. "title" = why.
      base.title = String(r[4]);
    }
    else if (base.type === "trade") {
      base.source = String(r[4]);
      base.get = String(r[6]);
      base.with = String(r[7]);
      base.ticket = Number(r[8]) || 0;
    }
    else if (base.type === "shard") {
      // A Tera Shard reward: "title" = the record that paid for it, "site" = the type, "score" = how many.
      base.source = String(r[4]);
      base.shardType = String(r[5]);
      base.count = Number(r[6]) || 0;
    }
    else if (base.type === "tera") {
      // A Tera Type change: "title" = the new Tera Type, "site" = the Pokémon (record that caught it),
      // "score" = shards spent.
      base.teraType = String(r[4]);
      base.target = String(r[5]);
      base.spent = Number(r[6]) || 0;
    }
    else {
      base.title = cellDay_(r[4], base.type);
      base.score = Number(r[6]);
      base.total = Number(r[7]);
      base.partner = String(r[PARTNER_COL - 1] || "");
      base.shiny = r[SHINY_COL - 1] === 1 || r[SHINY_COL - 1] === "1" ? 1 : 0;
    }
    return base;
  });
  var settings = readSettings_();
  settings.event = readEvent_();
  settings.eventPast = readEventPast_();
  return { ok: true, gen: SERVER_GEN, entries: entries, settings: settings };
}

// Saves a record, and the trade or Tera Shard reward it paid for, all or nothing. Sending the same record twice
// (a retry after a lost reply) does not make a copy.
function addWithReward_(entry, evolve, trade, shard) {
  if (!entry) throw new Error("Missing entry");
  var id = String(entry.id || "").slice(0, 40);
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) { finishReward_(id, entry, trade, shard); return; }
  // A win no longer evolves a Pokémon (evolutions now come from levels and Mega Stones).
  if (evolve) throw new Error("Bad evolution");
  checkPartner_(entry);
  checkReward_(id, entry, trade, shard);
  addEntry_(entry);
  if (trade) addEntry_(trade);
  if (shard) addShardRow_(shard);
}

function checkReward_(id, entry, trade, shard) {
  if (trade) {
    if (trade.type !== "trade" || Number(trade.day) !== Number(entry.day) || !trade.id) throw new Error("Bad trade");
    if (String(trade.kid) !== String(entry.kid)) throw new Error("Bad trade");
    if (String(trade.source || "") !== id) throw new Error("Unknown reward for the trade");
    checkTrade_(trade);
  }
  if (shard) {
    if (shard.type !== "shard" || Number(shard.day) !== Number(entry.day) || !shard.id) throw new Error("Bad Tera Shards");
    if (String(shard.kid) !== String(entry.kid)) throw new Error("Bad Tera Shards");
    if (String(shard.source || "") !== id) throw new Error("Unknown reward for the Tera Shards");
    if ((TERA_TYPES.indexOf(String(shard.shardType)) < 0 && String(shard.shardType) !== FORM_SHARD) || Number(shard.count) !== SHARDS_PER_REWARD) throw new Error("Bad Tera Shards");
  }
}

// The record is already there (a resend). If the save stopped after the record but before its trade or Tera
// Shard row, write that row now (the same checks as a first save). Nothing happens when the record caught a
// Pokémon, already has its reward, or was saved by another kid.
function finishReward_(id, entry, trade, shard) {
  var reward = trade || shard;
  if (!reward) return;
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var rec = null;
  rows.forEach(function (r) { if (String(r[0]) === id) rec = r; });
  if (!rec || String(rec[1]) !== String(entry.kid) || Number(rec[MON_COL - 1]) > 0) return;
  var rid = String(reward.id || "").slice(0, MAX_ID);
  if (rows.some(function (r) {
    return String(r[0]) === rid || ((r[2] === "trade" || r[2] === "shard" || r[2] === "evolve") && String(r[4]) === id);
  })) return;
  // If the reward is no longer possible (the boxes changed), the record stays as it is and the resend still
  // succeeds, so the page never sends the record again as a new one. The ball is then free for the next record.
  try { checkReward_(id, entry, trade, shard); } catch (e) { return; }
  if (trade) addEntry_(trade);
  else addShardRow_(shard);
}

// A Tera Shard reward paid for by a record: "title" = the record, "site" = the type, "score" = how many.
function addShardRow_(s) {
  entriesSheet_().appendRow([String(s.id).slice(0, MAX_ID), String(s.kid), "shard", Number(s.day), String(s.source).slice(0, MAX_ID), String(s.shardType), SHARDS_PER_REWARD, "", "", new Date(), "", "", ""]);
}

// Changing a Pokémon's Tera Type for 50 shards of the new type. Same id twice = one row; the sheet checks
// the box, that the Pokémon is not resting, and that the child has 50 shards of that type to spend.
// "title" = the new Tera Type, "site" = the Pokémon (record that caught it), "score" = shards spent.
function addTera_(x) {
  if (!x || x.type !== "tera") throw new Error("Bad Tera Type");
  var id = String(x.id || "").slice(0, MAX_ID);
  var kid = String(x.kid || "");
  var day = Number(x.day);
  var target = String(x.target || "").slice(0, MAX_ID);
  var type = String(x.teraType || "");
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (TERA_TYPES.indexOf(type) < 0) throw new Error("Bad Tera Type");
  if (owners_()[target] !== kid) throw new Error(NOT_POSSIBLE);
  if (sleeping_()[target]) throw new Error(RESTING);
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  if (shardCount_(kid, type, rows) < SHARDS_TO_CHANGE) throw new Error("Not possible: not enough " + type + " Tera Shards.");
  entriesSheet_().appendRow([id, kid, "tera", day, type, target, SHARDS_TO_CHANGE, "", "", new Date(), "", "", ""]);
}
// Tera Shards of one type a child has: grants (10 each) minus spends (50 per change), never below 0.
function shardCount_(kid, type, rows) {
  var n = 0;
  rows.forEach(function (r) {
    if (String(r[1]) !== kid) return;
    if (r[2] === "shard" && String(r[5]) === type) n += Number(r[6]) || 0;
    if (r[2] === "tera" && String(r[4]) === type) n -= Number(r[6]) || 0;
  });
  return Math.max(0, n);
}

// The partner saved with a study record must be in that child's box now (empty = no experience).
function checkPartner_(x) {
  var partner = String(x.partner || "");
  if (!partner) return;
  if (partner.length > MAX_ID || owners_()[partner] !== String(x.kid)) throw new Error(NOT_POSSIBLE);
  if (sleeping_()[partner]) throw new Error(RESTING);
}
function partnerOf_(x) { return String(x.partner || "").slice(0, MAX_ID); }
// Only a record that caught a Pokémon can be shiny.
function shinyOf_(x) { return x.shiny === 1 && monOf_(x) !== "" ? 1 : ""; }

function isGrowthRow_(r) { return r[2] === "evolve" && GROWTH_KINDS.indexOf(String(r[4])) >= 0; }
function isFormRow_(r) { return r[2] === "evolve" && String(r[4]) === "form"; }

// An evolution from reaching a level, from a Mega Stone, or a form change for 50 Form Shards. The page checks the level and the species
// (the sheet has no Pokémon data); the sheet checks the box, the order of evolutions and the stones.
// "site" = the Pokémon (record that caught it), "score" = new form, "total" = form before, "correct" = stone number.
function addGrowthEvolve_(ev) {
  if (!ev || ev.type !== "evolve" || GROWTH_KINDS.indexOf(ev.kind) < 0) throw new Error("Bad evolution");
  var id = String(ev.id || "").slice(0, MAX_ID);
  var kid = String(ev.kid || "");
  var target = String(ev.target || "").slice(0, MAX_ID);
  var to = Number(ev.to), from = Number(ev.from), day = Number(ev.day);
  if (!id || !KIDS.hasOwnProperty(kid) || !target) throw new Error("Bad evolution");
  if (!isInt_(to) || to <= 0 || to > MAX_FORM || !isInt_(from) || from <= 0 || from > MAX_FORM || to === from) throw new Error("Bad evolution");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (ev.kind === "level" && id !== "lv-" + target + "-" + from) throw new Error("Bad evolution");
  if (ev.kind === "form" && !sameFormGroup_(from, to)) throw new Error("Bad evolution");
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var same = rows.filter(function (r) { return String(r[0]) === id; })[0];
  if (same) {
    // A retry of the same evolution is fine; the same Pokémon evolved differently on another phone is not.
    if (isGrowthRow_(same) && Number(same[6]) === to) return;
    throw new Error(NOT_POSSIBLE);
  }
  if (owners_()[target] !== kid) throw new Error(NOT_POSSIBLE);
  if (sleeping_()[target]) throw new Error(RESTING);
  // Evolutions of one Pokémon (saved by any child) follow each other: this one starts where the last one ended.
  var last = rows.filter(function (r) { return isGrowthRow_(r) && String(r[5]) === target; }).pop();
  if (last && Number(last[6]) !== from) throw new Error(NOT_POSSIBLE);
  // A form change of a Pokémon that has not evolved at all: it must still be the Pokémon its record caught (a page
  // that has not reloaded after a delete would otherwise spend the shards on a form the Pokémon no longer has).
  if (ev.kind === "form" && !last) {
    var caught = rows.filter(function (r) { return String(r[0]) === target; })[0];
    var oldEvolved = rows.some(function (r) { return r[2] === "evolve" && !isGrowthRow_(r) && String(r[5]) === target; });
    if (caught && Number(caught[MON_COL - 1]) > 0 && !oldEvolved && Number(caught[MON_COL - 1]) !== from) throw new Error(NOT_POSSIBLE);
  }
  var stone = "";
  if (ev.kind === "stone") {
    var used = stonesUsed_(kid, rows);
    if (Number(ev.stone) !== used + 1) throw new Error("Not possible: that Mega Stone was already used.");
    if (used >= stonesEarned_(kid)) throw new Error("Not possible: no Mega Stone left.");
    stone = used + 1;
  }
  if (ev.kind === "form" && formShards_(kid, rows) < SHARDS_TO_CHANGE) throw new Error("Not possible: not enough Form Shards.");
  entriesSheet_().appendRow([id, kid, "evolve", day, ev.kind, target, to, from, stone, new Date(), "", ""]);
}

// Form Shards a child has: grants (10 each) minus 50 for each form change they made, never below 0.
function formShards_(kid, rows) {
  var n = 0;
  rows.forEach(function (r) {
    if (String(r[1]) !== kid) return;
    if (r[2] === "shard" && String(r[5]) === FORM_SHARD) n += Number(r[6]) || 0;
    if (isFormRow_(r)) n -= SHARDS_TO_CHANGE;
  });
  return Math.max(0, n);
}

function stonesUsed_(kid, rows) {
  return rows.filter(function (r) { return isGrowthRow_(r) && String(r[1]) === kid && String(r[4]) === "stone"; }).length;
}
// One Mega Stone for each rank reached after Mega Stones started.
function stonesEarned_(kid) {
  var s = readSettings_()[kid];
  if (s.stoneBase === "" || s.peak === "") return 0;
  return Math.max(0, s.peak - s.stoneBase);
}

// A trade paid with a trade ticket (the page counts the tickets). Same id twice = one row.
function addTicketTrade_(trade) {
  if (!trade || trade.type !== "trade") throw new Error("Bad trade");
  var id = String(trade.id || "").slice(0, 40);
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (String(trade.source || "") !== "ticket") throw new Error("Bad trade");
  var kid = String(trade.kid || "");
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  // Each ticket number once: a ticket used on another phone (or a retry of a saved trade) is refused.
  if (Number(trade.ticket) !== ticketsUsed_(kid) + 1) throw new Error("Not possible: that trade ticket was already used.");
  checkTrade_(trade);
  addEntry_(trade);
}

var NOT_POSSIBLE = "Not possible: the Pokémon boxes changed on another phone. Please choose again.";

// The initiator must have the Pokémon they give, and the other child the one they give back, right now.
function checkTrade_(t) {
  var kid = String(t.kid || ""), other = String(t.with || "");
  var give = String(t.give || "").slice(0, 40);
  var get = String(t.get || "").slice(0, 40);
  if (!KIDS.hasOwnProperty(kid) || !KIDS.hasOwnProperty(other) || kid === other) throw new Error("Bad trade");
  if (!give || !get || give === get) throw new Error("Bad trade");
  var owner = owners_();
  if (owner[give] !== kid || owner[get] !== other) throw new Error(NOT_POSSIBLE);
  var asleep = sleeping_();
  if (asleep[give] || asleep[get]) throw new Error(RESTING);
}

// Who has each caught Pokémon now (catch record id -> kid): each record's own child,
// then the trades in sheet order. The page works it out the same way.
function owners_() {
  var owner = {};
  entriesSheet_().getDataRange().getValues().slice(1).forEach(function (r) {
    var type = r[2];
    if (type === "trade") {
      var kid = String(r[1]), give = String(r[5]), get = String(r[6]), other = String(r[7]);
      if (owner[give] === kid && owner[get] === other) {
        owner[give] = other;
        owner[get] = kid;
      }
    } else if (type !== "evolve" && REST_TYPES.indexOf(type) < 0 && r[MON_COL - 1] !== "") owner[String(r[0])] = String(r[1]);
  });
  return owner;
}

function ticketsUsed_(kid) {
  return entriesSheet_().getDataRange().getValues().slice(1).filter(function (r) {
    return r[2] === "trade" && String(r[1]) === kid && String(r[4]) === "ticket";
  }).length;
}

// Saves the caught Pokémon of older records (only where none is saved yet).
function freezeMons_(mons) {
  if (!mons || !mons.length) return;
  var want = {};
  mons.forEach(function (m) {
    var dex = Number(m && m.mon);
    if (m && m.id && isInt_(dex) && dex > 0 && dex <= MAX_FORM) want[String(m.id)] = dex;
  });
  var sheet = entriesSheet_();
  var rows = sheet.getRange(1, 1, sheet.getLastRow(), MON_COL).getValues();
  for (var i = 1; i < rows.length; i++) {
    var id = String(rows[i][0]);
    if (want.hasOwnProperty(id) && rows[i][MON_COL - 1] === "") sheet.getRange(i + 1, MON_COL).setValue(want[id]);
  }
}

function monOf_(x) {
  var dex = Number(x.mon);
  return isInt_(dex) && dex > 0 && dex <= MAX_FORM ? dex : "";
}

function addEntry_(x) {
  if (!x) throw new Error("Missing entry");
  var kid = String(x.kid || "");
  var day = Number(x.day);
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  var id = String(x.id || Utilities.getUuid()).slice(0, 40);

  if (x.type === "maths") {
    var correct = Number(x.correct);
    if (!KIDS[kid].maths) throw new Error("No maths for this kid");
    if (!isInt_(correct) || correct < 0 || correct > MAX_CORRECT) throw new Error("Bad correct answers");
    entriesSheet_().appendRow([id, kid, "maths", day, "", MATHS_SITE, "", "", correct, new Date(), monOf_(x), partnerOf_(x), shinyOf_(x)]);
    return;
  }

  if (PRACTICE_SITES.hasOwnProperty(x.type)) {
    var n = Number(x.correct);
    if (KIDS[kid].practices.indexOf(x.type) < 0) throw new Error("No " + PRACTICE_SITES[x.type] + " for this kid");
    if (!isInt_(n) || n < 0 || n > (MAX_PRACTICE_AMOUNT[x.type] || MAX_CORRECT)) throw new Error("Bad correct answers");
    entriesSheet_().appendRow([id, kid, x.type, day, "", PRACTICE_SITES[x.type], "", "", n, new Date(), monOf_(x), partnerOf_(x), shinyOf_(x)]);
    return;
  }

  // Trade: "site" holds the record id of the Pokémon given, "score" the one received, "total" the other child,
  // "correct" the ticket number, "title" the record that paid for it ("ticket" = a trade ticket).
  // checkTrade_ has already been run by the caller.
  if (x.type === "trade") {
    var src = String(x.source || "").slice(0, 40);
    if (src !== "ticket" && !hasEntry_(src, kid)) throw new Error("Unknown reward for the trade");
    var ticket = src === "ticket" ? Number(x.ticket) : "";
    entriesSheet_().appendRow([id, kid, "trade", day, src, String(x.give).slice(0, 40), String(x.get).slice(0, 40), String(x.with), ticket, new Date(), ""]);
    return;
  }

  var title = String(x.title || "").replace(/\s+/g, " ").trim();
  var score = Number(x.score);
  var total = Number(x.total);
  var site = READ_SITES.indexOf(x.site) >= 0 ? x.site : READ_SITES[0];
  if (!title || title.length > MAX_TITLE) throw new Error("Bad title");
  if (!isInt_(total) || total < 1 || total > MAX_SCORE) throw new Error("Bad total");
  if (!isInt_(score) || score < 0 || score > total) throw new Error("Bad score");
  entriesSheet_().appendRow([id, kid, "read", day, asText_(title), site, score, total, "", new Date(), monOf_(x), partnerOf_(x), shinyOf_(x)]);
}

function rowOf_(id) {
  var sheet = entriesSheet_();
  var ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues();
  for (var i = 1; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 1;
  return 0;
}

function hasEntry_(id, kid) {
  return entriesSheet_().getDataRange().getValues().slice(1).some(function (r) {
    return String(r[0]) === id && String(r[1]) === kid;
  });
}

function deleteEntry_(id) {
  if (!id) throw new Error("Missing id");
  var sheet = entriesSheet_();
  // Also removes the evolution paid for by this record, the Tera Shards paid for by it,
  // and a Tera Type change on the Pokémon it caught (the shards for that change come back).
  var rows = sheet.getRange(1, 1, sheet.getLastRow(), 7).getValues();
  // A record a trade depends on stays: one that paid for a trade, caught a traded Pokémon, or paid for an
  // evolution of a traded Pokémon. Deleting it would change a Pokémon in another child's box.
  var traded = {};
  rows.forEach(function (r) {
    if (r[2] !== "trade") return;
    traded[String(r[5])] = traded[String(r[6])] = true;
    if (String(r[4]) === id) traded[id] = true;
  });
  var paysTraded = rows.some(function (r) { return r[2] === "evolve" && String(r[4]) === id && traded[String(r[5])]; });
  if (traded[id] || paysTraded) throw new Error("Not possible: this record was used in a trade, so it cannot be deleted.");
  // Rest records, and the record that caught a Pokémon that has rested, stay (a grown-up deletes rows in the sheet).
  if (rows.some(function (r) { return REST_TYPES.indexOf(r[2]) >= 0 && String(r[0]) === id; }) ||
      rows.some(function (r) { return r[2] === "sleep" && String(r[5]) === id; })) {
    throw new Error("Not possible: a grown-up put this Pokémon to rest, so this record cannot be deleted.");
  }
  // An old evolution under a later level-up or Mega Stone evolution stays (the later one starts from its form).
  var grown = {};
  rows.forEach(function (r) { if (isGrowthRow_(r)) grown[String(r[5])] = true; });
  if (rows.some(function (r) { return r[2] === "evolve" && String(r[4]) === id && grown[String(r[5])]; })) {
    throw new Error("Not possible: this record evolved a Pokémon that has grown since, so it cannot be deleted.");
  }
  // The Pokémon this record caught has evolved by level or a Mega Stone since: deleting it would lose that
  // Mega Stone and leave the evolution behind.
  if (grown[id]) throw new Error("Not possible: the Pokémon from this record has evolved since, so it cannot be deleted.");
  for (var i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0]) === id || (rows[i][2] === "evolve" && String(rows[i][4]) === id) ||
        (rows[i][2] === "shard" && String(rows[i][4]) === id) || (rows[i][2] === "tera" && String(rows[i][5]) === id)) sheet.deleteRow(i + 1);
  }
}

function saveSettings_(kid, s) {
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!s) throw new Error("Missing settings");
  var target = Number(s.target);
  var mathsTarget = KIDS[kid].maths ? Number(s.mathsTarget) : 0;
  if (!isInt_(target) || target < 1 || target > MAX_TARGET) throw new Error("Bad target");
  if (KIDS[kid].maths && (!isInt_(mathsTarget) || mathsTarget < MIN_MATHS_TARGET || mathsTarget > MAX_MATHS_TARGET)) throw new Error("Bad maths target");
  var goals = s.practiceGoals || {};
  KIDS[kid].practices.forEach(function (type) {
    if (goals[type] === undefined) return;
    var n = Number(goals[type]);
    if (!isInt_(n) || n < MIN_PRACTICE_GOAL || n > MAX_PRACTICE_GOAL) throw new Error("Bad " + PRACTICE_SITES[type] + " goal");
  });
  setSetting_(kid + ".target", target);
  setSetting_(kid + ".mathsTarget", mathsTarget);
  KIDS[kid].practices.forEach(function (type) {
    if (goals[type] !== undefined) setSetting_(kid + "." + type + "Goal", Number(goals[type]));
  });
}

// Highest trainer rank reached. The first one saved is also where trade tickets start.
function savePeak_(kid, rank) {
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(rank) || rank < 0 || rank > MAX_RANK) throw new Error("Bad rank");
  var s = readSettings_()[kid];
  if (s.ticketBase === "") setSetting_(kid + ".ticketBase", rank);
  // Mega Stones count from the peak saved before the first rank this sheet code saves.
  if (s.stoneBase === "") setSetting_(kid + ".stoneBase", s.peak === "" ? rank : s.peak);
  if (s.peak === "" || rank > s.peak) setSetting_(kid + ".peak", rank);
}

// Partner Pokémon shown next to the trainer name, which gets the experience (id of the record that caught it).
function savePartner_(kid, partnerId) {
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!partnerId || partnerId.length > MAX_ID || owners_()[partnerId] !== kid) throw new Error(NOT_POSSIBLE);
  if (sleeping_()[partnerId]) throw new Error(RESTING);
  setSetting_(kid + ".partnerId", partnerId);
}

// The parent PIN lives in Script Properties (PARENT_PIN), never in the page.
// After MAX_PIN_TRIES wrong tries in a row, every PIN is refused for PIN_LOCK_SECONDS. A right PIN starts the count again.
var MAX_PIN_TRIES = 5;
var PIN_LOCK_SECONDS = 15 * 60;
var PIN_FAILS_KEY = "pinFails";
function checkPin_(pin) {
  var want = PropertiesService.getScriptProperties().getProperty("PARENT_PIN");
  if (!want) throw new Error("No parent PIN yet: add PARENT_PIN in Apps Script > Project Settings > Script Properties.");
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get(PIN_FAILS_KEY)) || 0;
  if (fails >= MAX_PIN_TRIES) throw new Error("Too many tries. Wait 15 minutes.");
  if (String(pin || "") !== String(want)) {
    cache.put(PIN_FAILS_KEY, String(fails + 1), PIN_LOCK_SECONDS);
    throw new Error("Wrong PIN");
  }
  cache.remove(PIN_FAILS_KEY);
}

var RESTING = "Not possible: that Pokémon is resting. A grown-up can wake it up.";

// Pokémon resting now: record that caught it -> the sleep row id (a sleep with no wake for it).
function sleeping_() {
  var rows = entriesSheet_().getDataRange().getValues().slice(1), woken = {}, out = {};
  rows.forEach(function (r) { if (r[2] === "wake") woken[String(r[5])] = true; });
  rows.forEach(function (r) { if (r[2] === "sleep" && !woken[String(r[0])]) out[String(r[5])] = String(r[0]); });
  return out;
}
// A rest record from the parent page: the PIN, an id, a child, a day and why (the reason is shown to the child).
function restInput_(pin, x) {
  checkPin_(pin);
  if (!x) throw new Error("Missing entry");
  var out = { id: String(x.id || "").slice(0, MAX_ID), kid: String(x.kid || ""), target: String(x.target || "").slice(0, MAX_ID),
    reason: String(x.reason || "").replace(/\s+/g, " ").trim(), day: Number(x.day) };
  if (!out.id || !KIDS.hasOwnProperty(out.kid) || !out.target) throw new Error("Bad entry");
  if (!out.reason || out.reason.length > MAX_REASON) throw new Error("Please write why (up to " + MAX_REASON + " letters).");
  if (!isInt_(out.day) || out.day < 0 || out.day > MAX_DAY) throw new Error("Bad day");
  return out;
}
// A grown-up puts a Pokémon to rest (type "sleep"): "title" = why, "site" = the Pokémon (record that caught it).
// It stays in the box but cannot be traded, evolved or be the partner until a grown-up wakes it. Only one caught by
// studying (a book, times tables or practice; never a legendary, a prize or an event Pokémon) in that child's box.
function addSleep_(pin, entry) {
  var x = restInput_(pin, entry);
  if (rowOf_(x.id) > 0) return;
  var caught = entriesSheet_().getDataRange().getValues().slice(1).filter(function (r) { return String(r[0]) === x.target; })[0];
  if (!caught || STUDY_TYPES.indexOf(String(caught[2])) < 0) throw new Error("Not possible: only Pokémon caught by studying can rest (not prizes, awards or badges).");
  if (owners_()[x.target] !== x.kid) throw new Error(NOT_POSSIBLE);
  if (sleeping_()[x.target]) throw new Error("Not possible: that Pokémon is already resting.");
  entriesSheet_().appendRow([x.id, x.kid, "sleep", x.day, asText_(x.reason), x.target, "", "", "", new Date(), "", "", ""]);
}
// A grown-up wakes a resting Pokémon (type "wake"): "title" = why, "site" = the sleep row it ends.
function addWake_(pin, entry) {
  var x = restInput_(pin, entry);
  if (rowOf_(x.id) > 0) return;
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var sleep = rows.filter(function (r) { return r[2] === "sleep" && String(r[0]) === x.target; })[0];
  if (!sleep || String(sleep[1]) !== x.kid) throw new Error("Not possible: that Pokémon is not resting.");
  if (rows.some(function (r) { return r[2] === "wake" && String(r[5]) === x.target; })) throw new Error("Not possible: that Pokémon is already awake.");
  entriesSheet_().appendRow([x.id, x.kid, "wake", x.day, asText_(x.reason), x.target, "", "", "", new Date(), "", "", ""]);
}

// Holiday event dates (YYYY-MM-DD, both included). Two empty dates end the event.
function saveEvent_(start, end) {
  var ok = /^\d{4}-\d{2}-\d{2}$/;
  if (start || end) {
    if (!ok.test(start) || !ok.test(end) || start > end) throw new Error("Bad event dates");
  }
  var today = dayKey_(Date.now());
  var cur = readEvent_(), past = readEventPast_();
  var started = !!cur.start && cur.start <= today;
  if (start && past.some(function (w) { return w.start === start; })) throw new Error("That event start was already used");
  if (start && start === cur.start) {
    // Same event, new dates: days already passed stay inside it.
    var floor = started ? (cur.end < today ? cur.end : today) : "";
    if (end < floor) throw new Error("Bad event dates: days already passed stay in the event");
    setSetting_("event.end", end);
    return;
  }
  if (started) {
    // Ending or replacing: the old window stops after today (today is still part of it, so records
    // logged today keep their 2x), or at its own last day if that has gone already.
    var closeAt = cur.end < today ? cur.end : today;
    past.push({ start: cur.start, end: closeAt });
    setSetting_("event.past", JSON.stringify(past));
  }
  setSetting_("event.start", start);
  setSetting_("event.end", end);
}

// Earlier event windows, as [{start,end}] (text dates). Date-like values are turned back into text.
function readEventPast_() {
  var raw = "";
  settingsSheet_().getDataRange().getValues().slice(1).forEach(function (r) { if (r[0] === "event.past") raw = r[1]; });
  var list = [];
  try { list = JSON.parse(String(raw || "[]")); } catch (e) { list = []; }
  if (!Array.isArray(list)) return [];
  function day(v) { return v instanceof Date ? dayKey_(v.getTime()) : String(v || "").slice(0, 10); }
  var ok = /^\d{4}-\d{2}-\d{2}$/;
  return list.map(function (w) { return { start: day(w && w.start), end: day(w && w.end) }; })
    .filter(function (w) { return ok.test(w.start) && ok.test(w.end); });
}

// The family's day is the UK day, whatever time zone the script project is set to.
var DAY_ZONE = "Europe/London";
function dayKey_(ms) {
  return Utilities.formatDate(new Date(ms), DAY_ZONE, "yyyy-MM-dd");
}

// The event Pokémon: once per child per event, after EVENT_BOOKS books passed during it.
// The page picks the species (the sheet has no Pokémon data); the sheet keeps prize legendaries out.
function addEventMon_(x) {
  if (!x) throw new Error("Missing entry");
  var id = String(x.id || "").slice(0, MAX_ID), kid = String(x.kid || ""), mon = Number(x.mon), day = Number(x.day);
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (!isInt_(mon) || mon <= 0 || mon > MAX_FORM || PRIZE_MONS[1].concat(PRIZE_MONS[2]).indexOf(mon) >= 0) throw new Error("Bad Pokémon");
  var ev = readEvent_();
  var today = dayKey_(Date.now());
  if (!ev.start || today < ev.start || today > ev.end) throw new Error("Not possible: no holiday event now.");
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  if (rows.some(function (r) { return r[2] === "event" && String(r[1]) === kid && cellDay_(r[4], "event") === ev.start; })) throw new Error("Not possible: the event Pokémon was already chosen.");
  var books = rows.filter(function (r) {
    if (r[2] !== "read" || String(r[1]) !== kid) return false;
    // The time the sheet wrote the row (the "createdAt" column), not the id the page chose.
    if (!(r[9] instanceof Date)) return false;
    var k = dayKey_(r[9].getTime());
    var passed = r[5] === NO_QUIZ || (Number(r[7]) > 0 && Number(r[6]) / Number(r[7]) >= PASS_RATE);
    return passed && k >= ev.start && k <= ev.end;
  }).length;
  if (books < EVENT_BOOKS) throw new Error("Not possible: " + (EVENT_BOOKS - books) + " more books first.");
  entriesSheet_().appendRow([id, kid, "event", day, ev.start, "Event", "", "", "", new Date(), mon, "", ""]);
}


// A school award the child added: saved at once with the Pokémon they chose. Same id twice = one row.
function addAward_(x) {
  if (!x) throw new Error("Missing entry");
  var id = String(x.id || "").slice(0, MAX_ID), kid = String(x.kid || ""), mon = Number(x.mon), day = Number(x.day);
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (String(x.kind || "") !== AWARD_KINDS[kid]) throw new Error("Bad award");
  var subject = String(x.subject || "").trim(), text = String(x.title || "").trim();
  if (!subject || subject.length > MAX_AWARD_SUBJECT || !text || text.length > MAX_AWARD_TEXT) throw new Error("Bad award");
  if (!isInt_(mon) || mon <= 0 || mon > MAX_FORM || PRIZE_MONS[1].concat(PRIZE_MONS[2]).indexOf(mon) >= 0) throw new Error("Bad Pokémon");
  var today = dayKey_(Date.now());
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var todays = rows.filter(function (r) { return r[2] === "award" && String(r[1]) === kid && r[9] instanceof Date && dayKey_(r[9].getTime()) === today; }).length;
  if (todays >= AWARDS_PER_DAY) throw new Error("Not possible: " + AWARDS_PER_DAY + " awards a day at most. Ask a grown-up.");
  entriesSheet_().appendRow([id, kid, "award", day, asText_(text), AWARD_KINDS[kid], asText_(subject), "", "", new Date(), mon, "", ""]);
}


// The subjects a child earns gym badges in: times tables if they do them, and their practices.
function badgeSubjects_(kid) {
  return (KIDS[kid].maths ? ["maths"] : []).concat(KIDS[kid].practices).filter(function (t) { return BADGE_STEPS.hasOwnProperty(t); });
}
// A gym badge Pokémon. Same id twice = one row; each badge once, and only once its correct answers are reached.
function addBadge_(x) {
  if (!x) throw new Error("Missing entry");
  var id = String(x.id || "").slice(0, MAX_ID), kid = String(x.kid || ""), day = Number(x.day), n = Number(x.n);
  var subject = String(x.subject || "");
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (badgeSubjects_(kid).indexOf(subject) < 0 || !isInt_(n) || n < 1) throw new Error("Bad badge");
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var pick = prizePick_(x, kid, rows);
  var correct = rows.filter(function (r) { return String(r[1]) === kid && r[2] === subject; }).reduce(function (sum, r) { return sum + (Number(r[8]) || 0); }, 0);
  if (n > Math.floor(correct / BADGE_STEPS[subject])) throw new Error("Not possible: that badge is not reached yet.");
  if (rows.some(function (r) { return r[2] === "badge" && String(r[1]) === kid && String(r[4]) === subject && Number(r[6]) === n; })) throw new Error("Not possible: that badge Pokémon was already chosen.");
  entriesSheet_().appendRow([id, kid, "badge", day, subject, "Badge", n, pick.bey, "", new Date(), pick.mon, "", ""]);
}

// A Beyblade row: a gym badge or rank legend that gave a Beyblade (its id in "total") instead of a Pokémon,
// or a bonus Beyblade.
function isBeyRow_(r) {
  return (r[2] === "badge" || r[2] === "legend" || r[2] === "bonus") && Number(r[BEY_COL - 1]) > 0;
}
// A bonus Beyblade (type "bonus"): one of the BONUS_BEYS a child may choose. "title" = why, "total" = the Beyblade.
// Same id twice = one row; never more than the child's BONUS_BEYS.
function addBonusBey_(x) {
  if (!x) throw new Error("Missing entry");
  var id = String(x.id || "").slice(0, MAX_ID), kid = String(x.kid || ""), day = Number(x.day);
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (x.bey === undefined || x.bey === null || x.bey === "") throw new Error("Bad Beyblade");
  var allowed = BONUS_BEYS[kid] || [];
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var used = rows.filter(function (r) { return r[2] === "bonus" && String(r[1]) === kid; }).length;
  if (used >= allowed.length) throw new Error("Not possible: no bonus Beyblade to choose.");
  var pick = prizePick_(x, kid, rows);
  entriesSheet_().appendRow([id, kid, "bonus", day, allowed[used], "Bonus", "", pick.bey, "", new Date(), "", "", ""]);
}
// What a gym badge or rank legend gives: a Pokémon ("mon", never a prize legendary) or a Beyblade ("bey")
// the child does not have yet. The page knows the Beyblades; the sheet only checks the id is a whole number.
function prizePick_(x, kid, rows) {
  if (x.bey !== undefined && x.bey !== null && x.bey !== "") {
    var bey = Number(x.bey);
    if (!isInt_(bey) || bey < 1 || bey > MAX_BEY || Number(x.mon) > 0) throw new Error("Bad Beyblade");
    if (rows.some(function (r) { return isBeyRow_(r) && String(r[1]) === kid && Number(r[BEY_COL - 1]) === bey; })) throw new Error("Not possible: that Beyblade is already yours.");
    return { mon: "", bey: bey };
  }
  var mon = Number(x.mon);
  if (!isInt_(mon) || mon <= 0 || mon > MAX_FORM || PRIZE_MONS[1].concat(PRIZE_MONS[2]).indexOf(mon) >= 0) throw new Error("Bad Pokémon");
  return { mon: mon, bey: "" };
}


// A rank legend Pokémon. Same id twice = one row; each rank once, and only once the saved peak has reached it.
function addLegend_(x) {
  if (!x) throw new Error("Missing entry");
  var id = String(x.id || "").slice(0, MAX_ID), kid = String(x.kid || ""), day = Number(x.day), rank = Number(x.rank);
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (RANK_LEGENDS.indexOf(rank) < 0) throw new Error("Bad rank");
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  var pick = prizePick_(x, kid, rows);
  var peak = readSettings_()[kid].peak;
  if (peak === "" || Number(peak) < rank) throw new Error("Not possible: that rank is not reached yet.");
  if (rows.some(function (r) { return r[2] === "legend" && String(r[1]) === kid && Number(r[4]) === rank; })) throw new Error("Not possible: that legendary was already chosen.");
  entriesSheet_().appendRow([id, kid, "legend", day, rank, "Rank", "", pick.bey, "", new Date(), pick.mon, "", ""]);
}


// Calendar arithmetic on YYYY-MM-DD keys, the same as Rules.addDays and Rules.weekStart in rules.js.
function addDays_(key, n) {
  var p = key.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + d.getUTCDate()).slice(-2);
}
function weekStart_(key) {
  var p = key.split("-").map(Number);
  return addDays_(key, -((new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() + 6) % 7));
}
// Days with study in the week starting on Monday `start` (UK days, from the time in each record's id).
function studyDays_(kid, start, rows) {
  var end = addDays_(start, 6), days = {};
  rows.forEach(function (r) {
    if (String(r[1]) !== kid || STUDY_TYPES.indexOf(r[2]) < 0) return;
    var ms = parseInt(String(r[0]), 10);
    if (!ms) return;
    var k = dayKey_(ms);
    if (k >= start && k <= end) days[k] = true;
  });
  return Object.keys(days).length;
}
// A great week bonus Pokémon. Same id twice = one row; each week once, only after it is over.
function addWeek_(x) {
  if (!x) throw new Error("Missing entry");
  var id = String(x.id || "").slice(0, MAX_ID), kid = String(x.kid || ""), mon = Number(x.mon), day = Number(x.day), week = String(x.week || "");
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || weekStart_(week) !== week || week < WEEK_FROM) throw new Error("Bad week");
  if (!isInt_(mon) || mon <= 0 || mon > MAX_FORM || PRIZE_MONS[1].concat(PRIZE_MONS[2]).indexOf(mon) >= 0) throw new Error("Bad Pokémon");
  if (dayKey_(Date.now()) <= addDays_(week, 6)) throw new Error("Not possible: that week is not over yet.");
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  if (studyDays_(kid, week, rows) < weekDays_(week)) throw new Error("Not possible: fewer than " + weekDays_(week) + " days that week.");
  if (rows.some(function (r) { return r[2] === "week" && String(r[1]) === kid && cellDay_(r[4], "week") === week; })) throw new Error("Not possible: that week's bonus was already caught.");
  // Stored with a leading ' so Sheets keeps it as text (a Date would depend on the spreadsheet's time zone).
  entriesSheet_().appendRow([id, kid, "week", day, "'" + week, "Week", "", "", "", new Date(), mon, "", ""]);
}

// A prize Pokémon. Same id twice = one row; each ball once per child, and only once it is reached.
function addPrize_(p) {
  if (!p || p.type !== "prize") throw new Error("Bad prize");
  var id = String(p.id || "").slice(0, MAX_ID);
  if (!id) throw new Error("Missing id");
  if (rowOf_(id) > 0) return;
  var kid = String(p.kid || ""), tier = Number(p.tier), day = Number(p.day);
  if (!KIDS.hasOwnProperty(kid)) throw new Error("Unknown kid");
  if (!isInt_(day) || day < 0 || day > MAX_DAY) throw new Error("Bad day");
  if (!isInt_(tier) || tier < 1 || tier > PRIZE_PCTS.length) throw new Error("Bad prize");
  var rows = entriesSheet_().getDataRange().getValues().slice(1);
  function isPrize(r) { return r[2] === "prize" && String(r[1]) === kid; }
  if (rows.some(function (r) { return isPrize(r) && Number(r[4]) === tier; })) throw new Error("Not possible: that prize was already chosen.");
  if (prizeTier_(kid, rows) < tier) throw new Error("Not possible: that ball is not reached yet.");
  var mon = "", target = "";
  if (tier === SHINY_PRIZE_TIER) {
    // The Master Ball makes one of the child's own prize Pokémon shiny, while it is in their box.
    target = String(p.target || "").slice(0, MAX_ID);
    var won = rows.some(function (r) { return isPrize(r) && String(r[0]) === target && r[MON_COL - 1] !== ""; });
    if (!won || owners_()[target] !== kid) throw new Error(NOT_POSSIBLE);
  } else {
    mon = Number(p.mon);
    if (PRIZE_MONS[tier].indexOf(mon) < 0) throw new Error("Bad prize");
  }
  entriesSheet_().appendRow([id, kid, "prize", day, tier, "Prize", target, "", "", new Date(), mon, "", ""]);
}

// The highest ball a child has reached (0 = none), worked out like the page: books passed, and for
// children with times tables the lower of the two goals.
function prizeTier_(kid, rows) {
  var s = readSettings_()[kid];
  var mine = rows.filter(function (r) { return String(r[1]) === kid; });
  var books = mine.filter(function (r) {
    return r[2] === "read" && (r[5] === NO_QUIZ || (Number(r[7]) > 0 && Number(r[6]) / Number(r[7]) >= PASS_RATE));
  }).length;
  var pct = Math.floor(books / s.target * 100);
  if (KIDS[kid].maths) {
    var correct = mine.filter(function (r) { return r[2] === "maths"; }).reduce(function (sum, r) { return sum + (Number(r[8]) || 0); }, 0);
    pct = Math.min(pct, Math.floor(correct / s.mathsTarget * 100));
  }
  var tier = 0;
  PRIZE_PCTS.forEach(function (need, i) { if (pct >= need) tier = i + 1; });
  return tier;
}

// Sheets may turn a typed YYYY-MM-DD into a Date; give event dates back as text.
function cellDay_(v, type) {
  if ((type === "event" || type === "week") && v instanceof Date) return dayKey_(v.getTime());
  var s = String(v === null || v === undefined ? "" : v);
  // Sheets hides the leading ' that keeps a week as text; a copy that still shows it is read the same.
  return type === "week" ? s.replace(/^'/, "") : s;
}

function readEvent_() {
  var out = { start: "", end: "" };
  settingsSheet_().getDataRange().getValues().slice(1).forEach(function (r) {
    var v = cellDay_(r[1], "event");
    if (r[0] === "event.start") out.start = v;
    if (r[0] === "event.end") out.end = v;
  });
  return out;
}

function readSettings_() {
  var out = {};
  Object.keys(KIDS).forEach(function (k) {
    var goals = {};
    KIDS[k].practices.forEach(function (type) { goals[type] = KIDS[k].practiceGoals[type]; });
    out[k] = { target: KIDS[k].target, mathsTarget: KIDS[k].mathsTarget, practiceGoals: goals, partnerId: "", ticketBase: "", peak: "", stoneBase: "" };
  });
  settingsSheet_().getDataRange().getValues().slice(1).forEach(function (r) {
    var parts = String(r[0]).split(".");
    if (!out.hasOwnProperty(parts[0]) || r[1] === "") return;
    if (["target", "mathsTarget", "ticketBase", "peak", "stoneBase"].indexOf(parts[1]) >= 0 && isInt_(Number(r[1]))) {
      out[parts[0]][parts[1]] = Number(r[1]);
    }
    if (parts[1] === "partnerId") out[parts[0]].partnerId = String(r[1]).slice(0, MAX_ID);
    var type = /^(\w+)Goal$/.exec(parts[1]);
    var n = Number(r[1]);
    if (type && KIDS[parts[0]].practices.indexOf(type[1]) >= 0 && isInt_(n) && n >= MIN_PRACTICE_GOAL && n <= MAX_PRACTICE_GOAL) {
      out[parts[0]].practiceGoals[type[1]] = n;
    }
  });
  return out;
}

function setSetting_(key, value) {
  var sheet = settingsSheet_();
  var keys = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues();
  for (var i = 1; i < keys.length; i++) {
    if (keys[i][0] === key) {
      sheet.getRange(i + 1, 2, 1, 1).setValues([[value]]);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

function entriesSheet_() {
  var sheet = sheet_("Entries", ENTRY_HEADERS);
  // Keep the header row in step with ENTRY_HEADERS after column changes.
  var header = sheet.getRange(1, 1, 1, ENTRY_HEADERS.length);
  if (header.getValues()[0].join() !== ENTRY_HEADERS.join()) header.setValues([ENTRY_HEADERS]);
  return sheet;
}

function settingsSheet_() {
  return sheet_("Settings", ["key", "value"]);
}

function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// A leading "=" (or +, -, @) would be read as a formula by Sheets, and a title of only digits and date signs
// (like "1/2" or "2026") as a number or a date; "'" keeps it as text.
function asText_(text) {
  return /^[=+\-@]/.test(text) || /^[0-9\s.,\/:%]+$/.test(text) ? "'" + text : text;
}

function isInt_(n) {
  return typeof n === "number" && isFinite(n) && Math.floor(n) === n;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
