// houses.js - The eleven houses on the town map, each with someone living in
// it and a reason to visit: a job, a way to feed, a way to train, or a way
// to deal with suspicion. Each house is a location like any other: its scene
// is below, its feeding choices go in FEEDING_SOURCES and its work in JOBS.
//
// Loaded after game.js (it adds to locations and MAP_SPOTS) and before
// systems.js.
//
// Art: every house uses backgrounds/friendshouse.jpg until it has its own.
// To give one its own picture, save it as backgrounds/<key>.jpg (for example
// backgrounds/ashgrove.jpg) and change its art below.

const HOUSES = {
  ashgrove: { name: "Professor Ashgrove's House", tag: "Ashgrove", spot: [34.8, 29.9, 10.5, 15.3], bg: "#1c1712" },
  reyes:    { name: "Dana Reyes's House",          tag: "Dana Reyes", spot: [23.4, 38.9, 10.2, 15.3], bg: "#141a1e" },
  pruitt:   { name: "The Pruitt Twins' House",     tag: "The Pruitts", spot: [23.0, 56.9, 10.2, 13.9], bg: "#16121e" },
  calloway: { name: "Mrs. Calloway's House",       tag: "Mrs. Calloway", spot: [35.9, 59.7, 10.9, 15.3], bg: "#1e1614" },
  holt:     { name: "Holt's Garage Gym",           tag: "Holt's Gym", spot: [23.4, 75.0, 10.9, 14.6], bg: "#181818" },
  lark:     { name: "Lark's Place",                tag: "Lark", spot: [35.9, 81.3, 10.5, 14.6], bg: "#121620" },
  morales:  { name: "The Morales House",           tag: "The Moraleses", spot: [48.0, 74.3, 10.5, 16.3], bg: "#1e1a14" },
  crane:    { name: "Silas Crane's House",         tag: "Silas Crane", spot: [60.9, 75.7, 10.5, 16.7], bg: "#101410" },
  hollow:   { name: "The Hollow House",            tag: "Hollow House", spot: [61.3, 54.9, 10.2, 15.3], bg: "#0c0c0e" },
  hale:     { name: "Dr. Hale's Animal Clinic",    tag: "Dr. Hale", spot: [73.0, 61.1, 10.5, 15.6], bg: "#121a18" },
  wren:     { name: "Wren's Studio",               tag: "Wren", spot: [83.6, 47.2, 10.5, 14.9], bg: "#1a1420" }
};

Object.keys(HOUSES).forEach(key => {
  const h = HOUSES[key];
  locations[key] = { name: h.name, tag: h.tag, bg: h.bg, scene: key, art: "backgrounds/friendshouse.jpg", focus: "27%", house: true };
  MAP_SPOTS[key] = h.spot;
});

// ---------- Feeding ----------

Object.assign(FEEDING_SOURCES, {
  reyes: [{
    text: "Buy expired blood bags from Dana ($35)",
    time: 1,
    require: { time: ["Morning"], money: 35, reputation: 30 },
    effect: { money: -35, blood: 25 },
    result: "Dana hands you a cooler bag without looking inside it. \"Expired yesterday. The hospital throws them out anyway. I don't want to know.\" (+25 blood, -$35)"
  }],
  pruitt: [{
    text: "Lure a guest away from game night",
    time: 1,
    require: { time: ["Night"], energy: 10 },
    effect: { energy: -10 },
    check: { stat: "charm", target: 11, hungerPenalty: 10, reputationMatters: true },
    success: {
      effect: { blood: 25 },
      text: "A boy who's lost six rounds in a row is glad to get some air. Out on the porch, he doesn't feel a thing, and he goes back in thinking he dozed off. (+25 blood)"
    },
    fail: {
      effect: { reputation: -3, suspicion: 6 },
      text: "She pulls away with a yelp and the whole party turns round. Jules Pruitt films it. \"Dude. What was THAT?\" (-3 reputation, +6 suspicion)"
    }
  }],
  lark: [{
    text: "Ask Lark for a little blood",
    time: 1,
    daily: "larkBlood",
    require: { time: ["Evening", "Night"], charm: 30 },
    effect: { blood: 15, energy: -5 },
    result: "Lark rolls up a sleeve covered in tattoos and keeps strumming with the other hand. \"Not too much. I've got a gig Thursday.\" You take only a little. They play the whole time. (+15 blood)"
  }],
  hale: [{
    text: "Buy animal blood from the clinic ($20)",
    time: 1,
    require: { time: ["Morning", "Afternoon"], money: 20 },
    effect: { money: -20, blood: 15 },
    result: "Dr. Hale labels it \"FOR RESEARCH\" in neat capitals and doesn't ask what the research is. It's thick and strange and it does the job. (+15 blood, -$20)"
  }]
});

// ---------- Work ----------

Object.assign(JOBS, {
  ashgrove: [{
    text: "Catalogue the professor's archive",
    times: ["Afternoon", "Evening"],
    energy: 10, pay: 20, payStat: "charm", reputation: 1,
    result: "Boxes of letters, deeds and photographs going back two hundred years. Bloodville families, Bloodville scandals. Your own surname turns up more often than it should."
  }],
  calloway: [{
    text: "Do Mrs. Calloway's chores",
    times: ["Morning", "Afternoon"],
    energy: 15, pay: 15, payStat: "strength", reputation: 2,
    result: "Gutters, groceries, a wardrobe that has to go upstairs. She pays in cash and butterscotch, and tells everyone on the street what a nice young person you are."
  }],
  morales: [{
    text: "Babysit for the Moraleses",
    times: ["Evening"],
    energy: 10, pay: 30, payStat: "charm", minReputation: 40, reputation: 2,
    result: "The baby falls asleep on your chest and you don't move for two hours. You listen to her tiny heart the whole time and it's the most peaceful you've felt in years."
  }],
  hale: [{
    text: "Help out at the clinic",
    times: ["Morning"],
    energy: 15, pay: 20, payStat: "strength",
    result: "You hold down a terrified Alsatian for its vaccinations. It calms the second you touch it. Dr. Hale notices, and says nothing."
  }],
  wren: [{
    text: "Sit for one of Wren's portraits",
    times: ["Afternoon", "Evening"],
    energy: 5, pay: 20, payStat: "charm",
    result: "You don't show up in mirrors, but you show up in paint. Wren keeps frowning at the canvas. \"Your face won't stay still,\" she says, though you haven't moved."
  }]
});

// ---------- Scenes ----------

Object.assign(Scenes, {

  ashgrove(game) {
    const choices = [];
    if (game.time === "Afternoon" || game.time === "Evening") {
      choices.push({
        text: "Listen to the professor's town history",
        time: 1, daily: "ashgroveTalk", effect: { charm: 1 },
        result: this.random([
          "\"Bloodville was founded in 1847 by four families,\" Ashgrove says, \"and by 1850 only three of them were still taking visitors in daylight.\" He winks at you. You can't tell if he knows. (+1 charm)",
          "\"Every town has a story about a woman in the graveyard,\" he says. \"Ours is the only one where the parish paid her rent.\" He shows you the ledger to prove it. (+1 charm)",
          "He shows you a photograph from 1923: the bank staff, lined up outside. Third from the left is a young clerk with your father's face. Ashgrove taps it. \"Family resemblance,\" he says, mildly. (+1 charm)"
        ])
      });
      if (typeof vaneActive === "function" && vaneActive() && !game.flags.vaneLairHint && !game.flags.vaneLair) {
        choices.push({
          text: "Ask about the Vane family",
          time: 1, story: true, setFlags: ["vaneLairHint"],
          result: "Ashgrove pulls out a map older than the graveyard wall. \"The Vanes. First family, before the town had a name. They were buried in the oldest ground, here.\" His finger rests on the far end of the cemetery. \"Funny. Nobody's ever found the bodies.\" (Where Isolde sleeps: the oldest part of the graveyard.)"
        });
      }
    }
    return {
      speaker: "",
      bg: HOUSES.ashgrove.bg,
      text: this.byTime(game, {
        Morning: "The curtains at Professor Ashgrove's are drawn. A note on the door: \"Mornings are for sleeping. Come back after lunch.\"",
        Afternoon: "Professor Elias Ashgrove, retired, opens the door in a cardigan held together by habit. Behind him the hall is stacked with books to the ceiling. \"Ah! A young person who reads. Come in, come in.\"",
        Evening: "The professor is at his desk under a green lamp, surrounded by maps of Bloodville that disagree with each other. \"Sit. Mind the archive. Mind ALL the archive.\"",
        Night: "One lamp still on, upstairs. Through the window you can see the professor asleep over an open book."
      }),
      choices
    };
  },

  reyes(game) {
    const choices = [];
    if (game.time === "Morning") {
      choices.push({
        text: "Have coffee with Dana after her shift",
        time: 1, daily: "reyesTalk", effect: { reputation: 1 },
        result: this.random([
          "Dana drinks her coffee, you hold yours. \"Three car crashes and a man who swallowed a key. Again. Same man.\" She laughs until she has to put her head down on the table. (+1 reputation)",
          "\"We had a girl in last week with two little holes in her neck,\" Dana says, very casually, watching you. \"Said it was a stapler.\" She sips her coffee. \"I wrote down stapler.\" (+1 reputation)"
        ])
      });
    }
    if (game.energy < 30 && (game.time === "Morning" || game.time === "Afternoon")) {
      choices.push({
        text: "Get Dana to patch you up ($20)",
        time: 1, require: { money: 20 }, effect: { money: -20, energy: 20 },
        result: "She looks at the bruises, at your colour, and sighs. A vitamin shot, a strapping, and a stern talking-to. You feel better than you have in days. (+20 energy, -$20)"
      });
    }
    return {
      speaker: "",
      bg: HOUSES.reyes.bg,
      text: this.byTime(game, {
        Morning: "Dana Reyes is just home from the night shift at Bloodville General, still in scrubs, kettle on. \"You look terrible,\" she says, which from a nurse is almost a greeting.",
        Afternoon: "Dana's asleep. Blackout blinds, a sign on the door: NIGHT SHIFT. KNOCK AND DIE.",
        Evening: "Dana's on the porch in her coat, keys in hand, about to leave for work. \"Can't stop. Come by in the morning.\"",
        Night: "Dana's car is gone. She's at the hospital, saving someone, probably."
      }),
      choices
    };
  },

  pruitt(game) {
    const choices = [];
    if (game.time === "Evening" || game.time === "Night") {
      choices.push({
        text: "Join game night",
        time: 1, daily: "pruittGames", effect: { energy: 10, reputation: 1 },
        result: this.random([
          "You've got reflexes nobody can beat and you lose anyway, on purpose, three times, because the twins look so happy. They declare you \"weirdly good at this\". (+10 energy, +1 reputation)",
          "Jonah makes everyone play a board game that takes four hours. You win. Jules calls for a rematch. It's the most normal night you've had in months. (+10 energy, +1 reputation)"
        ])
      });
    }
    return {
      speaker: "",
      bg: HOUSES.pruitt.bg,
      text: this.byTime(game, {
        Morning: "The Pruitt house is silent. Pizza boxes on the porch. The twins went to bed about an hour ago.",
        Afternoon: "Jonah Pruitt answers the door in a dressing gown. \"Game night's later. You're coming, right? Jules says you're coming.\"",
        Evening: "Every light in the Pruitt house is on. Jonah and Jules have pushed the furniture against the walls for game night, and people keep arriving with snacks.",
        Night: "Game night at the Pruitts' has gone feral. Someone is crying about a board game. Someone else is asleep in the bath. The music is loud enough to cover anything."
      }),
      choices
    };
  },

  calloway(game) {
    const choices = [];
    if (game.time === "Morning" || game.time === "Afternoon") {
      choices.push({
        text: "Have tea and hear the gossip",
        time: 1, daily: "callowayTea", effect: { reputation: 1 },
        result: this.random([
          "\"That Ren is having parties AGAIN,\" Mrs. Calloway says. \"And that detective goes to the college every afternoon like clockwork. I time him.\" She pours you tea you won't drink. (+1 reputation)",
          "\"You know who you look like? A boy who courted me in 1958. Malrik something. Same eyes.\" She sighs. \"He never got any older, in my head.\" (+1 reputation)",
          "Mrs. Calloway knows who's sleeping with whom, who owes money to the brokers, and which house on the street is empty. \"Number three. Nobody's lived there in years. Children say it's haunted.\" (+1 reputation)"
        ])
      });
    }
    return {
      speaker: "",
      bg: HOUSES.calloway.bg,
      text: this.byTime(game, {
        Morning: "Mrs. Agnes Calloway is on her porch with binoculars, \"birdwatching\". She waves you up. \"The kettle's on. It's always on.\"",
        Afternoon: "Mrs. Calloway's front room: doilies, a carriage clock, and photographs of five decades of Bloodville. She has a biscuit tin out before you've sat down.",
        Evening: "Mrs. Calloway's curtains are drawn for her programmes. You can hear the television from the gate.",
        Night: "Dark. Mrs. Calloway goes to bed at nine sharp and she'll tell anyone who asks."
      }),
      choices
    };
  },

  holt(game) {
    const choices = [];
    if (game.time !== "Night") {
      choices.push({
        text: "Train with Gideon ($20)",
        time: 1, daily: "holtTrain",
        require: { money: 20, energy: 20 },
        effect: { money: -20, energy: -20, strength: 1 },
        result: this.random([
          "Gideon Holt holds the pads and you hit them until the stitching splits. \"Where's a skinny kid like you get a punch like that?\" He doesn't wait for an answer. (+1 strength, -20 energy, -$20)",
          "Rope, bag, sprints, more rope. Gideon times you and then times you again because the first time can't be right. (+1 strength, -20 energy, -$20)"
        ])
      });
      choices.push({
        text: "Spar for money",
        time: 1, daily: "holtSpar",
        require: { energy: 15 },
        effect: { energy: -15 },
        check: { stat: "strength", target: 14 },
        success: { effect: { money: 40, reputation: 1 }, text: "You hold back, and it's still over in one round. The regulars who bet on you buy you a drink you pour into a plant. (+$40, +1 reputation)" },
        fail: { effect: { energy: -10 }, text: "A retired boxer called Moose teaches you about humility. You don't bruise, but your pride does. (-10 energy)" }
      });
    }
    return {
      speaker: "",
      bg: HOUSES.holt.bg,
      text: this.byTime(game, {
        Morning: "Gideon Holt's garage door is up and the radio's on. Heavy bags, a bench, a sign: NO PAIN, NO REFUNDS. Gideon is doing pull-ups with a cigarette in his mouth.",
        Afternoon: "The garage gym is busy: two students, a postman, and Gideon shouting at all of them equally.",
        Evening: "Evening sparring at Holt's. A ring marked out in tape on the concrete, and a crowd of regulars who bet on everything.",
        Night: "The garage door is down. Gideon's asleep on the weight bench again; you can hear him snoring from the street."
      }),
      choices
    };
  },

  lark(game) {
    const choices = [];
    if (game.time === "Evening" || game.time === "Night") {
      choices.push({
        text: "Play music with Lark",
        time: 1, daily: "larkMusic", effect: { charm: 1, energy: -5 },
        result: this.random([
          "Lark hands you a bass and teaches you three chords. You learn them in a minute and play them for an hour. \"You've got old hands,\" they say. \"Like you've been doing this forever.\" (+1 charm)",
          "Lark plays you a song they wrote about the graveyard. It's about you, a bit, though they don't say so. (+1 charm)"
        ])
      });
    }
    return {
      speaker: "",
      bg: HOUSES.lark.bg,
      text: this.byTime(game, {
        Morning: "Lark doesn't do mornings. The door has a handwritten sign: \"SLEEPING. GO AWAY. (with love)\".",
        Afternoon: "Lark answers the door blinking and wrapped in a duvet. \"Is it day? Gross. Come back when it's dark.\"",
        Evening: "Lark is awake and tuning a guitar in a room full of fairy lights and old amplifiers. They've never once asked why you only visit after sunset.",
        Night: "Lark is in their element at 2 a.m.: guitar on their knee, tea going cold, a notebook full of lyrics. \"Night people,\" they say, \"have to stick together.\""
      }),
      choices
    };
  },

  morales(game) {
    const choices = [];
    if (!game.flags.moralesGift && game.time !== "Night") {
      choices.push({
        text: "Drop off a gift for the baby ($20)",
        time: 1, require: { money: 20 }, effect: { money: -20, reputation: 3 }, setFlags: ["moralesGift"],
        result: "A soft black rabbit with button eyes. Lucía Morales cries a little, from tiredness mostly. \"Everyone on this street brings casseroles. You're the first one who brought something for HER.\" (+3 reputation, -$20)"
      });
    }
    return {
      speaker: "",
      bg: HOUSES.morales.bg,
      text: this.byTime(game, {
        Morning: "Tomás Morales is leaving for work with a baby bag over his shoulder instead of his briefcase. He notices, swears, and goes back in.",
        Afternoon: "Lucía Morales is walking the baby up and down the front path, trying to get her to sleep. She looks like she hasn't slept herself since spring.",
        Evening: "The Morales house at bath time: splashing, singing, one adult voice begging for mercy. Lucía opens the door with a towel over her shoulder. \"Please tell me you're here to babysit.\"",
        Night: "One small light in the nursery window. You can hear the baby's heartbeat from the street, quick and light as a bird's."
      }),
      choices
    };
  },

  crane(game) {
    const choices = [];
    choices.push({
      text: "Plant a fake lead on his blog",
      time: 1, daily: "craneLead",
      check: { stat: "charm", target: 14 },
      success: { effect: { suspicion: -15 }, text: "You leave an anonymous comment about \"pale figures out by the old mill\". By evening Silas has posted four thousand words about the mill, and so has every other crank in the county. (-15 suspicion)" },
      fail: { effect: { suspicion: 10 }, text: "Silas traces the comment to the college library at the exact hour you were there. His next post is titled \"THE STUDENT\". (+10 suspicion)" }
    });
    if (game.time === "Night") {
      choices.push({
        text: "Break in and wipe his hard drive",
        time: 1, daily: "craneBreakIn",
        check: { stat: "strength", target: 13, hungerBonus: 5 },
        success: { effect: { suspicion: -25 }, text: "The back window, the stairs, the office full of red string. You're gone in four minutes, and so are three years of Silas Crane's notes. His next post just says: \"THEY KNOW.\" (-25 suspicion)" },
        fail: { effect: { suspicion: 15, reputation: -5 }, text: "A motion-sensor floodlight, a camera you didn't see, and Silas Crane screaming from the landing. Grainy footage of a figure in your coat is online by morning. (+15 suspicion, -5 reputation)" }
      });
    }
    const level = game.suspicion >= 60 ? "Your college photo is pinned in the middle of the board, circled twice."
      : game.suspicion >= 30 ? "Somewhere near the middle, there's a blurry photo of someone in your coat."
      : "You're not on it. Yet.";
    return {
      speaker: "",
      bg: HOUSES.crane.bg,
      text: `${this.byTime(game, {
        Morning: "Silas Crane is in his front garden in a dressing gown, pointing a camera at the sky.",
        Afternoon: "Silas Crane runs \"Bloodville After Dark\", a blog about the things that go missing in this town. Through his front window: a wall of maps, photographs and red string.",
        Evening: "Silas Crane is livestreaming from his kitchen table. \"Another missing dog on Elm Street, folks. You know what I'm going to say.\"",
        Night: "Silas Crane's office light is on. He's asleep at the desk with his headphones on, and the window behind him is open an inch."
      })} ${level}`,
      choices
    };
  },

  hollow(game) {
    const choices = [];
    if (!game.flags.hollowSearched) {
      choices.push({
        text: "Search the house",
        time: 1, setFlags: ["hollowSearched"], effect: { money: 60 },
        result: "Dust, broken furniture, a child's drawing of a pale man on the nursery wall. Under a loose board in the main bedroom, a biscuit tin of old banknotes that nobody has come back for. (+$60)"
      });
    }
    choices.push({
      text: "Rest in the cellar",
      time: 1, effect: { energy: 20 },
      result: "The cellar is cold, black and perfectly quiet. You lie down on the earth floor and sleep the sleep of the dead for an hour. (+20 energy)"
    });
    return {
      speaker: "",
      bg: HOUSES.hollow.bg,
      text: this.byTime(game, {
        Morning: "The Hollow House: boarded windows, a sagging porch, a FOR SALE sign from a decade ago. In daylight it just looks sad.",
        Afternoon: "Kids dare each other to touch the Hollow House's door, then run. Nobody has lived here in years. The back door isn't even locked.",
        Evening: "As the light goes, the Hollow House looks less empty, not more. Something about the windows.",
        Night: "The Hollow House at night. You know, the way your kind knows these things, that someone like you lived here once."
      }),
      choices
    };
  },

  hale(game) {
    return {
      speaker: "",
      bg: HOUSES.hale.bg,
      text: this.byTime(game, {
        Morning: "Dr. Imogen Hale runs a veterinary clinic from her front room. The waiting room is a sofa, two cats and a nervous spaniel. \"Come in, come in. Don't mind Bishop, he bites.\"",
        Afternoon: "Dr. Hale is stitching up a tabby on the kitchen table. \"Hold this. No, the other end. Good. You've got steady hands.\"",
        Evening: "The clinic is closed. Dr. Hale is out in the garden with a glass of wine and an old greyhound asleep across her feet. \"Emergencies only after six.\"",
        Night: "The clinic's dark. A sign on the door gives an emergency number, and below it, in different handwriting: \"Animals only.\""
      }),
      choices: []
    };
  },

  wren(game) {
    const choices = [];
    if (game.time !== "Morning") {
      const nyx = knowsCharacter("nyx");
      choices.push({
        text: "Look at Wren's paintings",
        time: 1, daily: "wrenTalk",
        ...(nyx ? { affection: { nyx: 2 } } : { effect: { charm: 1 } }),
        result: nyx
          ? "Half of Wren's paintings are of Nyx: reading, sleeping, laughing at something off the canvas. \"She talks about you, you know. Her mysterious stepsibling.\" Wren smiles. \"Tell her I said so.\" (+2 affection with Nyx)"
          : "Wren's paintings are all faces, all at night, all lit from somewhere you can't see. \"I paint people the way they look when they think nobody's watching.\" (+1 charm)"
      });
    }
    return {
      speaker: "",
      bg: HOUSES.wren.bg,
      text: this.byTime(game, {
        Morning: "Wren's studio blinds are down. She paints all night and sleeps all morning, like someone else you know.",
        Afternoon: "Wren Ashby's front room is a studio: canvases everywhere, turpentine in the air, a record playing. She waves a brush at you. \"Sit anywhere that isn't wet.\"",
        Evening: "Wren is painting by lamplight, a canvas of the graveyard at night, eerily exact. \"Do you think the dead mind being painted?\"",
        Night: "Wren is still at it at midnight. \"The light's better now,\" she says, though there isn't any."
      }),
      choices
    };
  }
});

// Every house ends with a way out, so a closed door is never a dead end.
Object.keys(HOUSES).forEach(key => {
  const scene = Scenes[key];
  Scenes[key] = function (game) {
    const data = scene.call(this, game);
    data.choices = [...(data.choices || []), { text: "Go somewhere else", action: "openMap", system: true }];
    return data;
  };
});
