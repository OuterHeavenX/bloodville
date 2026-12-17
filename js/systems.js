// systems.js - Things around the story rather than in it: settings, the
// history log, save slots, auto-play, sound, tutorial hints and phone
// messages. game.js calls in through window.Sys at a few points (a page of
// text shown, a choice picked, a scene drawn, a new day...).
//
// The words of the hints and messages are in world.js (HINTS, MESSAGES).

(function () {
  "use strict";

  const $ = id => document.getElementById(id);

  // ---------- Settings ----------

  const SETTINGS_KEY = "bloodville_settings";
  const settings = Object.assign(
    { textSize: "m", autoSpeed: 2, sound: true, volume: 0.6, music: true, hints: true },
    readJSON(SETTINGS_KEY)
  );

  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key)) || null; } catch (e) { return null; }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    applySettings();
  }

  function applySettings() {
    document.documentElement.dataset.textsize = settings.textSize;
    Sound.applyVolume();
  }

  // ---------- History log ----------
  // Every page of text that was on screen and every choice you picked,
  // this session only.

  const LOG_MAX = 300;
  const history = [];
  let loggedPages = null;
  let loggedIndex = -1;

  function logEntry(entry) {
    history.push(entry);
    if (history.length > LOG_MAX) history.shift();
  }

  // Log every page up to the one on screen (skipping to the end logs the
  // ones in between too).
  function logPages() {
    if (talk.pages !== loggedPages) { loggedPages = talk.pages; loggedIndex = -1; }
    for (let i = loggedIndex + 1; i <= talk.index; i++) {
      const p = talk.pages[i];
      if (p && p.text) logEntry({ name: p.name, text: p.text, speech: p.speech });
    }
    loggedIndex = Math.max(loggedIndex, talk.index);
  }

  function openLog() {
    const list = $("log-list");
    list.innerHTML = "";
    if (!history.length) list.innerHTML = "<p class='muted'>Nothing yet.</p>";
    history.forEach(h => {
      const p = document.createElement("p");
      p.className = h.choice ? "log-choice" : h.speech ? "log-speech" : "log-narration";
      if (h.name) {
        const b = document.createElement("b");
        b.textContent = h.name + ": ";
        p.appendChild(b);
      }
      p.appendChild(document.createTextNode(h.choice ? `\u25b8 ${h.text}` : h.speech ? `\u201c${h.text}\u201d` : h.text));
      list.appendChild(p);
    });
    $("log-panel").style.display = "flex";
    list.scrollTop = list.scrollHeight;
  }

  // ---------- Auto-play ----------

  let autoOn = false;
  let autoTimer = null;

  function scheduleAuto() {
    clearTimeout(autoTimer);
    if (!autoOn || !$("game").classList.contains("reading")) return;
    const page = talk.pages[talk.index];
    const perChar = [60, 40, 24][settings.autoSpeed - 1] || 40;
    autoTimer = setTimeout(nextPage, 1200 + (page?.text.length || 0) * perChar);
  }

  function setAuto(on) {
    autoOn = on;
    $("auto-btn").classList.toggle("on", on);
    scheduleAuto();
  }

  // ---------- Save slots ----------

  const SLOTS = 3;
  const slotKey = n => `bloodville_slot_${n}`;

  function slotInfo(n) {
    const data = readJSON(slotKey(n));
    if (!data || !data.name) return null;
    const where = locations[data.location]?.name || data.location;
    const when = data.savedAt ? new Date(data.savedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "";
    return `${data.name} \u00b7 Day ${data.day} ${data.time} \u00b7 ${where}${when ? ` \u00b7 ${when}` : ""}`;
  }

  function saveToSlot(n) {
    if (slotInfo(n) && !confirm(`Overwrite slot ${n}?`)) return;
    saveGame();
    localStorage.setItem(slotKey(n), JSON.stringify({ ...game, savedAt: Date.now() }));
    toast(`Saved to slot ${n}.`);
    fillSlots();
  }

  function loadSlot(n) {
    const raw = localStorage.getItem(slotKey(n));
    if (!raw) return;
    const data = JSON.parse(raw);
    delete data.savedAt;
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    loadGame();
    history.length = 0;
    closeHint();
    closePanel("menu-panel");
    hideTitle();
    runScene(game.lastScene || locations.home.scene);
    toast(`Loaded slot ${n}.`);
  }

  function inGame() {
    return $("name-entry").style.display === "none" && !!game.name;
  }

  function fillSlots() {
    const box = $("slots");
    box.innerHTML = "";
    for (let n = 1; n <= SLOTS; n++) {
      const info = slotInfo(n);
      const row = document.createElement("div");
      row.className = "slot";
      const label = document.createElement("span");
      label.textContent = `${n}. ${info || "Empty"}`;
      const save = document.createElement("button");
      save.textContent = "Save";
      save.disabled = !inGame();
      save.onclick = () => saveToSlot(n);
      const load = document.createElement("button");
      load.textContent = "Load";
      load.disabled = !info;
      load.onclick = () => loadSlot(n);
      row.append(label, save, load);
      box.appendChild(row);
    }
  }

  // ---------- Menu panel ----------

  function openMenu() {
    fillSlots();
    fillSettings();
    const playing = inGame();
    $("log-open").style.display = playing ? "" : "none";
    $("title-btn").style.display = playing ? "" : "none";
    $("menu-panel").style.display = "flex";
  }

  function choiceRow(label, options, current, onPick) {
    const row = document.createElement("div");
    row.className = "setting";
    const name = document.createElement("span");
    name.textContent = label;
    row.appendChild(name);
    const group = document.createElement("div");
    group.className = "seg";
    options.forEach(([value, text]) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.classList.toggle("on", value === current);
      b.onclick = () => { onPick(value); saveSettings(); fillSettings(); };
      group.appendChild(b);
    });
    row.appendChild(group);
    return row;
  }

  function fillSettings() {
    const box = $("settings");
    box.innerHTML = "";
    box.append(
      choiceRow("Text size", [["s", "S"], ["m", "M"], ["l", "L"]], settings.textSize, v => { settings.textSize = v; }),
      choiceRow("Auto speed", [[1, "Slow"], [2, "Normal"], [3, "Fast"]], settings.autoSpeed, v => { settings.autoSpeed = v; }),
      choiceRow("Sound", [[true, "On"], [false, "Off"]], settings.sound, v => { settings.sound = v; Sound.unlock(); }),
      choiceRow("Music", [[true, "On"], [false, "Off"]], settings.music, v => { settings.music = v; }),
      choiceRow("Tips", [[true, "On"], [false, "Off"]], settings.hints, v => { settings.hints = v; })
    );
    const row = document.createElement("div");
    row.className = "setting";
    row.innerHTML = "<span>Volume</span>";
    const range = document.createElement("input");
    range.type = "range";
    range.min = 0; range.max = 1; range.step = 0.05;
    range.value = settings.volume;
    range.setAttribute("aria-label", "Volume");
    range.oninput = () => { settings.volume = +range.value; saveSettings(); };
    row.appendChild(range);
    box.appendChild(row);
  }

  // ---------- Sound ----------
  // Everything is synthesised with WebAudio: no files to download. Each
  // place has a slow drone of its own, darker at night; effects mark checks,
  // events, a frenzy, new messages and, while you're hungry, a heartbeat.

  const DRONES = {
    title:        { root: 49.0, chord: [1, 1.189, 1.498], cutoff: 500 },
    home:         { root: 55.0, chord: [1, 1.189, 1.498], cutoff: 700 },
    college:      { root: 65.4, chord: [1, 1.26, 1.498], cutoff: 900 },
    schoolyard:   { root: 61.7, chord: [1, 1.26, 1.682], cutoff: 1000 },
    graveyard:    { root: 46.2, chord: [1, 1.059, 1.498], cutoff: 450, wind: true },
    market:       { root: 73.4, chord: [1, 1.189, 1.414], cutoff: 800 },
    friendshouse: { root: 82.4, chord: [1, 1.26, 1.498], cutoff: 1100 },
    frenzy:       { root: 41.2, chord: [1, 1.059, 1.414], cutoff: 380, wind: true }
  };

  const Sound = {
    ctx: null, master: null, music: null, sfx: null, drone: null, droneKey: null, heartTimer: null,

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
        this.music = this.ctx.createGain();
        this.music.connect(this.master);
        this.sfx = this.ctx.createGain();
        this.sfx.connect(this.master);
        this.applyVolume();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      this.setDrone(this.wantedDrone());
    },

    applyVolume() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(settings.sound ? settings.volume : 0, t, 0.1);
      this.music.gain.setTargetAtTime(settings.music ? 0.32 : 0, t, 0.3);
      this.sfx.gain.setTargetAtTime(0.7, t, 0.05);
    },

    wantedDrone() {
      if ($("name-entry").style.display !== "none") return "title";
      if ($("scene").style.backgroundColor === "rgb(58, 0, 0)") return "frenzy";
      return `${game.location}:${game.time === "Evening" || game.time === "Night" ? "night" : "day"}`;
    },

    noiseBuffer() {
      if (this._noise) return this._noise;
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return (this._noise = buf);
    },

    setDrone(key) {
      if (!this.ctx || key === this.droneKey) return;
      this.droneKey = key;
      const ctx = this.ctx, t = ctx.currentTime;
      if (this.drone) {
        const old = this.drone;
        old.gain.gain.setTargetAtTime(0, t, 0.8);
        setTimeout(() => old.nodes.forEach(n => { try { n.stop(); } catch (e) { /* already stopped */ } }), 4000);
      }
      const [place, part] = key.split(":");
      const spec = DRONES[place] || DRONES.home;
      const night = part === "night";
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, t, 1.5);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = spec.cutoff * (night ? 0.6 : 1);
      filter.Q.value = 4;
      filter.connect(gain);
      gain.connect(this.music);
      // A slow sweep of the filter makes the drone breathe.
      const lfo = ctx.createOscillator();
      const lfoAmt = ctx.createGain();
      lfo.frequency.value = 0.07;
      lfoAmt.gain.value = spec.cutoff * 0.35;
      lfo.connect(lfoAmt).connect(filter.frequency);
      lfo.start();
      const nodes = [lfo];
      spec.chord.forEach((ratio, i) => {
        [-4, 4].forEach(cents => {
          const o = ctx.createOscillator();
          o.type = i === 0 ? "sawtooth" : "triangle";
          o.frequency.value = spec.root * ratio * (night && i === 2 ? 0.5 : 1);
          o.detune.value = cents;
          const g = ctx.createGain();
          g.gain.value = i === 0 ? 0.11 : 0.07;
          o.connect(g).connect(filter);
          o.start();
          nodes.push(o);
        });
      });
      if (spec.wind || night) {
        const n = ctx.createBufferSource();
        n.buffer = this.noiseBuffer();
        n.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 500;
        bp.Q.value = 0.8;
        const g = ctx.createGain();
        g.gain.value = 0.05;
        n.connect(bp).connect(g).connect(gain);
        n.start();
        nodes.push(n);
      }
      this.drone = { gain, nodes };
    },

    // A short note: frequency (or [from, to]), length, wave type, level.
    tone(freq, len, type = "sine", level = 0.3, delay = 0) {
      if (!this.ctx || !settings.sound) return;
      const ctx = this.ctx, t = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      o.type = type;
      const [f0, f1] = Array.isArray(freq) ? freq : [freq, freq];
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(this.sfx);
      o.start(t);
      o.stop(t + len + 0.05);
    },

    noise(len, level = 0.3, freq = 800, delay = 0) {
      if (!this.ctx || !settings.sound) return;
      const ctx = this.ctx, t = ctx.currentTime + delay;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer();
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(level, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      n.connect(f).connect(g).connect(this.sfx);
      n.start(t);
      n.stop(t + len + 0.05);
    },

    play(name) {
      switch (name) {
        case "tick": this.tone(1400, 0.04, "square", 0.04); break;
        case "success": this.tone(523, 0.18, "triangle", 0.25); this.tone(784, 0.3, "triangle", 0.25, 0.12); break;
        case "fail": this.tone([140, 70], 0.45, "sawtooth", 0.18); this.noise(0.2, 0.15, 300); break;
        case "alert":
          this.tone(440, 0.35, "square", 0.08); this.tone(466, 0.35, "square", 0.08);
          this.tone(330, 0.5, "square", 0.06, 0.18); break;
        case "frenzy":
          this.noise(1.2, 0.45, 1200); this.tone([220, 40], 1.4, "sawtooth", 0.3);
          this.tone([233, 42], 1.4, "sawtooth", 0.2); break;
        case "message": this.tone(1318, 0.12, "sine", 0.15); this.tone(1760, 0.2, "sine", 0.15, 0.1); break;
        case "heart": this.tone([70, 45], 0.16, "sine", 0.5); this.tone([65, 40], 0.18, "sine", 0.35, 0.22); break;
      }
    },

    // While you're hungry, a heartbeat under everything; faster when it's bad.
    heartbeat(on, fast) {
      const period = fast ? 750 : 1300;
      if (on && this.heartTimer && this.heartPeriod === period) return;
      clearInterval(this.heartTimer);
      this.heartTimer = null;
      if (!on || !this.ctx) return;
      this.heartPeriod = period;
      this.heartTimer = setInterval(() => this.play("heart"), period);
    }
  };

  // Browsers only allow sound after the player has touched the page.
  document.addEventListener("pointerdown", () => Sound.unlock(), true);
  document.addEventListener("keydown", () => Sound.unlock(), true);

  // ---------- Tutorial hints ----------
  // HINTS (world.js): { id, when(game) -> bool, text }. Each is shown once,
  // in a card above the dialogue, the first time its condition holds.

  let hintShowing = false;

  function maybeHint(atLocation) {
    if (!settings.hints || hintShowing || typeof HINTS === "undefined" || !inGame()) return;
    const hint = HINTS.find(h => !game.hints[h.id] && (!h.atLocation || atLocation) && h.when(game));
    if (!hint) return;
    game.hints[hint.id] = true;
    hintShowing = true;
    $("hint-text").textContent = hint.text;
    $("hint").classList.add("show");
    $("game").classList.add("hinting");
  }

  function closeHint() {
    hintShowing = false;
    $("hint").classList.remove("show");
    $("game").classList.remove("hinting");
  }

  // ---------- Phone messages ----------
  // MESSAGES (world.js): { id, from, when(game) -> bool, text }. Checked each
  // morning; each arrives once. A text can also be a function of game.

  function checkMessages() {
    if (typeof MESSAGES === "undefined") return;
    const have = new Set(game.messages.map(m => m.id));
    MESSAGES.forEach(m => {
      if (have.has(m.id) || !m.when(game)) return;
      const text = typeof m.text === "function" ? m.text(game) : m.text;
      game.messages.push({ id: m.id, from: m.from, text, day: game.day, read: false });
      note(`\ud83d\udcf1 New message from ${m.from}.`);
      Sound.play("message");
    });
  }

  function unread() {
    return game.messages.filter(m => !m.read).length;
  }

  function fillMessages() {
    const box = $("messages");
    box.innerHTML = "";
    const list = game.messages.slice().reverse();
    if (!list.length) box.innerHTML = "<p class='muted'>No messages.</p>";
    list.forEach(m => {
      const div = document.createElement("div");
      div.className = "msg" + (m.read ? "" : " unread");
      const head = document.createElement("p");
      head.className = "msg-from";
      head.textContent = `${m.from} \u00b7 Day ${m.day}`;
      const body = document.createElement("p");
      body.textContent = m.text;
      div.append(head, body);
      box.appendChild(div);
      m.read = true;
    });
    saveGame();
    updateHUD();
  }

  // ---------- Hooks called from game.js ----------

  window.Sys = {
    settings,
    history,
    openMenu,
    openLog,
    fillMessages,
    checkMessages,

    onPage(page, last) {
      logPages();
      if (last) clearTimeout(autoTimer); else scheduleAuto();
    },

    onChoice(choice) {
      logEntry({ choice: true, text: (choice.text || "").replace(/\s*\(.*\)\s*$/, "") });
      Sound.play("tick");
    },

    sfx(name) {
      Sound.play(name);
    },

    onScene() {
      // The frenzy colour is set just before this is called.
      setTimeout(() => Sound.setDrone(Sound.wantedDrone()), 0);
    },

    onHUD() {
      const n = unread();
      $("phone-btn").dataset.badge = n ? String(n) : "";
      const hungry = isHungry();
      Sound.heartbeat(hungry && settings.sound, game.bloodDays >= MAX_BLOOD_DAYS - 1 || game.blood <= 10);
    },

    onNewDay() {
      checkMessages();
    },

    beforeDialogue(atLocation) {
      maybeHint(atLocation);
    }
  };

  // ---------- Wiring ----------

  $("log-btn").addEventListener("click", e => { e.stopPropagation(); openLog(); });
  $("auto-btn").addEventListener("click", e => { e.stopPropagation(); setAuto(!autoOn); });
  $("log-open").onclick = () => { closePanel("menu-panel"); openLog(); };
  $("title-btn").onclick = () => { closePanel("menu-panel"); closeHint(); setAuto(false); saveGame(); showTitle(); Sound.setDrone("title"); };
  $("load-btn").onclick = openMenu;
  $("hint-ok").onclick = e => { e.stopPropagation(); closeHint(); };
  $("hint-off").onclick = e => { e.stopPropagation(); settings.hints = false; saveSettings(); closeHint(); };

  applySettings();
})();
