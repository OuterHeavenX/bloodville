// game.js - Core engine, UI, state, time loop, map, and scene runner

// ---------- Config ----------

const SAVE_KEY = "bloodville_save";
const SAVE_VERSION = 2;

const TIMES = ["Morning", "Afternoon", "Evening", "Night"];
const AP_PER_SLOT = 3;        // actions available in each time slot
const TRAVEL_AP = 1;          // action points a trip costs
const TRAVEL_ENERGY = 5;
const BLOOD_DECAY = 15;       // blood lost each new day
const HUNGER_WARNING = 25;    // blood at or below this shows a warning
const MAX_BLOOD_DAYS = 3;     // days without feeding before a frenzy
const SLEEP_ENERGY = 50;      // energy regained sleeping at home
const COLLAPSE_ENERGY = 20;   // energy regained when the night ends elsewhere
const REST_ENERGY = 15;
const SUSPICION_DECAY = 2;    // Harrow's suspicion fades a little each quiet day
const FRENZY_SUSPICION = 20;

// Allowed range for each stat. Effects are clamped to these.
const STAT_RANGES = {
  blood: [0, 100],
  energy: [0, 100],
  money: [0, 999999],
  charm: [0, 100],
  strength: [0, 100],
  reputation: [0, 100],
  suspicion: [0, 100],
  actionPoints: [0, AP_PER_SLOT],
  bloodDays: [0, 99]
};

const DEFAULTS = {
  saveVersion: SAVE_VERSION,
  name: "",
  day: 1,
  time: "Morning",
  blood: 40,
  energy: 60,
  money: 120,
  charm: 10,
  strength: 12,
  reputation: 30,
  suspicion: 0,       // how sure Detective Harrow is that you're his killer
  actionPoints: AP_PER_SLOT,
  bloodDays: 0,
  fedToday: false,
  location: "home",
  lastScene: "homeMorning",
  flags: {},          // story flags, set with setFlags on a choice
  relationships: {},  // filled from CHARACTERS in world.js
  events: {},         // { eventId: { count, lastDay } }
  pendingEventChecks: [], // "morning" / "arrive", rolled at the next location scene
  daily: {},          // { choiceKey: day it was last done }, for once-a-day choices
  arcs: {},           // { characterId: { step, lastDay } }, storyline progress
  messages: [],       // phone texts: { id, from, text, day, read }
  hints: {},          // tutorial hints already shown
  // Everyday life (life.js)
  today: null,        // what you've done today, for wants
  wants: [],          // today's small goals
  wantsDay: 0,
  resolve: 0,         // points from wants, spent on perks
  perks: {},
  careers: {},        // { job: shifts worked }
  visited: { home: true },
  townsfolk: [],      // people who come and go (townsfolk.js)
  folkSeq: 0,
  folkStarted: false
};

// A fresh copy of the starting state (DEFAULTS holds nested objects, so
// it must never be assigned directly or it would be shared and mutated).
function freshState() {
  const state = structuredClone(DEFAULTS);
  Object.keys(CHARACTERS).forEach(id => {
    state.relationships[id] = { affection: CHARACTERS[id].affection, lastTalkDay: 0, lastFedDay: -99 };
  });
  return state;
}

const game = freshState();

const portraits = {
  protagonist: "imagine_images/909d874f-6431-4f3c-a1f3-cffb1dced47a.jpg",
  protagonist_sad: "imagine_images/ca652c38-00bf-425b-b29c-7ff9332be825.jpg",
  protagonist_crying: "imagine_images/d164b162-5f1e-4919-b339-cb9df7419f2e.jpg",
  protagonist_laughing: "imagine_images/e113bbf0-1a92-443a-8103-304ea73d4ec7.jpg",
  protagonist_happy: "imagine_images/f629b1ee-68a4-4ad1-bf58-26952cc9c29c.jpg",
  protagonist_angry: "imagine_images/cc17fe39-140e-4cf9-8fa0-0093d045d553.jpg",
  protagonist_annoyed: "imagine_images/784b09d7-98ad-4821-90ed-b7f78b5960dd.jpg",
  stepmom: "imagine_images/6e290cbf-2eb4-4169-a8d0-684b29d2586c.jpg",
  stepmom_happy: "imagine_images/e001c247-18b1-404b-902e-6e7225089843.jpg",
  stepmom_sad: "imagine_images/74ea5d22-27a2-48c6-b660-a52c51a2e637.jpg",
  dad: "imagine_images/bf27d2bd-2a00-4013-8557-b7992f95e666.jpg",
  dad_angry: "imagine_images/e416261d-aee3-4258-944b-15d9d4c76ce7.jpg",
  dad_annoyed: "imagine_images/ce152dd7-1e19-4e43-81b6-9cceccddde6d.jpg",
  sable: "imagine_images/36d9699d-9dd2-427c-95cb-2e49033d64a8.jpg",
  sable_annoyed: "imagine_images/959bdaa6-8263-40a4-8290-6cc7fade9019.jpg",
  nyx: "imagine_images/698bb57c-f277-4e85-82ad-36bf4979cca1.jpg",
  nyx_happy: "imagine_images/9dad643c-bc85-45d3-800d-b86dff0b33a9.jpg",
  stepmom_crying: "imagine_images/1de9da7b-569c-4656-a9a2-7b4442cfb6c8.jpg",
  stepmom_annoyed: "imagine_images/92bf8d85-5f01-465e-ad46-e80c0b71474d.jpg",
  stepmom_angry: "imagine_images/6c2c92c9-14ac-461f-93e2-81eacd466fa0.jpg",
  stepmom_laughing: "imagine_images/ad236d41-adc8-4803-9b18-75696f71fbdb.jpg",
  dad_sad: "imagine_images/68879228-6ea6-4c1a-8c97-fe076da70792.jpg",
  dad_crying: "imagine_images/907625bc-423a-450f-bee1-ad81e89b26b3.jpg",
  dad_happy: "imagine_images/d9ac22d0-80e7-47d9-9ba0-c67d7b297c57.jpg",
  dad_laughing: "imagine_images/eae63b0e-35ce-4a9b-b79d-239676bef39c.jpg",
  sable_crying: "imagine_images/368a4d91-ee6f-4a7a-8924-d2f55c668623.jpg",
  sable_sad: "imagine_images/e21e24c7-e66f-4a40-8237-33b33290dde1.jpg",
  sable_angry: "imagine_images/8aec729b-48b5-4c36-bacf-5742fba08674.jpg",
  sable_laughing: "imagine_images/d53866cb-7b2c-492a-8a05-1cc2a495f766.jpg",
  sable_happy: "imagine_images/f6e2e842-7fb1-4a5a-b933-75c5c4b7ba9a.jpg",
  nyx_sad: "imagine_images/af44cec4-d3a5-41a2-b3c6-05e877f64d79.jpg",
  nyx_annoyed: "imagine_images/b077818b-6307-424b-8926-423c27618f08.jpg",
  nyx_angry: "imagine_images/5e6b0a1f-3292-4396-9e78-838020d0e392.jpg",
  nyx_laughing: "imagine_images/943ba239-55e1-4841-810a-8faef0fac4e7.jpg",
  nyx_crying: "imagine_images/a14113d6-1f11-4eeb-ac4f-cce802049233.jpg",
  harrow: "imagine_images/harrow.jpg",
  harrow_angry: "imagine_images/harrow_angry.jpg",
  harrow_sad: "imagine_images/harrow_sad.jpg",
  townsfolk: "imagine_images/townsfolk.jpg",
  corvin: "imagine_images/corvin.jpg",
  corvin_angry: "imagine_images/corvin_angry.jpg",
  ren: "imagine_images/ren.jpg",
  ren_sad: "imagine_images/ren_sad.jpg",
  mira: "imagine_images/mira.jpg",
  vendor: "imagine_images/vendor.jpg",
  admirer: "imagine_images/admirer.jpg",
  fortune_teller: "imagine_images/fortune_teller.jpg",
  isolde: "imagine_images/isolde.jpg", // not drawn yet: the stage stays empty until it exists
  councilwoman: "imagine_images/councilwoman.jpg"
};

// Expressions: a character's portrait key plus _happy, _sad, _crying,
// _angry, _annoyed or _laughing. Falls back to the neutral portrait.
function portraitFor(id, mood) {
  const base = CHARACTERS[id] ? CHARACTERS[id].portrait : id;
  return mood && portraits[`${base}_${mood}`] ? `${base}_${mood}` : base;
}

// art: background image for every scene at that location. It's tinted by
// time of day in the CSS, so one picture covers morning to night.
// focus: how far across the picture (0% left, 100% right) to keep in view
// when a tall phone screen only shows a slice of it.
const locations = {
  home: { name: "Home", bg: "#1a0f0f", scene: "homeMorning", art: "backgrounds/home.jpg", focus: "48%" },
  college: { name: "Bloodville College", bg: "#0f1a2a", scene: "college", art: "backgrounds/college.jpg", focus: "50%" },
  schoolyard: { name: "School Yard", bg: "#1a2a1a", scene: "schoolyard", art: "backgrounds/schoolyard.jpg", focus: "50%" },
  graveyard: { name: "Graveyard", bg: "#0a0a12", scene: "graveyard", art: "backgrounds/graveyard.jpg", focus: "58%" },
  market: { name: "Dark Market", bg: "#2a1a0a", scene: "market", art: "backgrounds/market.jpg", focus: "72%" },
  friendshouse: { name: "Friend's House", bg: "#1a1a2a", scene: "friendshouse", art: "backgrounds/friendshouse.jpg", focus: "27%" }
};


// ---------- Save / load ----------

function saveGame() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(game));
}

function hasSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    return !!(data && data.name);
  } catch (e) {
    return false;
  }
}

// Saved data is merged onto the defaults, so fields added in later
// versions get their default value when an older save is loaded.
function loadGame() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch (e) {
    console.warn("Bloodville: save data is corrupt, starting fresh.", e);
  }
  const fresh = freshState();
  Object.assign(game, fresh, data || {});
  game.flags = { ...(data && data.flags) };
  game.daily = { ...(data && data.daily) };
  game.arcs = { ...(data && data.arcs) };
  // Keep saved relationships and add any characters introduced since.
  game.relationships = fresh.relationships;
  Object.keys(fresh.relationships).forEach(id => {
    const saved = data && data.relationships && data.relationships[id];
    if (saved) Object.assign(game.relationships[id], saved);
  });
  game.saveVersion = SAVE_VERSION;
  if (!TIMES.includes(game.time)) game.time = TIMES[0];
  Object.keys(STAT_RANGES).forEach(stat => setStat(stat, game[stat]));
}

function newGame(name) {
  Object.assign(game, freshState(), { name });
  saveGame();
}

// ---------- Stats ----------

function setStat(stat, value) {
  const range = STAT_RANGES[stat];
  if (typeof value !== "number" || isNaN(value)) value = DEFAULTS[stat];
  game[stat] = range ? Math.max(range[0], Math.min(range[1], value)) : value;
}

function adjustStat(stat, amount) {
  if (typeof game[stat] !== "number") return;
  const before = stat === "reputation" ? reputationTier().name : null;
  if (stat === "suspicion") window.Life?.onSuspicion(amount);
  setStat(stat, game[stat] + amount);
  if (before && reputationTier().name !== before) {
    note(`Your reputation has changed: people now see you as ${reputationTier().name.toLowerCase()}.`);
  }
}

function reputationTier() {
  return REPUTATION_TIERS.filter(t => game.reputation >= t.min).pop();
}

function applyEffects(effect) {
  if (!effect) return;
  Object.keys(effect).forEach(stat => {
    if (stat === "actionPoints") return; // time is spent with choice.time
    adjustStat(stat, effect[stat]);
    if (stat === "blood" && effect[stat] > 0) feed();
    if (stat === "money") window.Life?.onMoney(effect[stat]);
  });
}

// Everything a choice or check outcome can change.
function applyOutcome(o) {
  if (!o) return;
  applyEffects(o.effect);
  if (o.affection) {
    Object.keys(o.affection).forEach(id => changeAffection(id, o.affection[id]));
  }
  (o.setFlags || []).forEach(f => { game.flags[f] = true; });
}

// Call whenever the player drinks blood.
function feed() {
  window.Life?.onFeed();
  game.fedToday = true;
  game.bloodDays = 0;
}

// ---------- Notices (time passing, hunger warnings) ----------

const pendingNotes = [];

function note(text) {
  pendingNotes.push(text);
}

function flushNotes() {
  return pendingNotes.splice(0);
}

// ---------- Time loop ----------

// Spend action points. When a slot runs out, time moves on.
function spendAP(amount) {
  for (let i = 0; i < amount; i++) {
    game.actionPoints -= 1;
    if (game.actionPoints <= 0) advanceSlot();
  }
}

function advanceSlot() {
  const idx = TIMES.indexOf(game.time);
  if (idx >= TIMES.length - 1) {
    note("Dawn breaks before you make it to bed. You doze wherever you are.");
    endDay(false);
    return;
  }
  game.time = TIMES[idx + 1];
  game.actionPoints = AP_PER_SLOT;
  note(`Time passes. It is now ${game.time}.`);
}

function endDay(sleptAtHome) {
  window.Life?.endOfDay(sleptAtHome);
  game.day += 1;
  queueEventCheck("morning");
  game.time = TIMES[0];
  game.actionPoints = AP_PER_SLOT;
  game.bloodDays = game.fedToday ? 0 : game.bloodDays + 1;
  game.fedToday = false;
  const decay = BLOOD_DECAY - (window.Life?.bloodDecayReduction() || 0);
  adjustStat("blood", -decay);
  adjustStat("energy", (sleptAtHome ? SLEEP_ENERGY : COLLAPSE_ENERGY) + (window.Life?.sleepBonus(sleptAtHome) || 0));
  adjustStat("suspicion", -(SUSPICION_DECAY + (window.Life?.suspicionDecayBonus() || 0)));
  note(`${window.Life ? Life.calendar().weekday + ", day" : "Day"} ${game.day} begins. Your blood thins overnight (-${decay}).`);
  window.Life?.newDay();

  window.Sys?.onNewDay();
  if (game.bloodDays === MAX_BLOOD_DAYS - 1) {
    note(`You have gone ${game.bloodDays} days without feeding. One more and you will lose control.`);
  } else if (game.blood <= HUNGER_WARNING && !isFrenzied()) {
    note("The hunger gnaws at you. You need to feed soon.");
  }
}

function isFrenzied() {
  return game.blood <= 0 || game.bloodDays >= MAX_BLOOD_DAYS;
}

// ---------- Built-in scenes and actions ----------
// A scene with the same name in story.js or es.js takes precedence,
// so writers can replace any of these.

const Builtins = {
  openMap() {
    openMap();
  },

  openStats() {
    openStats();
  },

  returnCurrent() {
    runScene(game.lastScene);
  },

  checkPhone() {
    openPhone();
  },

  buyBlood() {
    if (game.money >= 50) {
      game.money -= 50;
      adjustStat("blood", 30);
      feed();
      showSystem("You drink the synthetic blood. It's thin and cold, but the hunger eases. (+30 blood, -$50)");
    } else {
      showSystem("Not enough money. A bag of synthetic blood costs $50.");
    }
  },

  rest() {
    adjustStat("energy", REST_ENERGY);
    note(`You rest for a while. (+${REST_ENERGY} energy)`);
    advanceSlot();
    afterTimeChange(() => runScene(game.lastScene));
  },

  sleep() {
    if (game.location !== "home") {
      showSystem("You can only sleep at home.");
      return;
    }
    note("You sleep through until morning.");
    endDay(true);
    afterTimeChange(() => runScene(locations.home.scene));
  },

  frenzy() {
    adjustStat("reputation", -15);
    adjustStat("energy", -20);
    adjustStat("suspicion", FRENZY_SUSPICION);
    Object.keys(game.relationships).forEach(id => changeAffection(id, -FRENZY_AFFECTION_LOSS, true));
    setStat("blood", 25);
    feed();
    window.Sys?.sfx("frenzy");
    showScene("#3a0000", { noArt: true });
    showPortrait("protagonist_crying", "left");
    dialogue("", `The hunger takes you. When you come back to yourself there is blood on your hands and a gap in your memory. Someone saw something. People will talk. (-15 reputation, -20 energy, +${FRENZY_SUSPICION} suspicion, -${FRENZY_AFFECTION_LOSS} affection with everyone)`, [
      { text: "Pull yourself together", action: "returnLocation" }
    ]);
    saveGame();
    updateHUD();
  },

  returnLocation() {
    const loc = locations[game.location];
    runScene(loc ? loc.scene : locations.home.scene);
  },

  // After a game over: same name, fresh start.
  restart() {
    newGame(game.name);
    runScene(locations.home.scene);
  }
};

// Run next() unless the hunger has to take over first.
function afterTimeChange(next) {
  if (isFrenzied()) {
    Builtins.frenzy();
  } else {
    next();
  }
}

// portrait (optional) replaces whatever is on screen, e.g. "dad_angry".
function showSystem(text, portrait) {
  if (portrait) {
    showScene(locations[game.location]?.bg || "#111");
    showPortrait(portrait, portrait.startsWith("protagonist") ? "left" : "right");
  }
  dialogue("", text, [{ text: "Continue", action: "returnCurrent" }]);
  saveGame();
  updateHUD();
}

// ---------- Scene rendering ----------
// The screen is a visual-novel stage: the location art fills it, the
// characters stand on the stage (you on the left, whoever you're with on the
// right), and the dialogue dock sits underneath them, never over them.

// Set up the background: colour, the location's art (unless opts.noArt)
// and the time-of-day tint. Clears the characters off the stage.
// opts.establishing marks a location's main scene.
function showScene(bg = "#111", opts = {}) {
  const scene = document.getElementById("scene");
  scene.style.backgroundColor = bg;
  scene.dataset.time = game.time.toLowerCase();
  const art = opts.noArt ? null : locations[game.location]?.art;
  document.getElementById("stage").innerHTML = "";
  stageOpts = opts;
  window.Sys?.onScene(opts);
  if (scene.dataset.art === (art || "") && (!art || scene.classList.contains("has-art"))) return;
  scene.classList.remove("has-art");
  scene.style.backgroundImage = "";
  scene.dataset.art = art || "";
  if (art) {
    // Only switch to the art once it has loaded, so a missing file falls
    // back to the plain colour instead of an empty screen.
    const img = new Image();
    img.onload = () => {
      if (scene.dataset.art !== art) return; // the scene changed meanwhile
      scene.style.backgroundImage = `url("${art}")`;
      scene.style.backgroundPosition = `${locations[game.location]?.focus || "50%"} center`;
      scene.classList.add("has-art");
    };
    img.src = art;
  }
}
let stageOpts = {};

// Who a portrait shows, for the name box.
const PORTRAIT_NAMES = {
  stepmom: "Vespera", dad: "Malrik", sable: "Sable", nyx: "Nyx",
  harrow: "Detective Harrow", townsfolk: "Townsfolk", corvin: "Corvin Ashe",
  ren: "Ren", mira: "Mira Kell", vendor: "Blood vendor", admirer: "Student",
  fortune_teller: "Fortune teller", councilwoman: "Councilwoman", isolde: "Isolde Vane"
};

function portraitName(key) {
  if (!key) return "";
  if (key.startsWith("protagonist")) return game.name || "You";
  return PORTRAIT_NAMES[key.replace(/_(happy|sad|crying|angry|annoyed|laughing)$/, "")] || "";
}

// The cut-out version of a portrait (sprites/<same name>.webp). Falls back
// to the original picture, faded at the edges, if there isn't one.
function spriteSrc(key) {
  const file = portraits[key].split("/").pop().replace(/\.\w+$/, "");
  return `sprites/${file}.webp`;
}

// Put a character on the stage. side: "left" (you) or "right" (others).
function showPortrait(key, side = "right") {
  if (!portraits[key]) return;
  const stage = document.getElementById("stage");
  stage.querySelectorAll(`.sprite.${side}`).forEach(el => el.remove());
  const img = document.createElement("img");
  img.className = `sprite ${side}`;
  img.alt = portraitName(key);
  img.dataset.name = portraitName(key);
  img.src = spriteSrc(key);
  img.onerror = () => {
    if (img.dataset.fallback) return img.remove();
    img.dataset.fallback = "1";
    img.classList.add("boxed");
    img.src = portraits[key];
  };
  stage.appendChild(img);
}

// Fill the stage before a moment is shown: you always stand on the left,
// and at a location's main scene the first person who's there stands on
// the right.
function castStage() {
  const stage = document.getElementById("stage");
  if (stageOpts.noCast) return;
  if (!stage.querySelector(".sprite.left")) showPortrait("protagonist", "left");
  if (stageOpts.establishing && !stage.querySelector(".sprite.right")) {
    const here = presentCharacters()[0];
    if (here) showPortrait(portraitFor(here), "right");
  }
}

// Choices the engine always offers, depending on where you are.
function systemChoices() {
  const extra = [];
  (FEEDING_SOURCES[game.location] || []).forEach(c => {
    if (c.onlyWhenHungry && !isHungry()) return;
    extra.push({ ...c, feeding: true, front: true });
  });
  presentCharacters().forEach(id => {
    const ch = CHARACTERS[id];
    extra.push({ text: `${ch.name} is here (${tierName(id)})`, action: `person:${id}`, person: true, front: true });
  });
  if (window.Townsfolk) extra.push(...Townsfolk.choices());
  (JOBS[game.location] || []).forEach(job => extra.push(jobChoice(job)));
  if (game.location === "home") {
    if (game.flags.caseOpen && !game.flags.caseClosed) {
      extra.push({ text: "Go over what you know about the Kell case", action: "caseNotes", system: true });
    }
    extra.push({ text: "Sleep until morning", action: "sleep", system: true });
  }
  // Story chapters can add choices to a place (see chapter2.js).
  if (typeof locationExtras === "function") extra.push(...locationExtras(game.location));
  if (window.Life) extra.push(...Life.locationChoices(game.location));
  return extra;
}

// Show a moment: its text in the dialogue box, a page at a time, then its
// choices. opts.event marks an event (the name box gets a warning style).
function dialogue(speaker, text, choices, withSystemChoices, opts = {}) {
  window.Life?.checkWants();
  window.Sys?.beforeDialogue(withSystemChoices);
  castStage();
  flushNotes().forEach(toast);
  const box = document.getElementById("choices");
  box.innerHTML = "";
  // Feeding, people and work go first so they're visible without
  // scrolling; other system choices (like Sleep) go last.
  const extra = withSystemChoices ? systemChoices() : [];
  const list = [
    ...extra.filter(c => c.front),
    ...(choices || []).slice(0, 6),
    ...extra.filter(c => !c.front)
  ];
  list.forEach(c => {
    const status = choiceStatus(c);
    const btn = document.createElement("button");
    btn.className = "choice" + (c.system ? " system" : "") + (c.feeding ? " feeding" : "") +
      (c.person ? " person" : "") + (c.work ? " work" : "") + (c.story ? " story" : "");
    fillChoice(btn, c, status);
    btn.disabled = !status.ok;
    btn.onclick = () => handleChoice(c);
    box.appendChild(btn);
  });
  showText(speaker, text, opts);
}

// ---------- Dialogue text ----------

// Split a text into pieces: narration, anything in double quotes (spoken),
// and a stat summary in brackets at the very end, like "(+4 affection)",
// which is shown as a badge.
function parseComicText(text) {
  let body = (text || "").trim();
  let sticker = null;
  const end = body.match(/\s*\(([^()]*)\)\s*$/);
  if (end && /[+-]\$?\d|\bAP\b|affection|reputation|suspicion|clues?\b|ending:|game over/i.test(end[1])) {
    sticker = end[1];
    body = body.slice(0, end.index).trim();
  }
  const parts = [];
  const addCaption = t => {
    t = t.trim();
    if (/[A-Za-z0-9]/.test(t)) parts.push({ type: "caption", text: t });
  };
  const quote = /"([^"]+)"|\u201c([^\u201d]+)\u201d/g;
  let last = 0, m;
  while ((m = quote.exec(body))) {
    addCaption(body.slice(last, m.index));
    parts.push({ type: "speech", text: (m[1] || m[2]).trim() });
    last = quote.lastIndex;
  }
  addCaption(body.slice(last));
  return { parts, sticker };
}

const PAGE_CHARS = 190; // about four lines in the box on a phone

// Cut a long piece into pages at sentence ends.
function paginate(text) {
  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [text];
  const pages = [];
  let cur = "";
  sentences.forEach(sn => {
    if (cur && (cur + sn).length > PAGE_CHARS) { pages.push(cur.trim()); cur = ""; }
    cur += sn;
  });
  if (cur.trim()) pages.push(cur.trim());
  return pages;
}

const talk = { pages: [], index: 0, sticker: null };

function showText(speaker, text, opts) {
  const { parts, sticker } = parseComicText(text);
  const rightName = document.querySelector("#stage .sprite.right")?.dataset.name || "";
  // Lines in quotes are said by the scene's speaker, or else by whoever is
  // standing on the right.
  const voice = speaker || rightName;
  talk.pages = [];
  parts.forEach(part => paginate(part.text).forEach(page => talk.pages.push({
    text: page,
    speech: part.type === "speech",
    name: part.type === "speech" ? voice : ""
  })));
  if (!talk.pages.length) talk.pages.push({ text: "", speech: false, name: "" });
  talk.index = 0;
  talk.sticker = sticker;
  talk.event = !!opts.event;
  talk.eventName = speaker;
  showPage();
}

function showPage() {
  const page = talk.pages[talk.index];
  const last = talk.index >= talk.pages.length - 1;
  const nameBox = document.getElementById("namebox");
  const name = talk.event && talk.index === 0 ? `\u26a0 ${page.name || talk.eventName || "!"}` : page.name;
  nameBox.textContent = name;
  nameBox.className = (name ? "show" : "") + (talk.event && talk.index === 0 ? " event" : "");
  const line = document.getElementById("line");
  line.textContent = page.text;
  line.className = page.speech ? "speech" : "narration";
  const sticker = document.getElementById("sticker");
  sticker.textContent = last && talk.sticker ? talk.sticker : "";
  sticker.className = last && talk.sticker ? "show" : "";
  document.getElementById("game").classList.toggle("reading", !last);
  document.getElementById("textbox").scrollTop = 0;
  // Light up whoever is talking; the other one steps back a little.
  document.querySelectorAll("#stage .sprite").forEach(sp => {
    sp.classList.toggle("speaking", page.speech && sp.dataset.name === page.name);
    sp.classList.toggle("listening", page.speech && !!page.name && sp.dataset.name !== page.name);
  });
  window.Sys?.onPage(page, last);
}

function nextPage() {
  if (talk.index < talk.pages.length - 1) {
    talk.index += 1;
    showPage();
  }
}

function skipPages() {
  talk.index = talk.pages.length - 1;
  showPage();
}

// Time passing, check results and warnings: small pop-ups under the HUD.
function toast(text) {
  const holder = document.getElementById("toasts");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  holder.appendChild(el);
  setTimeout(() => el.classList.add("gone"), 4200);
  setTimeout(() => el.remove(), 4800);
}

document.getElementById("textbox").addEventListener("click", e => {
  if (e.target.id === "skip-btn") skipPages(); else nextPage();
});
document.getElementById("stage").addEventListener("click", nextPage);
document.addEventListener("keydown", e => {
  if ((e.key === " " || e.key === "Enter") && document.getElementById("game").classList.contains("reading")) {
    e.preventDefault();
    nextPage();
  }
});

// Look a scene up in story.js, then es.js, then scenes.js. Returns null if
// none has it. A scene in story.js replaces one of the same name further on.
function findScene(name) {
  for (const book of [window.Story, window.Explicit, window.Scenes]) {
    if (!book || typeof book.getScene !== "function") continue;
    const data = book.getScene(name, game);
    if (data) return data;
  }
  return null;
}

function runScene(sceneName) {
  // "verb:argument" actions, such as "person:nyx"
  const [verb, arg] = sceneName.split(":");
  if (arg && ParamActions[verb]) {
    ParamActions[verb](arg);
    saveGame();
    updateHUD();
    return;
  }
  // Events only interrupt a location's main scene, never a conversation.
  if (sceneName === locations[game.location]?.scene) {
    const event = rollEvents();
    if (event) {
      game.lastScene = sceneName; // where to go once the event is over
      showEvent(event);
      return;
    }
  }
  const data = findScene(sceneName);
  if (data) {
    // A noSystem scene is a moment inside a location, so "Continue" and
    // reloading go back to the location rather than repeating the moment,
    // unless it says keepAsLast (a game over).
    if (!data.noSystem || data.keepAsLast) game.lastScene = sceneName;
    const establishing = sceneName === locations[game.location]?.scene;
    showScene(data.bg || locations[game.location]?.bg || "#111", { establishing });
    if (data.portrait) showPortrait(data.portrait, data.side || "right");
    // noSystem: a scene that's its own moment, without the location's
    // feeding, people and work choices underneath.
    dialogue(data.speaker, data.text, data.choices, !data.noSystem);
  } else if (Builtins[sceneName]) {
    Builtins[sceneName]();
    return;
  } else {
    showMissingScene(sceneName);
  }
  saveGame();
  updateHUD();
}

// Shown when a choice points at a scene nobody has written yet.
// An unwritten location scene still counts as where you are, so "Back"
// and the feeding choices keep working there.
function showMissingScene(sceneName) {
  console.warn(`Bloodville: no scene named "${sceneName}".`);
  const isLocation = Object.values(locations).some(l => l.scene === sceneName);
  const choices = [{ text: "Open the map", action: "openMap" }];
  if (isLocation) {
    game.lastScene = sceneName;
  } else {
    choices.unshift({ text: "Back", action: "returnCurrent" });
  }
  showScene(locations[game.location]?.bg || "#111", { establishing: isLocation });
  dialogue("", `[This scene, ${sceneName}, hasn't been written yet.]`, choices, true);
}

// ---------- Choices ----------

// Choice fields the engine understands (all optional):
//   action:  scene name, "travel_<location>", or a built-in action
//   effect:  { stat: change }, applied when the choice is picked
//   time:    action points the choice costs
//   result:  text shown after the effect, instead of going to a scene
//   affection: { characterId: change }
//   setFlags: ["flagName"], story flags that stay set
//   daily:   "someKey", the choice can only be picked once a day
//   arc:     "characterId", picking it moves that character's storyline on
//   require: { stat: minimum, max: { stat: maximum }, time: ["Evening", "Night"],
//              affection: { characterId: minimum }, flags: ["flagName"] }.
//            If not met, the button is greyed out with the reason
//   check:   { stat, target, hungerBonus, hungerPenalty, reputationMatters },
//            a chance roll.
//            Then success / fail: { effect, text, action } say what happens

function handleChoice(choice) {
  if (!choiceStatus(choice).ok) return;
  window.Sys?.onChoice(choice);
  window.Life?.onChoice(choice);
  if (choice.daily) game.daily[choice.daily] = game.day;
  if (choice.arc) advanceArc(choice.arc);
  applyOutcome(choice);
  if (choice.time) spendAP(choice.time);

  if (isFrenzied()) {
    Builtins.frenzy();
    return;
  }

  if (choice.check) {
    resolveCheck(choice);
    return;
  }

  if (choice.result) {
    showSystem(choice.result, choice.portrait);
    return;
  }

  const action = choice.action;
  if (!action) {
    runScene(game.lastScene);
  } else if (action.startsWith("travel_")) {
    travelTo(action.replace("travel_", ""));
  } else {
    runScene(action);
  }
}

// ---------- Requirements and stat checks ----------

const STAT_LABELS = {
  blood: "Blood", energy: "Energy", money: "Money", charm: "Charm",
  strength: "Strength", reputation: "Reputation", suspicion: "Suspicion"
};

function isHungry() {
  return game.blood <= HUNGER_WARNING || game.bloodDays >= MAX_BLOOD_DAYS - 1;
}

// Is the choice available right now? Returns { ok, reason }.
function choiceStatus(choice) {
  if (choice.disabledReason) return { ok: false, reason: choice.disabledReason };
  if (choice.daily && game.daily[choice.daily] === game.day) {
    return { ok: false, reason: "already done today" };
  }
  const req = choice.require;
  if (!req) return { ok: true };
  for (const key of Object.keys(req)) {
    if (key === "affection") {
      for (const id of Object.keys(req.affection)) {
        if (getAffection(id) < req.affection[id]) {
          return { ok: false, reason: `needs ${CHARACTERS[id]?.name || id} at ${req.affection[id]} affection` };
        }
      }
    } else if (key === "flags") {
      if (!req.flags.every(f => game.flags[f])) return { ok: false, reason: "not yet" };
    } else if (key === "max") {
      for (const stat of Object.keys(req.max)) {
        if (game[stat] > req.max[stat]) {
          return { ok: false, reason: stat === "reputation"
            ? "your reputation is too clean for this"
            : `needs ${STAT_LABELS[stat] || stat} ${req.max[stat]} or less` };
        }
      }
    } else if (key === "time") {
      if (!req.time.includes(game.time)) {
        return { ok: false, reason: `only in the ${req.time.join(" or ").toLowerCase()}` };
      }
    } else if (typeof game[key] === "number" && game[key] < req[key]) {
      const label = key === "money" ? `$${req[key]}` : `${STAT_LABELS[key] || key} ${req[key]}`;
      return { ok: false, reason: `needs ${label}` };
    }
  }
  return { ok: true };
}

// Chance of passing a check, 5–95%. Each point above or below the target
// is worth 3%. Hunger makes some things easier (hunting) and some harder
// (seduction).
function checkChance(check) {
  let chance = 50 + ((game[check.stat] || 0) - check.target) * 3;
  if (isHungry()) chance += (check.hungerBonus || 0) - (check.hungerPenalty || 0);
  if (check.reputationMatters) chance += reputationTier().modifier * 5;
  chance += window.Life?.checkBonus(check) || 0;
  return Math.round(Math.max(5, Math.min(95, chance)));
}

function choiceLabel(choice, status) {
  const tags = choiceTags(choice);
  let label = tags.length ? `${choice.text} (${tags.join(" · ")})` : choice.text;
  if (!status.ok) label += ` — ${status.reason}`;
  return label;
}

function choiceTags(choice) {
  const tags = [];
  if (choice.time) tags.push(`${choice.time} AP`);
  if (choice.check) tags.push(`${STAT_LABELS[choice.check.stat] || choice.check.stat} ${checkChance(choice.check)}%`);
  return tags;
}

// Choice button contents: the text, its cost/odds tags, and why it's locked.
function fillChoice(btn, choice, status) {
  const main = document.createElement("span");
  main.className = "choice-text";
  main.textContent = choice.text;
  btn.appendChild(main);
  choiceTags(choice).forEach(t => {
    const tag = document.createElement("span");
    tag.className = "choice-tag";
    tag.textContent = t;
    btn.appendChild(tag);
  });
  if (!status.ok) {
    const why = document.createElement("span");
    why.className = "choice-reason";
    why.textContent = status.reason;
    btn.appendChild(why);
  }
  btn.setAttribute("aria-label", choiceLabel(choice, status));
}

function resolveCheck(choice) {
  const check = choice.check;
  const chance = checkChance(check);
  const passed = Math.random() * 100 < chance;
  const outcome = (passed ? choice.success : choice.fail) || {};
  window.Sys?.sfx(passed ? "success" : "fail");
  window.Life?.onCheck(passed);
  note(`${STAT_LABELS[check.stat] || check.stat} check (${chance}%): ${passed ? "success" : "failed"}.`);
  applyOutcome(outcome);
  if (isFrenzied()) {
    Builtins.frenzy();
  } else if (outcome.action) {
    runScene(outcome.action);
  } else {
    showSystem(outcome.text || (passed ? "It works." : "It doesn't work."), outcome.portrait);
  }
}

// ---------- Relationships ----------

function getAffection(id) {
  return game.relationships[id]?.affection ?? 0;
}

function tierName(id) {
  const a = getAffection(id);
  return AFFECTION_TIERS.filter(t => a >= t.min).pop().name;
}

function changeAffection(id, amount, quiet) {
  const rel = game.relationships[id];
  if (!rel) return;
  const before = tierName(id);
  rel.affection = Math.max(0, Math.min(100, rel.affection + amount));
  const after = tierName(id);
  if (!quiet && after !== before) {
    note(`${CHARACTERS[id].name} now feels ${after.toLowerCase()} towards you.`);
  }
}

// Characters whose schedule puts them here right now.
function presentCharacters() {
  return Object.keys(CHARACTERS).filter(id =>
    knowsCharacter(id) && CHARACTERS[id].schedule[game.time] === game.location);
}

// Characters with a metFlag only appear once that story flag is set, and
// disappear for good if their goneFlag is.
function knowsCharacter(id) {
  const ch = CHARACTERS[id];
  if (ch.metFlag && !game.flags[ch.metFlag]) return false;
  if (ch.goneFlag && game.flags[ch.goneFlag]) return false;
  return true;
}

function talkedToday(id) {
  return game.relationships[id].lastTalkDay === game.day;
}

function showPerson(id, text, mood) {
  const ch = CHARACTERS[id];
  showScene(locations[game.location]?.bg || "#111");
  showPortrait(portraitFor(id, mood), "right");
  const rel = game.relationships[id];
  const gone = presentCharacters().includes(id) ? null : `${ch.name} has gone`;
  const once = gone || (talkedToday(id) ? `already spent time with ${ch.name} today` : null);
  const daysSinceFed = game.day - rel.lastFedDay;
  let feedBlock = gone;
  const noFeed = Object.keys(ch.noFeed || {}).find(f => game.flags[f]);
  if (!gone && noFeed) {
    feedBlock = ch.noFeed[noFeed];
  } else if (!gone && daysSinceFed < WILLING_FEED_COOLDOWN) {
    feedBlock = `${ch.name} needs ${WILLING_FEED_COOLDOWN - daysSinceFed} more day(s) to recover`;
  }
  dialogue(ch.name, text, [
    ...arcChoices(id),
    ...(typeof personExtras === "function" && !gone ? personExtras(id) : []),
    { text: "Spend time together", time: 1, action: `talk:${id}`, disabledReason: once },
    { text: `Give a gift ($${GIFT_COST})`, time: 1, action: `gift:${id}`, disabledReason: once,
      require: { money: GIFT_COST }, effect: { money: -GIFT_COST } },
    { text: "Ask to feed from them", time: 1, action: `feedFrom:${id}`, feeding: true,
      disabledReason: feedBlock, require: { affection: { [id]: WILLING_FEED_AFFECTION } } },
    { text: "Leave", action: "returnCurrent" }
  ]);
}

// ---------- Character storylines (STORYLINES in storylines.js) ----------

function arcProgress(id) {
  return game.arcs[id] || { step: 0, lastDay: -99 };
}

function advanceArc(id) {
  const a = arcProgress(id);
  game.arcs[id] = { step: a.step + 1, lastDay: game.day };
}

// The next storyline scene for a character, as a choice in their menu.
// Locked (with the reason) until affection is high enough, a day has passed
// since the last one, and the step's own condition is met.
function arcChoices(id) {
  const steps = (typeof STORYLINES !== "undefined" && STORYLINES[id]) || [];
  const a = arcProgress(id);
  const step = steps[a.step];
  if (!step) {
    // Storyline over. After a romance ending, its intimate scene (if es.js
    // has one) can be revisited, once a day.
    const scene = game.flags[`romance_${id}`] && typeof intimateScene === "function" && intimateScene(id);
    return scene ? [{ text: "♥ Spend the night together", time: 1, daily: scene, action: scene, story: true }] : [];
  }
  let reason = null;
  if (getAffection(id) < step.affection) reason = `needs ${step.affection} affection`;
  else if (a.lastDay === game.day) reason = "another day";
  else if (step.locked) reason = step.locked(game);
  return [{
    text: `★ ${step.title}`,
    time: 1,
    arc: id,
    action: step.scene,
    story: true,
    disabledReason: reason
  }];
}

// How a character's opinion of your reputation shifts affection gains.
function reputationShift(id) {
  return reputationTier().modifier * (CHARACTERS[id].reputationTaste || 0);
}

function affectionGain(id, base) {
  return Math.max(0, base + reputationShift(id));
}

function reputationNote(id) {
  const shift = reputationShift(id);
  return shift ? `, ${signed(shift)} from your reputation` : "";
}

function signed(n) {
  return n >= 0 ? `+${n}` : `${n}`;
}

// What a character says about your reputation, only at the extremes.
// Returns { text, mood } or null.
function reputationReaction(id) {
  const ch = CHARACTERS[id];
  if (!ch.reputationLines) return null;
  const mod = reputationTier().modifier;
  const side = mod <= -2 ? "low" : mod >= 1 ? "high" : null;
  if (!side) return null;
  return { text: ch.reputationLines[side], mood: (ch.reputationMoods || {})[side] };
}

const ParamActions = {
  event(id) {
    triggerEvent(id);
  },

  person(id) {
    if (!CHARACTERS[id]) return showMissingScene(`person:${id}`);
    const ch = CHARACTERS[id];
    const status = `(${tierName(id)}, ${getAffection(id)} affection)`;
    const reaction = reputationReaction(id);
    const mood = reaction ? reaction.mood
      : getAffection(id) >= AFFECTION_TIERS[4].min ? "happy" : null;
    showPerson(id, `${reaction ? reaction.text : `${ch.name} is here.`} ${status}`, mood);
  },

  talk(id) {
    const ch = CHARACTERS[id];
    const gain = affectionGain(id, TALK_GAIN + Math.floor(game.charm / 10) + (window.Life?.talkBonus() || 0));
    game.relationships[id].lastTalkDay = game.day;
    window.Life?.onPeople(id);
    const close = getAffection(id) >= AFFECTION_TIERS[2].min;
    const line = Story.random(close ? ch.lines.high : ch.lines.low);
    changeAffection(id, gain);
    const mood = gain === 0 ? "annoyed" : close ? Story.random(["happy", "laughing"]) : "happy";
    showPerson(id, `${line} (${signed(gain)} affection${reputationNote(id)})`, mood);
  },

  gift(id) {
    const ch = CHARACTERS[id];
    game.relationships[id].lastTalkDay = game.day;
    window.Life?.onPeople(id, true);
    const gain = affectionGain(id, GIFT_GAIN);
    changeAffection(id, gain);
    showPerson(id, `You give ${ch.name} a small gift. It's clearly appreciated. (${signed(gain)} affection${reputationNote(id)})`, gain === 0 ? "annoyed" : "happy");
  },

  feedFrom(id) {
    const ch = CHARACTERS[id];
    game.relationships[id].lastFedDay = game.day;
    window.Life?.onPeople(id);
    adjustStat("blood", WILLING_FEED_BLOOD);
    feed();
    showPerson(id, `${ch.feedText} (+${WILLING_FEED_BLOOD} blood)`, ch.feedMood || "happy");
  }
};

// ---------- Events ----------

function queueEventCheck(trigger) {
  if (!game.pendingEventChecks.includes(trigger)) game.pendingEventChecks.push(trigger);
}

// Can this event happen right now? Ignores its chance.
function eventEligible(ev, triggers) {
  if (!triggers.includes(ev.trigger)) return false;
  if (ev.trigger === "morning" && game.time !== TIMES[0]) return false;
  if (ev.location && ev.location !== game.location) return false;
  if (ev.times && !ev.times.includes(game.time)) return false;
  if (ev.maxReputation !== undefined && game.reputation > ev.maxReputation) return false;
  if (ev.minReputation !== undefined && game.reputation < ev.minReputation) return false;
  const log = game.events[ev.id];
  if (log && ev.cooldown && game.day - log.lastDay < ev.cooldown) return false;
  if (log && ev.once) return false;
  for (const id of Object.keys(ev.after || {})) {
    if ((game.events[id]?.count || 0) < ev.after[id]) return false;
  }
  if ((ev.blockedBy || []).some(f => game.flags[f])) return false;
  if (ev.flags && !ev.flags.every(f => game.flags[f])) return false;
  if (ev.minDay && game.day < ev.minDay) return false;
  if (ev.minSuspicion !== undefined && game.suspicion < ev.minSuspicion) return false;
  if (ev.when && !ev.when(game)) return false;
  return true;
}

// Reputation-driven events get more likely the further past their limit
// you are: low-reputation events scale from nothing at maxReputation up to
// `chance` at 0; high-reputation events from a quarter of `chance` at
// minReputation up to `chance` at 100.
function eventChance(ev) {
  if (ev.maxReputation !== undefined) {
    return ev.chance * (1 - game.reputation / (ev.maxReputation + 1));
  }
  if (ev.minReputation !== undefined) {
    const span = Math.max(1, 100 - ev.minReputation);
    return ev.chance * (0.25 + 0.75 * (game.reputation - ev.minReputation) / span);
  }
  return ev.chance;
}

// Roll any queued checks. Returns the event that fires, or null.
// At most one event happens at a time.
function rollEvents() {
  const triggers = game.pendingEventChecks.splice(0);
  if (!triggers.length) return null;
  const eligible = EVENTS.filter(ev => eventEligible(ev, triggers));
  // Shuffle so earlier events in the list don't always win.
  for (let i = eligible.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [eligible[i], eligible[j]] = [eligible[j], eligible[i]];
  }
  // Story turning points (priority: true) go before everything else.
  eligible.sort((a, b) => (b.priority ? 1 : 0) - (a.priority ? 1 : 0));
  return eligible.find(ev => Math.random() < eventChance(ev)) || null;
}

function showEvent(ev) {
  const log = game.events[ev.id] || (game.events[ev.id] = { count: 0, lastDay: 0 });
  log.count += 1;
  log.lastDay = game.day;
  (ev.setFlags || []).forEach(f => { game.flags[f] = true; });
  window.Sys?.sfx("alert");
  showScene(ev.bg || "#1a0606");
  if (ev.portrait) showPortrait(ev.portrait, ev.side || "right");
  const choices = ev.choices.map(c =>
    (c.result || c.check || c.action) ? c : { ...c, action: "returnCurrent" });
  dialogue(ev.speaker, ev.text, choices, false, { event: true });
  saveGame();
  updateHUD();
}

// Start an event directly, ignoring its conditions. Used by the
// "event:<id>" action and handy for testing from the browser console.
function triggerEvent(id) {
  const ev = EVENTS.find(e => e.id === id);
  if (ev) showEvent(ev);
  else showMissingScene(`event:${id}`);
}

// ---------- Jobs ----------

function jobPay(job) {
  const base = job.pay + Math.floor((game[job.payStat] || 0) / 2);
  return Math.round(base * (window.Life?.payMultiplier(job.text) || 1));
}

function jobChoice(job) {
  const pay = jobPay(job);
  const statLabel = (STAT_LABELS[job.payStat] || job.payStat).toLowerCase();
  const require = { time: job.times, energy: job.energy };
  if (job.minReputation) require.reputation = job.minReputation;
  if (job.maxReputation !== undefined) require.max = { reputation: job.maxReputation };
  const effect = { energy: -job.energy, money: pay, [job.payStat]: 1 };
  const summary = [`+$${pay}`, `-${job.energy} energy`, `+1 ${statLabel}`];
  if (job.reputation) {
    effect.reputation = job.reputation;
    summary.push(`${signed(job.reputation)} reputation`);
  }
  const rank = window.Life?.rankName(job.text);
  return {
    text: `Work: ${job.text}${rank ? ` [${rank}]` : ""} (+$${pay})`,
    time: 1,
    work: true,
    jobKey: job.text,
    front: true,
    require,
    effect,
    result: `${job.result} (${summary.join(", ")})`
  };
}

// ---------- HUD and panels ----------

function updateHUD() {
  const locName = locations[game.location]?.name || game.location;
  const pips = "●".repeat(game.actionPoints) + "○".repeat(AP_PER_SLOT - game.actionPoints);
  const date = window.Life ? Life.dateLabel() : `Day ${game.day}`;
  document.getElementById("time").textContent = `${date} · ${game.time} ${pips} · ${locName}`;
  const hungry = isHungry();
  const bloodEl = document.getElementById("blood-indicator");
  bloodEl.textContent = `Blood ${game.blood}`;
  bloodEl.classList.toggle("hungry", hungry);
  window.Sys?.onHUD();
}

function updateStatsPanel() {
  document.getElementById("stats-content").innerHTML = `${window.Life ? Life.statusHtml() : ""}
    <p><b>Blood:</b> ${game.blood}</p><div class="stat-bar"><div class="stat-fill" style="width:${game.blood}%"></div></div>
    <p><b>Energy:</b> ${game.energy}</p><div class="stat-bar"><div class="stat-fill energy" style="width:${game.energy}%"></div></div>
    <p><b>Money:</b> $${game.money}</p>
    <p><b>Charm:</b> ${game.charm}</p>
    <p><b>Strength:</b> ${game.strength}</p>
    <p><b>Reputation:</b> ${game.reputation} (${reputationTier().name})</p>
    <p><b>Police suspicion:</b> ${game.suspicion}</p><div class="stat-bar"><div class="stat-fill suspicion" style="width:${game.suspicion}%"></div></div>
    ${typeof chapterStatus === "function" ? chapterStatus() : ""}
    ${game.flags.caseOpen ? `<p><b>The Kell case:</b> ${game.flags.caseClosed ? "closed" : `${caseClues()}/${CASE_CLUES.length} clues`}</p>` : ""}
    <p><b>Action points:</b> ${game.actionPoints}/${AP_PER_SLOT} (${game.time})</p>
    <p style="color:#c8102e;"><b>Days without blood:</b> ${game.bloodDays}/${MAX_BLOOD_DAYS}</p>
    <p style="color:#555;">Blood drops by ${BLOOD_DECAY} each day. Going ${MAX_BLOOD_DAYS} days without feeding, or running out of blood, sends you into a frenzy.</p>
    <p style="color:#555;">Ways to feed: synthetic blood at the Dark Market, hunting in the Graveyard after dark (Strength), or luring someone away at the College, School Yard or Friend's House after dark (Charm). People who trust you (affection ${WILLING_FEED_AFFECTION}+) may let you feed from them.</p>
  `;
}

function openStats() {
  updateStatsPanel();
  document.getElementById("status-panel").style.display = "flex";
}

function openPhone() {
  const list = document.getElementById("contacts");
  list.innerHTML = "";
  Object.keys(CHARACTERS).filter(knowsCharacter).forEach(id => {
    const ch = CHARACTERS[id];
    const where = Object.keys(ch.schedule)
      .map(t => `${t}: ${locations[ch.schedule[t]]?.name || ch.schedule[t]}`).join(", ");
    const div = document.createElement("div");
    div.className = "contact";
    div.innerHTML = `<p><b></b> <span class="tier"></span></p>
      <div class="stat-bar"><div class="stat-fill affection" style="width:${getAffection(id)}%"></div></div>
      <p class="where"></p>`;
    div.querySelector("b").textContent = ch.name;
    div.querySelector(".tier").textContent = `${tierName(id)} (${getAffection(id)})`;
    div.querySelector(".where").textContent = `Usually around: ${where}`;
    list.appendChild(div);
  });
  // Townsfolk you've got to know.
  (game.townsfolk || []).filter(f => f.met && f.affection >= 20).forEach(f => {
    const div = document.createElement("div");
    div.className = "contact";
    div.innerHTML = `<p><b></b> <span class="tier"></span></p>
      <div class="stat-bar"><div class="stat-fill affection" style="width:${f.affection}%"></div></div>
      <p class="where"></p>`;
    div.querySelector("b").textContent = f.name;
    div.querySelector(".tier").textContent = `(${f.affection})`;
    div.querySelector(".where").textContent = `${ROLES[f.role].label}. Usually around: ${Object.keys(f.schedule).map(t => `${t}: ${locations[f.schedule[t]].name}`).join(", ")}`;
    list.appendChild(div);
  });
  window.Sys?.fillMessages();
  document.getElementById("phone-panel").style.display = "flex";
}

function closePanel(id) {
  document.getElementById(id).style.display = "none";
}

// Where each place is on the town map (backgrounds/map.jpg), as
// [left, top, width, height] in percent of the picture.
const MAP_ART = "backgrounds/map.jpg";
const MAP_SPOTS = {
  home: [16.4, 2.8, 15.6, 30.5],
  college: [53.1, 11.1, 18.8, 22.9],
  graveyard: [74.2, 5.6, 24.2, 30.6],
  schoolyard: [43.8, 41.7, 15.6, 17.4],
  market: [1.6, 52.8, 21.1, 29.2],
  friendshouse: [66.4, 33.3, 10.9, 14.6]
};

function openMap() {
  const container = document.getElementById("map-locations");
  container.innerHTML = "";
  const info = document.createElement("p");
  info.className = "map-info";
  info.textContent = `Tap a place to go there. Travel costs ${TRAVEL_AP} AP and ${TRAVEL_ENERGY} energy. Energy: ${game.energy}`;
  container.appendChild(info);

  // The town map, with the places you can go marked on it. On a narrow
  // screen it scrolls sideways, starting centred on where you are.
  const view = document.createElement("div");
  view.id = "map-view";
  const art = document.createElement("div");
  art.id = "map-art";
  const img = document.createElement("img");
  img.src = MAP_ART;
  img.alt = "Map of Bloodville";
  art.appendChild(img);
  Object.keys(MAP_SPOTS).forEach(key => {
    if (!locations[key]) return;
    const [l, t, w, h] = MAP_SPOTS[key];
    const spot = document.createElement("button");
    spot.className = "map-spot" + (key === game.location ? " here" : "");
    spot.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%`;
    spot.setAttribute("aria-label", key === game.location ? `${locations[key].name} (you are here)` : `Go to ${locations[key].name}`);
    if (key === game.location) {
      spot.disabled = true;
      spot.innerHTML = "<span>You are here</span>";
    } else {
      spot.onclick = () => travelTo(key);
    }
    // Houses get a name plate over the picture's own label.
    if (locations[key].tag) {
      const tag = document.createElement("b");
      tag.className = "map-tag";
      tag.textContent = locations[key].tag;
      spot.appendChild(tag);
    }
    art.appendChild(spot);
  });
  view.appendChild(art);
  container.appendChild(view);

  // The same places as a list, for small screens and screen readers.
  const list = document.createElement("div");
  list.className = "map-list";
  Object.keys(locations).forEach(key => {
    const loc = locations[key];
    const btn = document.createElement("button");
    btn.className = "map-loc";
    btn.textContent = key === game.location ? `${loc.name} (you are here)` : loc.name;
    btn.disabled = key === game.location;
    btn.onclick = () => travelTo(key);
    list.appendChild(btn);
  });
  container.appendChild(list);
  document.getElementById("map-panel").style.display = "flex";

  const here = MAP_SPOTS[game.location];
  if (here) {
    requestAnimationFrame(() => {
      view.scrollLeft = (here[0] + here[2] / 2) / 100 * art.offsetWidth - view.clientWidth / 2;
    });
  }
}

function travelTo(locKey) {
  if (!locations[locKey] || locKey === game.location) return;
  closePanel("map-panel");
  // Going home is always allowed so the player can't get stranded.
  if (game.energy < TRAVEL_ENERGY && locKey !== "home") {
    dialogue("", "You're too exhausted to go anywhere but home. Rest or sleep first.", [
      { text: "Head home", action: "travel_home" },
      { text: "Stay here", action: "returnCurrent" },
    ]);
    return;
  }
  game.location = locKey;
  window.Life?.onTravel(locKey);
  queueEventCheck("arrive");
  adjustStat("energy", -TRAVEL_ENERGY);
  spendAP(TRAVEL_AP);
  afterTimeChange(() => runScene(locations[locKey].scene));
}

// ---------- Title screen ----------

function showTitle() {
  document.getElementById("continue-btn").style.display = hasSave() ? "block" : "none";
  document.getElementById("name-input").value = "";
  document.getElementById("name-entry").style.display = "flex";
}

function hideTitle() {
  document.getElementById("name-entry").style.display = "none";
}

document.getElementById("stats-btn").onclick = openStats;
document.getElementById("phone-btn").onclick = openPhone;
document.getElementById("map-btn").onclick = openMap;
document.getElementById("menu-btn").onclick = () => {
  saveGame();
  if (window.Sys) Sys.openMenu(); else showTitle();
};

document.getElementById("start-btn").onclick = () => {
  if (hasSave() && !confirm("Start a new game? Your current save will be overwritten.")) return;
  const name = document.getElementById("name-input").value.trim() || "Kael";
  newGame(name);
  hideTitle();
  runScene(findScene("intro") ? "intro" : locations.home.scene);
};

document.getElementById("continue-btn").onclick = () => {
  loadGame();
  hideTitle();
  runScene(game.lastScene || locations.home.scene);
};

showTitle();

window.openMap = openMap;
window.triggerEvent = triggerEvent;
window.openStats = openStats;
window.closePanel = closePanel;
