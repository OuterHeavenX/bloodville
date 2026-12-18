// life.js - The everyday, endless part of Bloodville: the stories end, life
// doesn't.
//
//   Calendar   weekdays, seasons and the moon, with weekly happenings and
//              holidays.
//   Wants      three small goals every morning. Each one done earns a point
//              of Resolve; all three earn a bonus point.
//   Perks      permanent upgrades bought with Resolve (in Stats).
//   Careers    every job has ranks: more shifts, more pay.
//   Home       things to buy for the house that change your days.
//   Upkeep     affection fades if you ignore people for too long.
//
// game.js calls in through window.Life. Loaded after houses.js.

// ---------- Calendar ----------

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SEASONS = ["Autumn", "Winter", "Spring", "Summer"];
const SEASON_DAYS = 28;  // one moon a season
const FULL_MOON = 14;    // day of the season's moon
const NEW_MOON = 28;

function calendar(day = game.day) {
  const seasonDay = ((day - 1) % SEASON_DAYS) + 1;
  return {
    weekday: WEEKDAYS[(day - 1) % 7],
    season: SEASONS[Math.floor((day - 1) / SEASON_DAYS) % 4],
    year: Math.floor((day - 1) / (SEASON_DAYS * 4)) + 1,
    seasonDay,
    fullMoon: seasonDay === FULL_MOON,
    newMoon: seasonDay === NEW_MOON
  };
}

// Holidays: one a season, on a fixed day of it.
const HOLIDAYS = [
  { season: "Autumn", day: 27, name: "Hallows' Eve",
    text: "Hallows' Eve. The whole town is in costume tonight, and nobody looks twice at fangs. Feeding is easier after dark." },
  { season: "Winter", day: 21, name: "the Longest Night",
    text: "The Longest Night: the sun barely bothers rising. You wake rested, and the town lights candles in every window." },
  { season: "Spring", day: 7, name: "the Founders' Fair",
    text: "The Founders' Fair fills the school yard with stalls and music. A good day to be seen helping out." },
  { season: "Summer", day: 18, name: "Midsummer",
    text: "Midsummer, the shortest night of the year. The sun is brutal and the nights fly by. Stay in the shade." }
];

function holiday(day = game.day) {
  const c = calendar(day);
  return HOLIDAYS.find(h => h.season === c.season && h.day === c.seasonDay) || null;
}

// Things that happen on certain days of every week.
const WEEKLY = {
  Wednesday: "It's Wednesday: the Dark Market does a two-for-one on synthetic blood.",
  Friday: "Friday. Everyone's out tonight, and people are easier to lure after dark.",
  Saturday: "Saturday night, the busiest night in Bloodville. People are easier to lure after dark.",
  Sunday: "Sunday. Vespera is making dinner for the whole family this evening, and attendance is 'not optional'."
};

// ---------- Perks ----------

// Each perk has levels: the effect grows with the level, and each level
// costs more (cost x the level you're buying), so there's always something
// to work towards. lvl(id) is the level you have, 0 if none.
const PERKS = {
  nightOwl:     { name: "Night Owl", cost: 3, max: 3, text: l => `+${10 * l} energy whenever you sleep at home.` },
  slowBurn:     { name: "Slow Burn", cost: 5, max: 3, text: l => `Your blood drains ${3 * l} less each night.` },
  silverTongue: { name: "Silver Tongue", cost: 4, max: 3, text: l => `+${6 * l}% on every Charm check.` },
  ironGrip:     { name: "Iron Grip", cost: 4, max: 3, text: l => `+${6 * l}% on every Strength check.` },
  lowProfile:   { name: "Low Profile", cost: 4, max: 3, text: l => `Suspicion fades ${2 * l} faster each day.` },
  socialite:    { name: "Socialite", cost: 4, max: 3, text: l => `+${l} affection whenever you spend time with someone.` },
  workaholic:   { name: "Workaholic", cost: 3, max: 3, text: l => `+${10 * l}% pay at every job.` },
  charmer:      { name: "Lasting Impression", cost: 8, max: 1, text: () => "Affection never fades when you're away." }
};

const lvl = id => Number(game.perks[id]) || 0;

// ---------- Home ----------

const HOME_ITEMS = {
  curtains: { name: "Blackout curtains", cost: 150, text: "+10 energy when you sleep at home." },
  fridge:   { name: "A second fridge, just for you", cost: 250, text: "Keep blood at home: stock it for $40 a bag." },
  bag:      { name: "Punching bag", cost: 200, text: "Train strength at home, once a day." },
  records:  { name: "Record player", cost: 120, text: "Practise charm at home in the evening, once a day." },
  cameras:  { name: "Security cameras", cost: 300, text: "Suspicion fades 1 faster each day: you know who's watching the house." },
  coffin:   { name: "A proper coffin", cost: 400, text: "+15 energy when you sleep at home. Vespera has opinions." }
};

const owns = id => !!game.flags[`owns_${id}`];

// ---------- Careers ----------

const CAREER_RANKS = ["New", "Regular", "Trusted", "Senior", "Head"];
const SHIFTS_PER_RANK = 6;

function careerRank(jobKey) {
  return Math.min(CAREER_RANKS.length - 1, Math.floor((game.careers[jobKey] || 0) / SHIFTS_PER_RANK));
}

// ---------- Wants ----------
// Each want: eligible(game) decides whether it can be offered, done(today,
// game) whether it's done. endOfDay wants are checked when the day ends.

function knownPeople() {
  return Object.keys(CHARACTERS).filter(knowsCharacter);
}

function pickOne(list) {
  return list[Math.floor(Math.random() * list.length)];
}

const WANTS = [
  { id: "feed", text: () => "Feed today", eligible: g => g.blood < 70, done: t => t.fed },
  { id: "feedClean", text: () => "Feed without raising any suspicion", eligible: g => g.blood < 80,
    done: t => t.fed && !t.suspicion },
  { id: "earn", make: g => ({ amount: g.money < 150 ? 40 : 70 }), text: w => `Earn $${w.amount}`,
    done: (t, g, w) => t.earned >= w.amount },
  { id: "work", text: () => "Work a shift", done: t => t.worked > 0 },
  { id: "see", make: g => { const p = knownPeople(); return p.length ? { who: pickOne(p) } : null; },
    text: w => `Spend time with ${CHARACTERS[w.who].name}`, done: (t, g, w) => t.people.includes(w.who) },
  { id: "gift", text: () => "Give someone a gift", eligible: g => g.money >= 40, done: t => t.gifts > 0 },
  { id: "visit", make: g => {
      const places = Object.keys(locations).filter(k => k !== g.location);
      return { where: pickOne(places) };
    }, text: w => `Go to ${locations[w.where].name}`, done: (t, g, w) => t.places.includes(w.where) },
  { id: "explore", text: () => "Go somewhere you've never been",
    eligible: g => Object.keys(locations).some(k => !g.visited[k]), done: t => t.newPlace },
  { id: "checks", text: () => "Pull off two risky moves (pass 2 checks)", done: t => t.checks >= 2 },
  { id: "train", text: () => "Train: at Holt's gym or with the punching bag", done: t => t.trained },
  { id: "rested", text: () => "Get your energy up to 80", eligible: g => g.energy < 70, done: (t, g) => g.energy >= 80 },
  { id: "save", text: () => "Have $300 in your pocket", eligible: g => g.money < 250 && g.money >= 100, done: (t, g) => g.money >= 300 },
  { id: "quiet", text: () => "Keep suspicion from rising all day", eligible: g => g.suspicion > 0, endOfDay: true,
    done: t => !t.suspicion },
  { id: "homeSleep", text: () => "Sleep in your own bed tonight", endOfDay: true, done: (t, g, w, slept) => slept }
];

const WANTS_PER_DAY = 3;

function freshToday() {
  return { day: game.day, fed: false, suspicion: 0, earned: 0, worked: 0, people: [], gifts: 0, places: [], newPlace: false, checks: 0, trained: false };
}

function rollWants() {
  const pool = WANTS.filter(w => !w.eligible || w.eligible(game)).sort(() => Math.random() - 0.5);
  const chosen = [];
  for (const w of pool) {
    if (chosen.length >= WANTS_PER_DAY) break;
    // Don't offer two versions of the same goal.
    if ((w.id === "feed" || w.id === "feedClean") && chosen.some(c => c.id === "feed" || c.id === "feedClean")) continue;
    const extra = w.make ? w.make(game) : {};
    if (extra === null) continue;
    const want = { id: w.id, ...extra, done: false };
    want.text = w.text(want);
    chosen.push(want);
  }
  game.wants = chosen;
  game.wantsDay = game.day;
}

function wantDef(want) {
  return WANTS.find(w => w.id === want.id);
}

function completeWant(want) {
  want.done = true;
  game.resolve += 1;
  note(`\u2714 Want fulfilled: ${want.text}. (+1 Resolve)`);
  if (game.wants.every(w => w.done)) {
    game.resolve += 1;
    note("A good day: every want fulfilled. (+1 bonus Resolve)");
  }
  window.Sys?.sfx("success");
}

// ---------- The Life hooks ----------

window.Life = {
  calendar,

  today() {
    if (!game.today || game.today.day !== game.day) game.today = freshToday();
    return game.today;
  },

  dateLabel() {
    const c = calendar();
    return `${c.weekday.slice(0, 3)} ${game.day}`;
  },

  // ---- events from game.js ----

  onFeed() { this.today().fed = true; },
  onMoney(amount) { if (amount > 0) this.today().earned += amount; },
  onSuspicion(amount) { if (amount > 0) this.today().suspicion += amount; },
  onCheck(passed) { if (passed) this.today().checks += 1; },
  onPeople(id, gift) {
    const t = this.today();
    if (!t.people.includes(id)) t.people.push(id);
    if (gift) t.gifts += 1;
  },
  onTravel(loc) {
    const t = this.today();
    if (!t.places.includes(loc)) t.places.push(loc);
    if (!game.visited[loc]) { game.visited[loc] = true; t.newPlace = true; }
  },
  onChoice(choice) {
    const t = this.today();
    if (choice.jobKey) {
      t.worked += 1;
      const before = careerRank(choice.jobKey);
      game.careers[choice.jobKey] = (game.careers[choice.jobKey] || 0) + 1;
      const after = careerRank(choice.jobKey);
      if (after > before) note(`Promoted! You're now ${CAREER_RANKS[after]} at "${choice.jobKey}" (+${after * 20}% pay).`);
    }
    if (choice.daily === "holtTrain" || choice.daily === "homeBag") t.trained = true;
  },

  // Check wants after every action; roll new ones on a new day.
  checkWants() {
    if (!game.name) return;
    if (game.wantsDay !== game.day) rollWants();
    const t = this.today();
    game.wants.forEach(w => {
      const def = wantDef(w);
      if (!w.done && def && !def.endOfDay && def.done(t, game, w)) completeWant(w);
    });
  },

  // Called from endDay before the day number changes.
  endOfDay(sleptAtHome) {
    const t = this.today();
    (game.wants || []).forEach(w => {
      const def = wantDef(w);
      if (!w.done && def && def.endOfDay && def.done(t, game, w, sleptAtHome)) completeWant(w);
    });
  },

  // Called from endDay after the day number changes.
  newDay() {
    game.today = freshToday();
    rollWants();
    const c = calendar();
    if (c.seasonDay === 1 && game.day > 1) window.Townsfolk?.seasonTurn();
    if (c.seasonDay === 1 && game.day > 1) note(`${c.season} has come to Bloodville${c.season === "Autumn" ? `: year ${c.year} of your new life` : ""}.`);
    const h = holiday();
    if (h) note(h.text);
    else if (WEEKLY[c.weekday]) note(WEEKLY[c.weekday]);
    if (c.fullMoon) note("Full moon tonight. The hunger runs hot, and so does your blood: feeding is easier after dark.");
    // Affection fades for people you haven't seen in a week.
    if (!lvl("charmer")) {
      knownPeople().forEach(id => {
        const rel = game.relationships[id];
        if (rel.affection > 30 && game.day - rel.lastTalkDay > 7) changeAffection(id, -1);
      });
    }
  },

  // ---- modifiers used by game.js ----

  sleepBonus(atHome) {
    if (!atHome) return 0;
    let bonus = 0;
    bonus += 10 * lvl("nightOwl");
    if (owns("curtains")) bonus += 10;
    if (owns("coffin")) bonus += 15;
    const h = holiday();
    if (h && h.name === "the Longest Night") bonus += 20;
    return bonus;
  },
  bloodDecayReduction() { return 3 * lvl("slowBurn"); },
  suspicionDecayBonus() { return 2 * lvl("lowProfile") + (owns("cameras") ? 1 : 0); },
  talkBonus() { return lvl("socialite"); },
  payMultiplier(jobKey) { return 1 + careerRank(jobKey) * 0.2 + 0.1 * lvl("workaholic"); },
  rankName(jobKey) { const r = careerRank(jobKey); return r ? CAREER_RANKS[r] : ""; },

  checkBonus(check) {
    let bonus = 0;
    if (check.stat === "charm") bonus += 6 * lvl("silverTongue");
    if (check.stat === "strength") bonus += 6 * lvl("ironGrip");
    // Feeding checks (they have a hunger modifier) after dark on busy nights.
    const feeding = check.hungerBonus !== undefined || check.hungerPenalty !== undefined;
    const dark = game.time === "Evening" || game.time === "Night";
    if (feeding && dark) {
      const c = calendar();
      const h = holiday();
      if (c.fullMoon) bonus += 10;
      if (h && h.name === "Hallows' Eve") bonus += 15;
      if (check.stat === "charm" && (c.weekday === "Friday" || c.weekday === "Saturday")) bonus += 8;
    }
    return bonus;
  },

  // Extra choices at a place: the week's happenings and things you own.
  locationChoices(loc) {
    const c = calendar();
    const out = [];
    if (loc === "home") {
      out.push({ text: "Order something for the house", action: "homeShop", system: true });
      if (owns("fridge")) {
        out.push({ text: "Drink a bag from your fridge ($40)", time: 1, feeding: true, front: true,
          require: { money: 40 }, effect: { money: -40, blood: 25 },
          result: "Cold, but it's yours, and nobody had to see you get it. (+25 blood, -$40)" });
      }
      if (owns("bag")) {
        out.push({ text: "Work the punching bag", time: 1, daily: "homeBag", require: { energy: 20 },
          effect: { energy: -20, strength: 1 },
          result: "The chain creaks, the ceiling shakes, and Malrik shouts something about the plaster. (+1 strength, -20 energy)" });
      }
      if (owns("records") && (game.time === "Evening" || game.time === "Night")) {
        out.push({ text: "Practise your charm to old records", time: 1, daily: "homeRecords", effect: { charm: 1 },
          result: "Sinatra, Bowie, a scratched Edith Piaf. You practise smiling with your mouth closed until it looks almost human. (+1 charm)" });
      }
      if (c.weekday === "Sunday" && game.time === "Evening") {
        out.push({ text: "Sit through Sunday family dinner", time: 1, daily: "sundayDinner", story: true,
          affection: { vespera: 3, malrik: 2, sable: 2, nyx: 2 },
          result: this.dinnerText() });
      }
    }
    const h = holiday();
    if (loc === "schoolyard" && h && h.name === "the Founders' Fair" && game.time !== "Night") {
      out.push({ text: "Help run a stall at the Founders' Fair", time: 1, daily: "fair", require: { energy: 10 },
        effect: { energy: -10, reputation: 5, money: 20 },
        result: "You sell raffle tickets for the library roof fund and charm three old ladies into buying ten each. The mayor shakes your hand for a photo. (+5 reputation, +$20)" });
    }
    if (loc === "market" && c.weekday === "Wednesday") {
      out.push({ text: "Midweek deal: two bags of blood for $50", time: 1, feeding: true, front: true,
        require: { money: 50 }, effect: { money: -50, blood: 55 },
        result: "Two for one, the sign says, in what is definitely not red paint. (+55 blood, -$50)" });
    }
    return out;
  },

  dinnerText() {
    return pickOne([
      "Vespera's roast, Malrik pretending to eat it, Sable and Nyx arguing about a film. You push food around your plate and you don't want to be anywhere else. (+affection with the family)",
      "Malrik tells a story about 1962 that can't possibly be true. Nyx laughs so hard she cries. Vespera catches your eye across the table and smiles. (+affection with the family)",
      "Dinner goes wrong in the usual ways: burnt potatoes, a sulk, a slammed door, then everybody back at the table for pudding. It's the most family you've ever had. (+affection with the family)"
    ]);
  },

  // ---- Stats panel ----

  statusHtml() {
    if (!game.name) return "";
    this.checkWants();
    const c = calendar();
    const h = holiday();
    const wants = (game.wants || []).map(w => `<li class="${w.done ? "done" : ""}">${w.done ? "\u2714" : "\u25cb"} ${w.text}</li>`).join("");
    const perkRows = Object.keys(PERKS).map(id => {
      const p = PERKS[id];
      const l = lvl(id);
      const maxed = l >= p.max;
      const cost = p.cost * (l + 1);
      const now = l ? p.text(l) : "";
      const next = maxed ? "" : `${l ? "Next: " : ""}${p.text(l + 1)}`;
      const level = p.max > 1 ? ` <small>${l}/${p.max}</small>` : "";
      return `<div class="perk${maxed ? " have" : ""}"><span><b>${p.name}</b>${level} ${l ? now : next}${l && !maxed ? ` <small class="muted">(${next})</small>` : ""}</span>${maxed ? "<em>Maxed</em>" : `<button ${game.resolve < cost ? "disabled" : ""} onclick="Life.buyPerk('${id}')">${cost} Resolve</button>`}</div>`;
    }).join("");
    const jobs = Object.keys(game.careers).map(k => `${k}: ${CAREER_RANKS[careerRank(k)]} (${game.careers[k]} shifts)`);
    const items = Object.keys(HOME_ITEMS).filter(owns).map(id => HOME_ITEMS[id].name);
    return `
      <p class="date-line">${c.weekday}, day ${c.seasonDay} of ${c.season}, year ${c.year}${h ? ` \u00b7 ${h.name}` : ""}${c.fullMoon ? " \u00b7 full moon" : c.newMoon ? " \u00b7 new moon" : ""}</p>
      <h4>Today's wants</h4><ul class="wants">${wants}</ul>
      <h4>Perks \u00b7 ${game.resolve} Resolve</h4>
      <p class="muted small">Every want you fulfil earns Resolve. Spend it on lasting perks.</p>
      <div class="perks">${perkRows}</div>
      ${jobs.length ? `<h4>Work</h4><p class="small">${jobs.join("<br>")}</p>` : ""}
      ${items.length ? `<h4>Home</h4><p class="small">${items.join(", ")}</p>` : ""}
      <h4>Stats</h4>`;
  },

  buyPerk(id) {
    const p = PERKS[id];
    const l = lvl(id);
    const cost = p ? p.cost * (l + 1) : 0;
    if (!p || l >= p.max || game.resolve < cost) return;
    game.resolve -= cost;
    game.perks[id] = l + 1;
    toast(p.max > 1 ? `${p.name} is now level ${l + 1}.` : `New perk: ${p.name}.`);
    saveGame();
    updateStatsPanel();
  }
};

// ---------- The home shop ----------

Object.assign(Scenes, {
  homeShop(game) {
    const items = Object.keys(HOME_ITEMS).filter(id => !owns(id));
    return {
      noSystem: true,
      bg: "#1a0f0f",
      portrait: "protagonist",
      side: "left",
      text: items.length
        ? `You scroll through shops that deliver to people who don't come to the door in daylight. You have $${game.money}.`
        : "You've got everything you want for the house. For now.",
      choices: [
        ...items.slice(0, 6).map(id => {
          const it = HOME_ITEMS[id];
          return {
            text: `${it.name} ($${it.cost})`,
            require: { money: it.cost },
            effect: { money: -it.cost },
            setFlags: [`owns_${id}`],
            result: `It arrives the next evening in a plain box. ${it.text} (-$${it.cost})`
          };
        }),
        { text: "Close the laptop", action: "returnLocation" }
      ]
    };
  }
});

HINTS.push({
  id: "wants", atLocation: true, when: g => g.day >= 2 && (g.wants || []).length > 0,
  text: "Every morning brings three wants: small goals you'll find in Stats. Each one you fulfil earns Resolve, which buys lasting perks. Bloodville never ends: there's always another day."
});
