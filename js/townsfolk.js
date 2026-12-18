// townsfolk.js - Ordinary people who come and go. Bloodville starts with a
// few of them; every new season some move away and newcomers arrive, so the
// town is never quite the same twice. Close friends (affection 60+) stay.
//
// Each townsperson is made from a ROLE below and a random name, and is kept
// in game.townsfolk:
//   { id, name, role, schedule: { time: place }, affection, arrived,
//     lastTalkDay, lastFavorDay, lastFedDay, met }
// They turn up at places as "<name> is here" choices, with a menu like the
// main cast's: spend time, give a gift, ask a favour (once a week, once
// they like you), and feed, with their consent or by luring them.
//
// Loaded after life.js. Lines avoid pronouns: use the name, or "you".

const FIRST_NAMES = [
  "Jade", "Robin", "Casey", "Morgan", "Rowan", "Ellis", "Quinn", "Avery", "Sasha", "Jordan",
  "Noor", "Mika", "Theo", "Ines", "Felix", "Priya", "Marco", "Hana", "Oskar", "Lena",
  "Dev", "Ruby", "Cyrus", "Maya", "Ivo", "Saoirse", "Kofi", "Elena", "Bram", "Yuki",
  "Leon", "Aisha", "Tobias", "Vera", "Arlo", "Nadia", "Silas", "June", "Rafe", "Ottilie"
];
const LAST_NAMES = [
  "Morrow", "Fairweather", "Lindqvist", "Okafor", "Delacroix", "Pike", "Hargreaves", "Novak", "Castellano",
  "Brennan", "Achterberg", "Sato", "Whitlock", "Mendes", "Rook", "Albright", "Kowalski", "Ferreira",
  "Thorne", "Abara", "Lindgren", "Vasquez", "Holloway", "Nakamura", "Quill", "Ashdown", "Marsh", "Kaur"
];

// favour: what they do for you once they like you (affection 40+), once a week.
const ROLES = {
  nurse: {
    label: "a nurse at Bloodville General", places: { Morning: ["market", "schoolyard"], Night: ["market", "friendshouse"] },
    intro: n => `${n} is still in scrubs, eating chips out of a paper cone. "Twelve-hour shift. Don't ask."`,
    low: [n => `${n} talks about the hospital: the drunk who bit an orderly, the anaemia cases nobody can explain.`],
    high: [n => `"You never get sick, do you?" ${n} says, half-joking, checking your pulse for fun. A long pause. "Huh."`],
    favour: { text: n => `${n} presses a cool-bag into your hands. "It was going in the bin anyway. Don't make me regret it." (+20 blood)`, effect: { blood: 20 } },
    leave: "took a job at a hospital in the city"
  },
  barista: {
    label: "the new barista at the college café", places: { Morning: ["college"], Afternoon: ["college", "schoolyard"] },
    intro: n => `${n} draws a bat in the foam of a coffee you won't drink. "On the house. You look like you need it."`,
    low: [n => `${n} has opinions about oat milk, the college dean, and the ghost in the café basement.`],
    high: [n => `${n} keeps a cup aside for you every morning now, black, which you pour into the plant by the window. ${n} has definitely noticed.`],
    favour: { text: n => `${n} slides you a triple espresso and a look. "You're dead on your feet." You drink it to be polite. It works. (+20 energy)`, effect: { energy: 20 } },
    leave: "finally saved enough to go travelling"
  },
  student: {
    label: "a first-year at the college", places: { Afternoon: ["college"], Evening: ["schoolyard", "friendshouse"] },
    intro: n => `${n} is lost on campus, map upside down. You point the way, and make a friend.`,
    low: [n => `${n} is failing statistics and doesn't care. ${n} wants to be a filmmaker.`],
    high: [n => `${n} has started filming you for a "documentary". In every shot you're slightly out of focus.`],
    favour: { text: n => `${n} gets you into a party you'd never have heard about, and talks you up to everyone there. (+3 reputation)`, effect: { reputation: 3 } },
    leave: "dropped out to follow a band on tour"
  },
  musician: {
    label: "a busker with a battered guitar", places: { Evening: ["market", "schoolyard"], Night: ["friendshouse", "market"] },
    intro: n => `${n} is playing a song about Bloodville to nobody in particular. It's good. You drop a coin in the case.`,
    low: [n => `${n} plays you something new. It's about a girl who went missing. It's about Mira, you realise.`],
    high: [n => `${n} teaches you a song and you get it first time. "You've got perfect pitch," ${n} says. "Like, unnervingly perfect."`],
    favour: { text: n => `${n} spends an evening teaching you how to work a crowd. You'll never be shy again. (+1 charm)`, effect: { charm: 1 } },
    leave: "got signed and moved to the city"
  },
  mechanic: {
    label: "a mechanic who just opened a garage", places: { Morning: ["market"], Afternoon: ["market", "graveyard"] },
    intro: n => `${n} is under a hearse at the edge of the graveyard road, swearing at it fondly.`,
    low: [n => `${n} explains carburettors at length. You nod in the right places.`],
    high: [n => `${n} has started calling you "the night shift" and saving you the good chair.`],
    favour: { text: n => `${n} has a scrapped car with your name on it, sells the parts, and splits it with you. (+$40)`, effect: { money: 40 } },
    leave: "sold the garage and went south for the sun"
  },
  gravedigger: {
    label: "the caretaker's new apprentice", places: { Evening: ["graveyard"], Night: ["graveyard"] },
    intro: n => `${n} leans on a spade among the headstones. "Quiet out here. You get used to it. You get to like it."`,
    low: [n => `${n} knows every name on every stone, and which ones are empty.`],
    high: [n => `"I've seen you out here at three in the morning," ${n} says. "I've seen a lot of things out here. I don't tell anyone."`],
    favour: { text: n => `When the police ask around, ${n} swears you were helping in the graveyard all night. (-10 suspicion)`, effect: { suspicion: -10 } },
    leave: "couldn't sleep any more and left town"
  },
  journalist: {
    label: "a reporter for the Bloodville Herald", places: { Afternoon: ["college", "market"], Evening: ["market"] },
    intro: n => `${n} has a notebook out before you've said hello. "You're local? Great. What's the strangest thing that's ever happened to you here?"`,
    low: [n => `${n} is chasing a story about the blood brokers and won't say how close it's getting.`],
    high: [n => `${n} reads you the draft of a piece about the town. It's beautiful, and very nearly true.`],
    favour: { text: n => `A piece about "unexplained incidents" quietly disappears from the Herald's website. ${n} winks at you across the market. (-12 suspicion)`, effect: { suspicion: -12 } },
    leave: "was poached by a paper in the capital"
  },
  heir: {
    label: "a rich kid from out of town", places: { Afternoon: ["schoolyard"], Night: ["friendshouse"] },
    intro: n => `${n} is wearing a watch worth more than your house and is very bored. "Is there anything to DO here?"`,
    low: [n => `${n} complains about a trust fund and a father who calls once a year.`],
    high: [n => `${n} has decided you're the most interesting person in Bloodville and won't hear otherwise.`],
    favour: { text: n => `${n} "lends" you money with no intention of ever asking for it back. (+$60)`, effect: { money: 60 } },
    leave: "was summoned home by family"
  },
  boxer: {
    label: "a boxer training for a comeback", places: { Morning: ["schoolyard"], Evening: ["graveyard", "schoolyard"] },
    intro: n => `${n} is running laps of the school yard at dawn in a hoodie. "Fight in three weeks. You run?"`,
    low: [n => `${n} shadow-boxes while talking. You dodge, out of habit, faster than you should.`],
    high: [n => `"You hit like a truck," ${n} says, rubbing a shoulder. "Seriously, what do you eat?"`],
    favour: { text: n => `${n} puts you through a training session that would kill a normal person. (+1 strength)`, effect: { strength: 1 } },
    leave: "lost the comeback fight and went home to recover"
  },
  occultist: {
    label: "someone who reads tarot in the market", places: { Evening: ["market"], Night: ["graveyard", "market"] },
    intro: n => `${n} turns over a card before you've sat down: the Moon. "Oh," ${n} says. "One of THOSE."`,
    low: [n => `${n} tells you about the ley lines under Bloodville. Most of it is nonsense. Some of it isn't.`],
    high: [n => `${n} has stopped reading your cards. "It's always the same three," ${n} says. "Death, the Moon, the Lovers. Make of that what you will."`],
    favour: { text: n => `${n} sits you down, burns something bitter, and says some words over you. You feel steadier than you have in years. (+1 Resolve)`, resolve: 1 },
    leave: "said the cards told them to go"
  },
  drifter: {
    label: "a drifter sleeping rough", places: { Evening: ["graveyard"], Night: ["market", "graveyard"] },
    intro: n => `${n} is sitting on a bench with everything owned in one rucksack. "Got a light? No? Thought not."`,
    low: [n => `${n} has walked through forty towns. "This one's the strangest. I like it."`],
    high: [n => `${n} shares a thermos of soup with you and doesn't seem to notice you don't drink it.`],
    favour: { text: n => `${n} shows you every shortcut, back alley and hole in a fence in Bloodville. You'll never waste time getting around again. (+15 energy)`, effect: { energy: 15 } },
    leave: "moved on, the way drifters do"
  },
  teacher: {
    label: "a new teacher at the school", places: { Morning: ["schoolyard"], Afternoon: ["schoolyard", "college"] },
    intro: n => `${n} is supervising break time with a whistle and a thermos. "Don't tell them I'm terrified of them."`,
    low: [n => `${n} grades essays while talking to you. "Twenty-six essays about vampires. Twenty-six! It's this town."`],
    high: [n => `${n} has asked you to give a talk to the class about "local history". You're not sure that's wise.`],
    favour: { text: n => `${n} tells half the parents in Bloodville what a good influence you are. (+3 reputation)`, effect: { reputation: 3 } },
    leave: "transferred to a school by the sea"
  }
};

const FOLK_START = 5;       // people in town on day one
const FOLK_MAX = 9;
const FOLK_STAY = 60;       // affection that keeps someone from leaving
const FOLK_FAVOUR = 40;     // affection to ask a favour
const FOLK_WILLING = 50;    // affection to feed with consent

function folkById(id) {
  return (game.townsfolk || []).find(f => f.id === id);
}

function makeFolk() {
  const used = new Set(game.townsfolk.map(f => f.name));
  let name;
  for (let i = 0; i < 50; i++) {
    name = `${pickOne(FIRST_NAMES)} ${pickOne(LAST_NAMES)}`;
    if (!used.has(name)) break;
  }
  // Keep the town varied: a role nobody in town has, while there are any.
  const taken = new Set(game.townsfolk.map(f => f.role));
  const fresh = Object.keys(ROLES).filter(r => !taken.has(r));
  const roleId = pickOne(fresh.length ? fresh : Object.keys(ROLES));
  const role = ROLES[roleId];
  const schedule = {};
  Object.keys(role.places).forEach(t => { schedule[t] = pickOne(role.places[t]); });
  game.folkSeq = (game.folkSeq || 0) + 1;
  return { id: `f${game.folkSeq}`, name, role: roleId, schedule, affection: 0, arrived: game.day,
    lastTalkDay: 0, lastFavorDay: -99, lastFedDay: -99, met: false };
}

// Lines use the first name; the full name is for introductions and menus.
const firstName = f => f.name.split(" ")[0];

function folkTier(f) {
  return f.affection >= 60 ? "Friend" : f.affection >= 30 ? "Friendly" : f.met ? "Acquaintance" : "Stranger";
}

function folkPresent(f) {
  return f.schedule[game.time] === game.location;
}

window.Townsfolk = {
  ensure() {
    if (!game.name) return;
    if (!Array.isArray(game.townsfolk)) game.townsfolk = [];
    if (!game.folkStarted) {
      game.folkStarted = true;
      for (let i = 0; i < FOLK_START; i++) game.townsfolk.push(makeFolk());
    }
  },

  // A new season: some people leave, newcomers arrive.
  seasonTurn() {
    this.ensure();
    const leaving = game.townsfolk.filter(f => game.day - f.arrived >= SEASON_DAYS && Math.random() < 0.45);
    leaving.forEach(f => {
      if (f.affection >= FOLK_STAY) {
        note(`${f.name} was going to leave Bloodville, but decided to stay. "Someone here makes it worth it."`);
        return;
      }
      game.townsfolk = game.townsfolk.filter(x => x !== f);
      if (f.affection >= 20) {
        game.messages.push({ id: `bye_${f.id}`, from: f.name, day: game.day, read: false,
          text: `Hey. I ${ROLES[f.role].leave}. Gone before I could say it properly. Look after yourself, night owl.` });
        note(`\ud83d\udcf1 New message from ${f.name}.`);
      } else {
        note(`${f.name} has left Bloodville.`);
      }
    });
    const room = FOLK_MAX - game.townsfolk.length;
    const arrivals = Math.max(0, Math.min(room, 1 + Math.floor(Math.random() * 3)));
    const names = [];
    for (let i = 0; i < arrivals; i++) {
      const f = makeFolk();
      game.townsfolk.push(f);
      names.push(`${f.name}, ${ROLES[f.role].label}`);
    }
    if (names.length) {
      game.messages.push({ id: `new_${game.day}`, from: "Mrs. Calloway", day: game.day, read: false,
        text: `New faces in town! ${names.join("; ")}. You heard it from me first, dear.` });
      note(`\ud83d\udcf1 New message from Mrs. Calloway.`);
    }
  },

  // "<name> is here" choices at the current place.
  choices() {
    this.ensure();
    return game.townsfolk.filter(folkPresent).slice(0, 2).map(f => ({
      text: `${f.met ? f.name : `A stranger: ${ROLES[f.role].label}`} (${folkTier(f)})`,
      action: `folk:${f.id}`, person: true, front: true
    }));
  },

  // Their menu.
  show(f, text) {
    showScene(locations[game.location]?.bg || "#111");
    const here = folkPresent(f);
    const gone = here ? null : `${f.name} has gone`;
    const busy = gone || (f.lastTalkDay === game.day ? `already spent time with ${f.name} today` : null);
    const favourWait = 7 - (game.day - f.lastFavorDay);
    const fedWait = 3 - (game.day - f.lastFedDay);
    const choices = [
      { text: "Spend time together", time: 1, action: `folkTalk:${f.id}`, disabledReason: busy },
      { text: `Give a gift ($${GIFT_COST})`, time: 1, action: `folkGift:${f.id}`, disabledReason: busy,
        require: { money: GIFT_COST }, effect: { money: -GIFT_COST } },
      { text: "Ask a favour", time: 1, story: true, action: `folkFavour:${f.id}`,
        disabledReason: gone || (f.affection < FOLK_FAVOUR ? `needs ${FOLK_FAVOUR} affection` : favourWait > 0 ? `again in ${favourWait} day(s)` : null) }
    ];
    if (f.affection >= FOLK_WILLING) {
      choices.push({ text: "Ask to feed from them", time: 1, feeding: true, action: `folkFeed:${f.id}`,
        disabledReason: gone || (fedWait > 0 ? `${f.name} needs ${fedWait} more day(s) to recover` : null) });
    } else if (game.time === "Evening" || game.time === "Night") {
      choices.push({ text: "Lure them somewhere quiet to feed", time: 1, feeding: true,
        disabledReason: gone || (fedWait > 0 ? `${f.name} still looks pale` : null),
        check: { stat: "charm", target: 12, hungerPenalty: 10, reputationMatters: true },
        success: { action: `folkLured:${f.id}` }, fail: { action: `folkCaught:${f.id}` } });
    }
    choices.push({ text: "Leave", action: "returnCurrent" });
    dialogue(f.met ? f.name : "Stranger", text, choices);
  }
};

function folkMeet(f) {
  if (!f.met) {
    f.met = true;
    if (window.Life) Life.today().folkMet = true;
  }
}

// "verb:id" actions for townsfolk (see ParamActions in game.js).
Object.assign(ParamActions, {
  folk(id) {
    const f = folkById(id);
    if (!f) return runScene("returnCurrent");
    const role = ROLES[f.role];
    const text = f.met
      ? `${f.name}, ${role.label}. (${folkTier(f)}, ${f.affection} affection)`
      : `${role.intro(f.name)} (${f.name}, ${role.label})`;
    folkMeet(f);
    Townsfolk.show(f, text);
  },

  folkTalk(id) {
    const f = folkById(id);
    const role = ROLES[f.role];
    const gain = TALK_GAIN + 2 + Math.floor(game.charm / 10) + (window.Life?.talkBonus() || 0);
    f.affection = Math.min(100, f.affection + gain);
    f.lastTalkDay = game.day;
    window.Life?.onPeople(id);
    Townsfolk.show(f, `${pickOne(f.affection >= 30 ? role.high : role.low)(firstName(f))} (+${gain} affection)`);
  },

  folkGift(id) {
    const f = folkById(id);
    const gain = GIFT_GAIN + 2;
    f.affection = Math.min(100, f.affection + gain);
    f.lastTalkDay = game.day;
    window.Life?.onPeople(id, true);
    Townsfolk.show(f, `${firstName(f)} turns the little gift over and grins. "For me? Nobody in this town gives me anything." (+${gain} affection)`);
  },

  folkFavour(id) {
    const f = folkById(id);
    const fav = ROLES[f.role].favour;
    f.lastFavorDay = game.day;
    applyEffects(fav.effect);
    if (fav.resolve) game.resolve += fav.resolve;
    Townsfolk.show(f, fav.text(firstName(f)));
  },

  folkFeed(id) {
    const f = folkById(id);
    f.lastFedDay = game.day;
    adjustStat("blood", 30);
    feed();
    Townsfolk.show(f, `${firstName(f)} knows. Maybe always did. "Just be gentle," is all you get, and a sleeve rolled up. (+30 blood)`);
  },

  folkLured(id) {
    const f = folkById(id);
    f.lastFedDay = game.day;
    adjustStat("blood", 25);
    feed();
    showSystem(`${firstName(f)} follows you into the dark without quite knowing why, and afterwards remembers a lovely conversation and a dizzy spell. (+25 blood)`);
  },

  folkCaught(id) {
    const f = folkById(id);
    f.affection = Math.max(0, f.affection - 15);
    adjustStat("suspicion", 8);
    adjustStat("reputation", -3);
    showSystem(`${firstName(f)} sees something in your face and backs away fast. "What the hell is wrong with your eyes?" By tomorrow, people will be talking. (-15 affection with ${f.name}, +8 suspicion, -3 reputation)`);
  }
});

// A want to meet the newcomers.
WANTS.push({ id: "meetFolk", text: () => "Get to know someone new in town",
  eligible: g => (g.townsfolk || []).some(f => !f.met), done: t => t.folkMet });
