// chapter2.js - Chapter 2: The Vane Claim.
//
// A few days after the Kell case closes, Isolde Vane arrives: Corvin's
// maker, and the vampire who held Bloodville before him. She gives you until
// the new moon, seven nights, to kneel or leave. In that week you can:
//   - win allies: a ★ choice in a person's menu (Malrik, Vespera, Sable,
//     Nyx, Harrow), once their affection or bond is high enough,
//   - buy a silver blade at the market (evening or night),
//   - find where she sleeps in the graveyard, and strike there first.
// Every ally and preparation makes the final fight easier. Endings:
// Victory, Heir (kneel), Exile (run, or lose with friends to carry you out)
// and Dawn (lose alone: game over).
//
// Loaded after world.js (it adds to EVENTS, MESSAGES and HINTS) and before
// game.js. Isolde's portrait is imagine_images/isolde.jpg, with a cut-out in
// sprites/isolde.webp; until those exist she speaks from off the stage.

const VANE_DAYS = 7;

// Who can stand with you, and what it takes.
const VANE_ALLIES = {
  malrik: {
    affection: 40, bond: "malrikBond",
    ask: "★ Ask Malrik about Isolde Vane",
    text: "Malrik goes very still at the name. \"Isolde. She held this town when I was young, and she let me live in it because I was too small to matter.\" He takes off his signet ring and turns it in the light. \"She sleeps in grave earth, always the oldest ground in a town. Look under the graveyard.\" He puts the ring back on. \"And when you go, I'm coming with you. Don't argue.\" (Malrik will stand with you. Where she sleeps: the oldest part of the graveyard.)",
    flags: ["ally_malrik", "vaneLairHint"],
    portrait: "dad"
  },
  vespera: {
    affection: 50, bond: "vesperaBond",
    ask: "★ Tell Vespera about Isolde",
    text: "Vespera listens to all of it with her hands flat on the kitchen table. \"She can't come in unless she's invited. That's true, isn't it? Your father told me once.\" She stands up. \"This is my house. I'm the one who invites people into it, and I'm telling you now: she will never be welcome here.\" Something in the doorframe seems to settle. (Vespera will stand with you. Isolde can't cross your threshold.)",
    flags: ["ally_vespera"],
    portrait: "stepmom"
  },
  sable: {
    affection: 50, bond: "sableBond",
    ask: "★ Ask Sable for help with Isolde",
    text: "\"A five-hundred-year-old vampire wants you dead and you came to me?\" Sable is already pulling on her boots. \"Her people walk around in daylight, right? Servants. So I follow them.\" She comes back at dusk with mud to her knees. \"There's a mausoleum at the far end of the graveyard with fresh scratches on the door. VANE, over the lintel. Subtle.\" (Sable will stand with you. She has found where Isolde sleeps.)",
    flags: ["ally_sable", "vaneLair"],
    portrait: "sable_happy"
  },
  nyx: {
    affection: 50, bond: "nyxBond",
    ask: "★ Ask Nyx for help with Isolde",
    text: "Nyx flips her sketchbook to a page you've never seen: wards, sigils, old diagrams of the town. \"I've been reading about your kind since the day I found out. Did you think I was just drawing?\" She tears the page out and folds it into your pocket. \"Wherever you fight her, I'm coming. I'm not asking.\" (Nyx will stand with you.)",
    flags: ["ally_nyx"],
    portrait: "nyx"
  },
  harrow: {
    affection: 40, bond: "harrowAlly",
    ask: "★ Bring Harrow in on Isolde",
    text: "Harrow hears you out, then opens the boot of his car. Shotgun shells, hand-loaded. \"Silver nitrate. I've been making these since the night with Corvin.\" He closes the boot. \"Tell me where and when. I don't miss twice.\" (Harrow will stand with you.)",
    flags: ["ally_harrow"],
    portrait: "harrow"
  }
};

function vaneActive(g = game) {
  return !!g.flags.vaneActive && !g.flags.vaneDone;
}

function vaneDaysLeft(g = game) {
  return (g.flags.vaneDeadline || 0) - g.day;
}

// Your allies' names, including the ones the Kell ending gave you.
function vaneAllies(g = game) {
  const names = Object.keys(VANE_ALLIES)
    .filter(id => g.flags[`ally_${id}`] && knowsCharacter(id))
    .map(id => CHARACTERS[id].name);
  if (g.flags.brokersYours) names.push("the market brokers");
  if (g.flags.corvinPartner) names.push("Corvin");
  return names;
}

// The fight is a strength check; every ally and preparation lowers the target.
function vaneTarget(g = game) {
  let target = 24 - 3 * vaneAllies(g).length;
  if (g.flags.vaneBlade) target -= 5;
  if (g.flags.vaneStrike) target -= 4;     // you went to her, by day's end
  if (g.flags.vaneAmbush) target += 4;     // she came for you at dawn
  if (g.flags.vaneAmbush && g.flags.ally_vespera && g.location === "home") target -= 6;
  return Math.max(4, target);
}

function listNames(names) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

// ---------- Choices added to people and places ----------

function personExtras(id) {
  const ally = VANE_ALLIES[id];
  if (!ally || !vaneActive() || game.flags[`ally_${id}`]) return [];
  const choice = {
    text: ally.ask,
    time: 1,
    story: true,
    setFlags: ally.flags,
    result: ally.text,
    portrait: ally.portrait
  };
  if (!game.flags[ally.bond]) choice.require = { affection: { [id]: ally.affection } };
  return [choice];
}

function locationExtras(loc) {
  if (!vaneActive()) return [];
  const extra = [];
  if (loc === "home") {
    extra.push({ text: `Plan against Isolde (${Math.max(0, vaneDaysLeft())} nights left)`, action: "vanePlan", system: true });
  }
  if (loc === "market" && !game.flags.vaneBlade) {
    extra.push(game.flags.brokersYours
      ? { text: "Have the brokers find you a silver blade", time: 1, front: true, story: true,
          require: { time: ["Evening", "Night"] }, setFlags: ["vaneBlade"],
          result: "The brokers don't ask why. An hour later a knife arrives wrapped in black velvet, its edge silvered, its handle wrapped in leather so you can hold it. (You have a silver blade.)" }
      : { text: "Buy a silver blade ($150)", time: 1, front: true, story: true,
          require: { time: ["Evening", "Night"], money: 150 }, effect: { money: -150 }, setFlags: ["vaneBlade"],
          result: "The knife-seller keeps it under the counter, wrapped in a glove. \"Silver edge, steel spine. Don't touch the edge.\" He counts your money twice. \"Whoever it's for, I hope they're old. The old ones burn longest.\" (-$150. You have a silver blade.)" });
  }
  if (loc === "graveyard" && !game.flags.vaneLair) {
    extra.push({
      text: "Search the old graves for where Isolde sleeps",
      time: 1, front: true, story: true,
      check: { stat: "strength", target: game.flags.vaneLairHint ? 8 : 15 },
      success: {
        setFlags: ["vaneLair"],
        text: "At the oldest end of the graveyard, past the stones too worn to read, a mausoleum has a new lock on an old door. VANE, over the lintel. The earth inside smells of her. (You have found where Isolde sleeps.)"
      },
      fail: {
        effect: { energy: -10 },
        text: "You search until the light goes grey and find nothing but old names and older dirt. (-10 energy)"
      }
    });
  }
  if (loc === "graveyard" && game.flags.vaneLair && game.time === "Night") {
    extra.push({ text: "Go into Isolde's tomb tonight and end this", front: true, story: true,
      setFlags: ["vaneStrike"], action: "vaneFinale" });
  }
  return extra;
}

function chapterStatus() {
  if (!game.flags.vaneStarted) return "";
  if (game.flags.vaneDone) return "<p><b>The Vane claim:</b> settled</p>";
  const prep = [game.flags.vaneBlade && "silver blade", game.flags.vaneLair && "her tomb found"].filter(Boolean);
  return `<p><b>The Vane claim:</b> ${Math.max(0, vaneDaysLeft())} nights left. Allies: ${vaneAllies().length ? listNames(vaneAllies()) : "none"}.${prep.length ? ` Ready: ${prep.join(", ")}.` : ""}</p>`;
}

// ---------- Scenes ----------

Object.assign(Scenes, {

  vaneBegin(game) {
    if (!game.flags.vaneDeadline) game.flags.vaneDeadline = game.day + VANE_DAYS;
    const why = game.flags.corvinPartner
      ? "\"Corvin was mine. He made you a partner in what was mine, and he will answer for that separately.\""
      : "\"Corvin was mine. Foolish and greedy, but mine, and you put him in the ground.\"";
    return {
      noSystem: true,
      speaker: "Isolde Vane",
      portrait: "isolde",
      bg: "#0d0608",
      text: `${why} She smiles without showing her teeth. "Bloodville was mine before your father was born. I am going to take it back. You have until the new moon, seven nights, to kneel to me or leave. After that I stop asking." She turns to go, then looks past you, into the house, at the stairs. "Such a lovely family."`,
      choices: [
        { text: "Shut the door", action: "returnLocation" }
      ]
    };
  },

  vanePlan(game) {
    const allies = vaneAllies(game);
    const days = Math.max(0, vaneDaysLeft(game));
    const chance = checkChance({ stat: "strength", target: vaneTarget(game) });
    const todo = [];
    const missing = Object.keys(VANE_ALLIES).filter(id => !game.flags[`ally_${id}`] && knowsCharacter(id));
    if (missing.length) todo.push(`ask for help: ${listNames(missing.map(id => CHARACTERS[id].name))} (★ in their menu)`);
    if (!game.flags.vaneBlade) todo.push("get a silver blade at the market after dark");
    if (!game.flags.vaneLair) todo.push("find where she sleeps in the graveyard");
    else todo.push("strike at her tomb at night, before she comes for you");
    return {
      noSystem: true,
      bg: "#1a0f0f",
      portrait: "protagonist",
      side: "left",
      text: `${days ? `${days} night${days > 1 ? "s" : ""} until the new moon.` : "The new moon is tonight."} ${allies.length ? `${listNames(allies)} will stand with you.` : "So far you're on your own."} ${todo.length ? `You could still ${todo.join("; ")}.` : "There's nothing left to prepare."} (Your odds right now: about ${chance}%)`,
      choices: [{ text: "Put it away", action: "returnLocation" }]
    };
  },

  vaneFinale(game) {
    const allies = vaneAllies(game);
    const target = vaneTarget(game);
    let opening;
    if (game.flags.vaneStrike) {
      opening = "The tomb door gives with a shriek of old iron. Isolde is lying in the dark on bare earth, and her eyes open before you take a step.";
    } else if (game.flags.vaneAmbush) {
      opening = game.flags.ally_vespera && game.location === "home"
        ? "Dawn, and Isolde is on the doorstep, and she cannot come in. She stands at the threshold of a house where she is not welcome, and for the first time she looks uncertain."
        : "Dawn, and she's already here. You wake to cold fingers on your throat and Isolde's face above you, patient as a stone.";
    } else {
      opening = "The new moon, and the dark is total. Isolde steps out of it as though she'd always been standing there.";
    }
    const withYou = allies.length
      ? ` ${listNames(allies)} ${allies.length > 1 ? "are" : "is"} with you.`
      : " You came alone.";
    const blade = game.flags.vaneBlade ? " The silver blade is cold in your hand." : "";
    const warded = game.flags.vaneAmbush && game.flags.ally_vespera && game.location === "home";
    const lose = warded || allies.length >= 2
      ? { setFlags: ["vaneDone", "vaneExile", warded ? "vaneWarded" : "vaneCarried"], action: "endingExile" }
      : { setFlags: ["vaneDone", "vaneDawn"], action: "endingDawn" };
    return {
      noSystem: true,
      speaker: "Isolde Vane",
      portrait: "isolde",
      bg: "#07030a",
      text: `${opening}${withYou}${blade} "Last chance, child," Isolde says. "Kneel, and I'll make you my heir. Everything Corvin had and more."`,
      choices: [
        {
          text: "Fight her",
          check: { stat: "strength", target, hungerBonus: 10 },
          success: { setFlags: ["vaneDone", "vaneVictory"], effect: { reputation: 10, strength: 3 }, action: "endingVictory" },
          fail: lose
        },
        {
          text: "Kneel",
          setFlags: ["vaneDone", "vaneHeir"],
          effect: { strength: 5, money: 500, blood: 40, reputation: -10 },
          affection: { vespera: -15, sable: -15, nyx: -15, harrow: -20 },
          action: "endingHeir"
        },
        {
          text: "Run, and don't stop until you're out of Bloodville",
          setFlags: ["vaneDone", "vaneExile"],
          action: "endingExile"
        }
      ]
    };
  },

  endingVictory(game) {
    const allies = vaneAllies(game);
    const help = allies.length
      ? `It takes all of you. ${listNames(allies)}, and you, and in the end it is enough.`
      : "It takes everything you have, and in the end it is just enough.";
    return {
      noSystem: true,
      bg: "#0a0a12",
      portrait: "protagonist",
      side: "left",
      text: `${help} Isolde Vane goes the way the old ones go: slowly, then all at once, ash and a long sigh, as if she'd been tired for centuries. In the morning Bloodville doesn't know anything happened. But the market goes quiet when you walk through it, and nobody's asking anymore whose town this is. (CHAPTER 2: THE VANE CLAIM. Ending: Victory. +10 reputation, +3 strength)`,
      choices: [{ text: "Life goes on in Bloodville", action: "returnLocation" }]
    };
  },

  endingHeir(game) {
    return {
      noSystem: true,
      bg: "#1a0000",
      portrait: "protagonist_sad",
      side: "left",
      text: "You kneel. Isolde cuts her wrist and lets you drink, and her blood is centuries deep and it never really stops tasting of her. Bloodville is hers, and yours under her, and the brokers bow to you both. Vespera stops leaving the porch light on for you. Your sisters stop asking where you go at night. You never go hungry again. (CHAPTER 2: THE VANE CLAIM. Ending: Heir. +5 strength, +$500, +40 blood, -10 reputation, the family pulls away)",
      choices: [{ text: "Life goes on in Bloodville", action: "returnLocation" }]
    };
  },

  endingExile(game) {
    const carried = !!game.flags.vaneCarried;
    const warded = !!game.flags.vaneWarded;
    return {
      noSystem: true,
      keepAsLast: true,
      bg: "#050505",
      portrait: "protagonist_sad",
      side: "left",
      text: `${warded ? "She can't come in, but she doesn't have to. She waits on the step, day after day, and every night something else in Bloodville that you love goes wrong. In the end you pack one bag and leave so they'll be safe." : carried ? "She is stronger than all of you together. Your friends drag you out of there half-dead, and by morning you're in the back of a car on the highway with the town shrinking behind you." : "You run, and you don't stop."} Bloodville belongs to Isolde Vane now. You find a new town, a new name, a new way to be hungry. Some nights your phone lights up with a Bloodville number, and you don't answer. (THE END. Ending: Exile.)`,
      choices: [{ text: "Start over", action: "restart" }]
    };
  },

  endingDawn(game) {
    return {
      noSystem: true,
      keepAsLast: true,
      bg: "#050505",
      portrait: "protagonist_crying",
      side: "left",
      text: "She is so much older than you. That's all it was, in the end. Isolde carries you up into the morning and holds you there while the sun comes over the graveyard wall, and it doesn't hurt for as long as you'd think. Bloodville is hers again. (GAME OVER. Ending: Dawn. Allies and preparation make the fight winnable: ask for help, get a silver blade, and find her tomb.)",
      choices: [{ text: "Start over", action: "restart" }]
    };
  }
});

// ---------- Events ----------

EVENTS.push(
  {
    id: "isoldeArrives",
    priority: true,
    trigger: "morning",
    location: "home",
    flags: ["caseClosed"],
    blockedBy: ["vaneStarted"],
    chance: 0.5,
    speaker: "Isolde Vane",
    portrait: "isolde",
    bg: "#0d0608",
    setFlags: ["vaneStarted", "vaneActive"],
    text: "There's a woman on the doorstep at first light, in a coat older than the house, and she does not knock. \"I won't ask to come in. You'd only say no.\" She smells like dust and iron and something under both. \"My name is Isolde Vane. I made Corvin Ashe.\"",
    choices: [
      { text: "\"What do you want?\"", action: "vaneBegin" }
    ]
  },
  {
    id: "vaneThralls",
    trigger: "arrive",
    times: ["Evening", "Night"],
    flags: ["vaneActive"],
    blockedBy: ["vaneDone"],
    chance: 0.35,
    cooldown: 2,
    text: "Three of them, keeping to the shadows: pale, glassy-eyed, moving in step. Isolde's servants, fed just enough of her blood to obey. They've been following you since you got here.",
    choices: [
      {
        text: "Face them",
        check: { stat: "strength", target: 13, hungerBonus: 10 },
        success: { effect: { reputation: 2 }, text: "You take the first one down hard and the other two remember they're only human. They run. Someone across the street saw the whole thing and doesn't know what they saw. (+2 reputation)" },
        fail: { effect: { energy: -20, blood: -10 }, text: "They don't feel pain the way they should. You get away, but not before one of them opens your arm to the bone. (-20 energy, -10 blood)" }
      },
      { text: "Slip away through the crowd", effect: { energy: -10 }, result: "You lose them in the crowd, doubling back twice to be sure. It costs you. (-10 energy)" }
    ]
  },
  {
    id: "vaneDoor",
    trigger: "morning",
    location: "home",
    flags: ["vaneActive"],
    blockedBy: ["vaneDone"],
    chance: 0.5,
    once: true,
    speaker: "Vespera",
    portrait: "stepmom_sad",
    text: "Vespera is on the porch with a broom, very calm, sweeping up dead crows. There are a dozen of them, laid out in a neat line across the step. \"They were here when I opened the door,\" she says. \"I'm not going to scream. I just want to know if I should be keeping the girls home.\"",
    choices: [
      { text: "Tell her the truth", affection: { vespera: 2 }, result: "You tell her about Isolde. She keeps sweeping. When you're done she says, \"Then we'd better be ready,\" and goes in to make the girls' breakfast. (+2 affection with Vespera)" },
      { text: "Say it's a prank", affection: { vespera: -3 }, result: "She looks at you for a long moment. \"All right,\" she says, in the voice she uses when it isn't. (-3 affection with Vespera)" }
    ]
  },
  {
    id: "vaneMarket",
    trigger: "arrive",
    location: "market",
    flags: ["vaneActive"],
    blockedBy: ["vaneDone", "vaneLairHint", "vaneLair"],
    chance: 0.6,
    once: true,
    portrait: "vendor",
    text: "The blood vendor won't meet your eye. When you pay, there's a scrap of paper folded under your change: \"She has always slept in the oldest ground. Burn this.\"",
    setFlags: ["vaneLairHint"],
    choices: [
      { text: "Burn it", result: "You hold the note over a candle until it's ash. The vendor nods once, without looking up. (Where she sleeps: the oldest part of the graveyard.)" }
    ]
  },
  {
    id: "vaneNewMoon",
    priority: true,
    trigger: "arrive",
    times: ["Night"],
    flags: ["vaneActive"],
    blockedBy: ["vaneDone"],
    when: g => vaneDaysLeft(g) <= 0,
    chance: 1,
    speaker: "Isolde Vane",
    portrait: "isolde",
    text: "There's no moon tonight. The streetlights go out one by one along the road, and someone is walking towards you down the middle of it.",
    choices: [{ text: "Stand your ground", action: "vaneFinale" }]
  },
  {
    id: "vaneDawn",
    priority: true,
    trigger: "morning",
    flags: ["vaneActive"],
    blockedBy: ["vaneDone"],
    when: g => vaneDaysLeft(g) < 0,
    chance: 1,
    speaker: "Isolde Vane",
    portrait: "isolde",
    setFlags: ["vaneAmbush"],
    text: "The new moon came and went, and you didn't come to her. So she has come to you.",
    choices: [{ text: "Face her", action: "vaneFinale" }]
  }
);

// ---------- Texts and tips ----------

MESSAGES.push(
  { id: "vaneTwo", from: "Unknown number", when: g => vaneActive(g) && vaneDaysLeft(g) === 2,
    text: "Two nights, child. I do hope you're saying your goodbyes." },
  { id: "vaneSable", from: "Sable", when: g => vaneActive(g) && g.flags.ally_sable,
    text: "whatever you need for the old lady thing. I mean it" },
  { id: "vaneHarrow", from: "Det. Harrow", when: g => vaneActive(g) && !g.flags.harrowDead && g.flags.caseClosed && !g.flags.ally_harrow,
    text: "Three people at the hospital this week with the same bite marks, and none of them remember a thing. Tell me this isn't starting again." }
);

HINTS.push({
  id: "vane", atLocation: true, when: g => vaneActive(g),
  text: "Isolde gives you seven nights. Ask people for help (★ in their menu), get a silver blade at the market after dark, and find her tomb in the graveyard. Plan at home to see your odds."
});
