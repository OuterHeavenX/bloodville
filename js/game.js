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

// Allowed range for each stat. Effects are clamped to these.
const STAT_RANGES = {
  blood: [0, 100],
  energy: [0, 100],
  money: [0, 999999],
  charm: [0, 100],
  strength: [0, 100],
  reputation: [0, 100],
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
  reputation: 5,
  actionPoints: AP_PER_SLOT,
  bloodDays: 0,
  fedToday: false,
  location: "home",
  lastScene: "homeMorning"
};

const game = { ...DEFAULTS };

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
  nyx_happy: "imagine_images/9dad643c-bc85-45d3-800d-b86dff0b33a9.jpg"
};

const locations = {
  home: { name: "Home", bg: "#1a0f0f", scene: "homeMorning" },
  college: { name: "Bloodville College", bg: "#0f1a2a", scene: "college" },
  schoolyard: { name: "School Yard", bg: "#1a2a1a", scene: "schoolyard" },
  graveyard: { name: "Graveyard", bg: "#0a0a12", scene: "graveyard" },
  market: { name: "Dark Market", bg: "#2a1a0a", scene: "market" },
  friendshouse: { name: "Friend's House", bg: "#1a1a2a", scene: "friendshouse" }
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
  Object.assign(game, DEFAULTS, data || {});
  game.saveVersion = SAVE_VERSION;
  if (!TIMES.includes(game.time)) game.time = TIMES[0];
  Object.keys(STAT_RANGES).forEach(stat => setStat(stat, game[stat]));
}

function newGame(name) {
  Object.assign(game, DEFAULTS, { name });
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
  setStat(stat, game[stat] + amount);
}

function applyEffects(effect) {
  if (!effect) return;
  Object.keys(effect).forEach(stat => {
    if (stat === "actionPoints") return; // time is spent with choice.time
    adjustStat(stat, effect[stat]);
    if (stat === "blood" && effect[stat] > 0) feed();
  });
}

// Call whenever the player drinks blood.
function feed() {
  game.fedToday = true;
  game.bloodDays = 0;
}

// ---------- Notices (time passing, hunger warnings) ----------

const pendingNotes = [];

function note(text) {
  pendingNotes.push(text);
}

function flushNotes() {
  const el = document.getElementById("notice");
  el.innerHTML = "";
  pendingNotes.splice(0).forEach(t => {
    const p = document.createElement("p");
    p.textContent = t;
    el.appendChild(p);
  });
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
  game.day += 1;
  game.time = TIMES[0];
  game.actionPoints = AP_PER_SLOT;
  game.bloodDays = game.fedToday ? 0 : game.bloodDays + 1;
  game.fedToday = false;
  adjustStat("blood", -BLOOD_DECAY);
  adjustStat("energy", sleptAtHome ? SLEEP_ENERGY : COLLAPSE_ENERGY);
  note(`Day ${game.day} begins. Your blood thins overnight (-${BLOOD_DECAY}).`);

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
    setStat("blood", 25);
    feed();
    showScene("#3a0000");
    dialogue("", "The hunger takes you. When you come back to yourself there is blood on your hands and a gap in your memory. Someone saw something. People will talk. (-15 reputation, -20 energy)", [
      { text: "Pull yourself together", action: "returnLocation" }
    ]);
    saveGame();
    updateHUD();
  },

  returnLocation() {
    const loc = locations[game.location];
    runScene(loc ? loc.scene : locations.home.scene);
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

function showSystem(text) {
  dialogue("", text, [{ text: "Continue", action: "returnCurrent" }]);
  saveGame();
  updateHUD();
}

// ---------- Scene rendering ----------

function showScene(bg = "#111") {
  const scene = document.getElementById("scene");
  scene.style.background = bg;
  scene.innerHTML = "";
}

function showPortrait(key, side = "right") {
  if (!portraits[key]) return;
  const img = document.createElement("img");
  img.src = portraits[key];
  img.className = "character-portrait";
  img.style[side] = "5%";
  img.onerror = () => img.remove(); // hide missing images instead of a broken icon
  document.getElementById("scene").appendChild(img);
}

// Choices the engine always offers, depending on where you are.
function systemChoices() {
  const extra = [];
  if (game.location === "home") {
    extra.push({ text: "Sleep until morning", action: "sleep", system: true });
  }
  return extra;
}

function dialogue(speaker, text, choices, withSystemChoices) {
  flushNotes();
  document.getElementById("speaker").textContent = speaker || "";
  document.getElementById("text").textContent = text;
  const box = document.getElementById("choices");
  box.innerHTML = "";
  const list = (choices || []).slice(0, 6);
  if (withSystemChoices) list.push(...systemChoices());
  list.forEach(c => {
    const btn = document.createElement("button");
    btn.className = c.system ? "choice system" : "choice";
    btn.textContent = c.time ? `${c.text} (${c.time} AP)` : c.text;
    btn.onclick = () => handleChoice(c);
    box.appendChild(btn);
  });
}

// Look a scene up in story.js, then es.js. Returns null if neither has it.
function findScene(name) {
  for (const book of [window.Story, window.Explicit]) {
    if (!book || typeof book.getScene !== "function") continue;
    const data = book.getScene(name, game);
    if (data) return data;
  }
  return null;
}

function runScene(sceneName) {
  const data = findScene(sceneName);
  if (data) {
    game.lastScene = sceneName;
    showScene(data.bg || locations[game.location]?.bg || "#111");
    if (data.portrait) showPortrait(data.portrait, data.side || "right");
    dialogue(data.speaker, data.text, data.choices, true);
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
function showMissingScene(sceneName) {
  console.warn(`Bloodville: no scene named "${sceneName}".`);
  showScene(locations[game.location]?.bg || "#111");
  dialogue("", `[This scene ("${sceneName}") hasn't been written yet.]`, [
    { text: "Back", action: "returnCurrent" },
    { text: "Open the map", action: "openMap" }
  ], true);
}

// ---------- Choices ----------

function handleChoice(choice) {
  applyEffects(choice.effect);
  if (choice.time) spendAP(choice.time);

  if (isFrenzied()) {
    Builtins.frenzy();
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

// ---------- HUD and panels ----------

function updateHUD() {
  const locName = locations[game.location]?.name || game.location;
  const pips = "●".repeat(game.actionPoints) + "○".repeat(AP_PER_SLOT - game.actionPoints);
  document.getElementById("time").textContent = `Day ${game.day} · ${game.time} ${pips} · ${locName}`;
  const hungry = game.blood <= HUNGER_WARNING || game.bloodDays >= MAX_BLOOD_DAYS - 1;
  const bloodEl = document.getElementById("blood-indicator");
  bloodEl.textContent = `Blood ${game.blood}`;
  bloodEl.classList.toggle("hungry", hungry);
}

function updateStatsPanel() {
  document.getElementById("stats-content").innerHTML = `
    <p><b>Blood:</b> ${game.blood}</p><div class="stat-bar"><div class="stat-fill" style="width:${game.blood}%"></div></div>
    <p><b>Energy:</b> ${game.energy}</p><div class="stat-bar"><div class="stat-fill energy" style="width:${game.energy}%"></div></div>
    <p><b>Money:</b> $${game.money}</p>
    <p><b>Charm:</b> ${game.charm}</p>
    <p><b>Strength:</b> ${game.strength}</p>
    <p><b>Reputation:</b> ${game.reputation}</p>
    <p><b>Action points:</b> ${game.actionPoints}/${AP_PER_SLOT} (${game.time})</p>
    <p style="color:#ff4d4d;"><b>Days without blood:</b> ${game.bloodDays}/${MAX_BLOOD_DAYS}</p>
    <p style="color:#888;">Blood drops by ${BLOOD_DECAY} each day. Going ${MAX_BLOOD_DAYS} days without feeding, or running out of blood, sends you into a frenzy.</p>
  `;
}

function openStats() {
  updateStatsPanel();
  document.getElementById("status-panel").style.display = "flex";
}

function openPhone() {
  document.getElementById("phone-panel").style.display = "flex";
}

function closePanel(id) {
  document.getElementById(id).style.display = "none";
}

function openMap() {
  const container = document.getElementById("map-locations");
  container.innerHTML = "";
  const info = document.createElement("p");
  info.style.color = "#888";
  info.textContent = `Travel costs ${TRAVEL_AP} AP and ${TRAVEL_ENERGY} energy. Energy: ${game.energy}`;
  container.appendChild(info);
  Object.keys(locations).forEach(key => {
    const loc = locations[key];
    const btn = document.createElement("button");
    btn.className = "map-loc";
    btn.textContent = key === game.location ? `${loc.name} (you are here)` : loc.name;
    btn.disabled = key === game.location;
    btn.onclick = () => travelTo(key);
    container.appendChild(btn);
  });
  document.getElementById("map-panel").style.display = "flex";
}

function travelTo(locKey) {
  if (!locations[locKey] || locKey === game.location) return;
  closePanel("map-panel");
  // Going home is always allowed so the player can't get stranded.
  if (game.energy < TRAVEL_ENERGY && locKey !== "home") {
    showSystem("You're too exhausted to go anywhere but home. Rest or sleep first.");
    return;
  }
  game.location = locKey;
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
  showTitle();
};

document.getElementById("start-btn").onclick = () => {
  if (hasSave() && !confirm("Start a new game? Your current save will be overwritten.")) return;
  const name = document.getElementById("name-input").value.trim() || "Kael";
  newGame(name);
  hideTitle();
  runScene(locations.home.scene);
};

document.getElementById("continue-btn").onclick = () => {
  loadGame();
  hideTitle();
  runScene(game.lastScene || locations.home.scene);
};

showTitle();

window.openMap = openMap;
window.openStats = openStats;
window.closePanel = closePanel;
