// scenes.js - Location scenes and the Kell case (Detective Harrow's storyline).
// Scenes here are looked up after story.js and es.js, so a scene with the
// same name in either of those replaces the one here.
// Each scene returns { speaker, text, portrait, side, bg, choices }, and the
// choices use the fields described above handleChoice in game.js.

const Scenes = {
  random(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  getScene(name, game) {
    if (!name || name === "random" || name.startsWith("get") || name.startsWith("by")) return null;
    const scene = this[name];
    return typeof scene === "function" ? scene.call(this, game) : null;
  },

  // Text for the current time of day. Each entry can be a list to pick from.
  byTime(game, texts) {
    const t = texts[game.time] || texts.default;
    return Array.isArray(t) ? this.random(t) : t;
  },

  // ---------- Opening (new game only) ----------

  intro(game) {
    return {
      noSystem: true,
      bg: "#0a0507",
      portrait: "protagonist",
      side: "left",
      text: `Bloodville. A college, a graveyard, a market that only opens after dark, and a lot of people minding their own business. You're ${game.name}, and you're a vampire. So is your father, Malrik. Your stepmother Vespera isn't, and neither are her daughters, Sable and Nyx. Somehow, the five of you make it work. Most days.`,
      choices: [
        { text: "How does a day work?", action: "intro2" },
        { text: "Skip, I know how this goes", action: "homeMorning" }
      ]
    };
  },

  intro2(game) {
    return {
      noSystem: true,
      bg: "#0a0507",
      portrait: "protagonist_annoyed",
      side: "left",
      text: "Every day has a morning, an afternoon, an evening and a night, and each lets you do three things. Travel, work, see people, feed. Every night your blood runs thinner. Go three days without feeding and the hunger takes over, and someone always sees. The more people trust you, the easier it gets. And in this town, someone is always watching.",
      choices: [
        { text: "Get up", action: "homeMorning" }
      ]
    };
  },

  // ---------- Home ----------

  downstairs(game) {
    const who = presentCharacters().map(id => CHARACTERS[id].name);
    const text = who.length
      ? this.random([
        `The kitchen smells of coffee and toast, food you haven't been able to eat in years. ${who.join(" and ")} ${who.length > 1 ? "are" : "is"} here.`,
        `${who.join(" and ")} look${who.length > 1 ? "" : "s"} up as you come in. For a moment nobody says anything, the way families do.`
      ])
      : this.random([
        "The house is empty. A note on the fridge in Vespera's handwriting: 'Back later. There's a bag in the cooler if you need it.'",
        "Nobody's around. The clock in the hall ticks too loudly. You stand in the kitchen for a while, pretending you came down for something."
      ]);
    return {
      speaker: "",
      text,
      portrait: "protagonist",
      side: "left",
      choices: [{ text: "Back upstairs", action: "returnLocation" }]
    };
  },

  window(game) {
    let text = this.byTime(game, {
      Morning: "Grey light over grey roofs. The milk van, a dog walker, a jogger who doesn't know how easy it would be. Bloodville, waking up.",
      Afternoon: "The street is quiet in the afternoon haze. The sun stings even through the glass, so you don't stay long.",
      Evening: "The streetlights come on one by one. Across the road, a family sits down to dinner with the curtains open.",
      Night: "The town is asleep, mostly. Somewhere a window is still lit, and you can hear a heartbeat from three houses away if you try."
    });
    if (game.flags.caseOpen && !game.flags.caseClosed && !game.flags.harrowDead && game.suspicion >= 40) {
      text += " A grey car is parked at the end of the street with its engine off. Someone inside is drinking coffee, and watching your house.";
    }
    return {
      speaker: "",
      text,
      portrait: "protagonist",
      side: "left",
      choices: [{ text: "Step back from the window", action: "returnLocation" }]
    };
  },

  thinkCollege(game) {
    return {
      speaker: "",
      text: this.random([
        "Bloodville College only teaches at night, which is the only reason you could enrol. Lectures in the evening, the library open until dawn. Full of people who wouldn't notice if you never ate.",
        "You think about the college: the lecture halls, the night library, and all those students with nowhere to be. You could learn something there. Or find someone."
      ]),
      portrait: "protagonist",
      side: "left",
      choices: [
        { text: "Head to the college", action: "travel_college" },
        { text: "Not now", action: "returnLocation" }
      ]
    };
  },

  // ---------- College ----------

  college(game) {
    const text = this.byTime(game, {
      Morning: "The college is locked and dark, sleeping off the night. A cleaner mops the steps and doesn't look up.",
      Afternoon: "The doors are open, but the halls are nearly empty. A few early students drift in, yawning, ahead of the evening lectures.",
      Evening: [
        "Bloodville College comes alive at dusk. Gas lamps in the arches, students on every staircase, the hum of a hundred heartbeats.",
        "The bell for the first lecture rings. Students push past you, warm and loud and completely unaware of what you are."
      ],
      Night: "The night library glows at the end of the long hall. A few students sleep on their books. The lecture rooms are dark and very quiet."
    });
    const choices = [
      {
        text: "Sit in on a lecture",
        time: 1,
        daily: "lecture",
        require: { time: ["Evening", "Night"] },
        effect: { charm: 1, energy: -5 },
        result: this.random([
          "A lecture on Romantic poetry. The professor reads Byron like he means it. You learn how people talk about wanting things. (+1 charm, -5 energy)",
          "Anatomy, of all things. You sit at the back and know the circulatory system better than the lecturer does. You ask one question, and three people turn to look at you. (+1 charm, -5 energy)",
          "Philosophy: what makes something a person. The student next to you lends you a pen and tells you her name. (+1 charm, -5 energy)"
        ])
      },
      {
        text: "Look through the restricted archive",
        time: 1,
        require: { time: ["Evening", "Night"] },
        disabledReason: game.flags.readArchive ? "you've read everything useful there" : null,
        setFlags: ["readArchive"],
        effect: { charm: 2 },
        result: "Behind a locked cage in the library basement: town records going back three hundred years. The same names appear again and again, a century apart, in different handwriting. Some families in Bloodville have never died. One name stands out, a merchant who 'dealt in tonics' in 1790, and again in 1880: C. Ashe. (+2 charm)"
      },
      { text: "Read the notice board", action: "collegeBoard" }
    ];
    if (game.flags.caseOpen && !game.flags.clueMira) {
      const sable = presentCharacters().includes("sable");
      if (sable) {
        choices.unshift({
          text: "Ask Sable about Mira Kell",
          require: { affection: { sable: 30 } },
          time: 1,
          setFlags: ["clueMira"],
          affection: { sable: 2 },
          result: "Sable's face goes still. \"We had chemistry together. She was broke. Like, really broke. She sold blood at the market every week to make rent.\" She hugs her books. \"Last time I saw her, she was going to a party at Ren's. She was happy. She said she'd met someone.\" (Clue found: Mira's last night. +2 affection with Sable)",
          portrait: "sable_sad"
        });
      }
      choices.unshift({
        text: "Ask around about Mira Kell",
        time: 1,
        daily: "askMira",
        require: { time: ["Afternoon", "Evening", "Night"] },
        check: { stat: "charm", target: 13, reputationMatters: true },
        success: {
          setFlags: ["clueMira"],
          text: "A girl from Mira's class talks to you on the library steps. \"She sold her blood at the market. Every week, for rent. Weird, right? The last time I saw her she was going to a party at Ren's.\" (Clue found: Mira's last night)"
        },
        fail: {
          effect: { suspicion: 5 },
          text: "People stop talking when you ask. Someone takes a photo of you on their phone. By tomorrow, Harrow will know you've been asking about her. (+5 suspicion)"
        }
      });
    }
    return { speaker: "", text, choices };
  },

  collegeBoard(game) {
    const notices = [
      "TUTORS WANTED for the night library. Good references essential.",
      "Lost: one black cat, answers to Lucifer. Probably in the graveyard.",
      "Blood drive this Friday! Help save a life. (Someone has drawn fangs on the drop of blood.)"
    ];
    if (game.flags.caseOpen) {
      notices.unshift(game.flags.caseClosed
        ? "A memorial notice for Mira Kell, with flowers pinned beneath it. Someone has written underneath: 'Justice, at last.'"
        : "MISSING, then crossed out and rewritten: IN MEMORY OF MIRA KELL. A photo of a smiling girl. 'If you know anything, call Detective Harrow.'");
    }
    return {
      noSystem: true,
      speaker: "",
      text: notices.slice(0, 3).map(n => `A notice: ${n}`).join(" "),
      portrait: game.flags.caseOpen ? "mira" : null,
      choices: [{ text: "Back", action: "returnLocation" }]
    };
  },

  // ---------- School Yard ----------

  schoolyard(game) {
    const text = this.byTime(game, {
      Morning: "The schoolyard in daylight. The sun prickles on the back of your neck, and the fountain throws light in your eyes. Students cut across the grass, late for something.",
      Afternoon: [
        "Afternoon in the school yard: groups on the grass, someone playing guitar badly, the fountain choked with leaves. You keep to the shade of the chapel.",
        "The bell has gone, and the yard is full of noise. Sable's friends hold court on the fountain steps."
      ],
      Evening: "The yard empties as the light goes. The chapel windows turn orange, then red, then dark.",
      Night: "The school yard at night belongs to couples, smokers, and you. The fountain whispers to itself in the dark."
    });
    const choices = [
      {
        text: "Sit by the fountain",
        time: 1,
        daily: "fountain",
        effect: { energy: 10 },
        result: this.random([
          "You sit on the cold stone and let the sound of the water fill your head. For a while the hunger is somewhere far away. (+10 energy)",
          "A sparrow lands near your hand, decides you're not a threat, and stays. You don't move until it leaves. (+10 energy)"
        ])
      },
      {
        text: "Watch the students",
        time: 1,
        daily: "watchStudents",
        effect: { charm: 1 },
        result: this.random([
          "You watch how they flirt, how they lie, how they lean in when they mean it. You're learning to be a person again, or at least to look like one. (+1 charm)",
          "A boy tells a joke and the whole group laughs. You practise the laugh under your breath until it sounds real. (+1 charm)"
        ])
      }
    ];
    if (game.flags.caseOpen && !game.flags.sawMemorial) {
      choices.unshift({
        text: "Look at the memorial by the chapel",
        setFlags: ["sawMemorial"],
        portrait: "mira",
        result: "Candles in jam jars, wilted flowers, a photo of Mira Kell laughing at someone off camera. One card is newer than the others: 'Mira, I'm so sorry. I should have walked you home. If anyone knows anything, come to mine. Ren.' Ren, whose house you know well."
      });
    }
    return { speaker: "", text, choices };
  },

  // ---------- Graveyard ----------

  graveyard(game) {
    let text = this.byTime(game, {
      Morning: "The graveyard in the morning mist. The caretaker is raking leaves off the paths. Crows argue on the chapel roof.",
      Afternoon: "Sunlight on the old stones. A widow kneels by a fresh grave. You keep to the shadow of the yews.",
      Evening: "Dusk in the graveyard. The gate creaks shut behind the last mourner, and the dead have the place to themselves. Almost.",
      Night: [
        "The graveyard at night: fog between the headstones, the crypt door ajar, the smell of wet earth. You feel more at home here than anywhere.",
        "Moonlight on marble. Something moves between the graves, a fox, probably. Your eyes see everything."
      ]
    });
    if (game.flags.caseOpen && !game.flags.caseClosed) {
      text += " A strip of torn police tape still flutters by the old crypt.";
    }
    const choices = [
      {
        text: "Train among the headstones",
        time: 1,
        daily: "trainGraves",
        require: { energy: 10 },
        effect: { strength: 1, energy: -10 },
        result: "Leaping between the stones, lifting a fallen angel back onto her plinth, sprinting the length of the wall. Your body remembers what it is. (+1 strength, -10 energy)"
      },
      {
        text: "Rest in the old crypt",
        time: 1,
        daily: "crypt",
        effect: { energy: 15 },
        result: presentCharacters().includes("nyx")
          ? "Nyx is already there, sketching by candlelight. She shifts over on the stone bench without a word, and you lie with your head in her lap while she draws. (+15 energy)"
          : "Cold stone, total dark, perfect silence. You sleep the way your kind is meant to, and wake feeling stronger. (+15 energy)"
      }
    ];
    if (game.flags.caseOpen && !game.flags.clueToken) {
      choices.unshift({
        text: "Search where Mira was found",
        time: 1,
        daily: "searchCrime",
        check: { stat: "strength", target: 12, hungerBonus: 15 },
        success: {
          setFlags: ["clueToken"],
          text: "You follow the smell the police couldn't: old blood, cold blood, another vampire. In the moss behind the crypt, something glints. A brass token stamped with a crescent moon. You've seen these before, at the Dark Market. (Clue found: the crescent token. Being hungry sharpens your senses.)"
        },
        fail: {
          effect: { suspicion: 3 },
          text: "Nothing but trampled grass and cigarette ends. The caretaker watches you crawling about by the crypt and makes a note to tell the police. (+3 suspicion. Being hungry sharpens your senses.)"
        }
      });
    }
    return { speaker: "", text, choices };
  },

  // ---------- Dark Market ----------

  market(game) {
    const text = this.byTime(game, {
      Morning: "The Dark Market is half asleep: shutters down, lanterns out, a few stallholders counting last night's takings.",
      Afternoon: "Stalls opening one by one. Bottles clink, and someone is sharpening knives. The good stuff only comes out after dark.",
      Evening: [
        "Red lanterns under the arches and the smell of copper in the air. The Dark Market sells what the rest of Bloodville pretends doesn't exist.",
        "The market is filling up: herbalists, charm sellers, and the blood vendors with their cold boxes, doing quiet business."
      ],
      Night: "The Dark Market at its busiest. Faces in hoods, money changing hands under the counters. Behind the blood vendor's stall, a door you've never seen open."
    });
    const choices = [
      { text: "Listen to the gossip", time: 1, daily: "gossip", action: "marketGossip" },
      {
        text: "Have your fortune read ($10)",
        daily: "fortune",
        require: { money: 10 },
        effect: { money: -10 },
        action: "marketFortune"
      }
    ];
    if (game.flags.clueToken && !game.flags.clueLedger) {
      choices.unshift({ text: "Ask about the crescent token", action: "marketToken" });
    }
    if (game.flags.caseOpen && !game.flags.caseClosed && caseClues() >= CLUES_TO_CONFRONT) {
      choices.unshift({
        text: "Go through the door behind the blood stall",
        require: { time: ["Night"] },
        action: "corvinDen"
      });
    }
    return { speaker: "", text, choices };
  },

  marketGossip(game) {
    const rep = reputationTier().name.toLowerCase();
    const heat = game.suspicion >= 70
      ? "\"That detective's been asking about you by name,\" the knife sharpener mutters. \"Whatever you did, stop doing it.\""
      : game.suspicion >= 40
        ? "\"Copper was in here asking questions,\" someone says. \"Your name came up. Not the first time.\""
        : "Nobody's mentioning the police, which is how you like it.";
    let caseNews = "";
    if (game.flags.caseOpen && !game.flags.caseClosed) {
      caseNews = game.flags.harrowDead
        ? ""
        : " They say Harrow has been here most nights, watching the blood stalls.";
    } else if (game.flags.caseClosed) {
      caseNews = game.flags.harrowDead
        ? " Nobody talks about the detective who went missing. Nobody looks at you when the subject comes up, either."
        : " They're still talking about the night the old broker vanished.";
    }
    return {
      noSystem: true,
      speaker: "",
      text: `You lean on a stall and listen. As far as the market's concerned, you're ${rep}. ${heat}${caseNews}`,
      choices: [{ text: "Back", action: "returnLocation" }]
    };
  },

  marketFortune(game) {
    let hint;
    if (!game.flags.caseOpen) {
      hint = "\"Death in the graveyard,\" the old woman says, turning a card. \"Not yours. Not by your hand. But they'll say it was.\"";
    } else if (game.flags.caseClosed) {
      hint = "\"The cards are quiet,\" she says. \"Whatever was hunting in this town, it's done.\" She looks up. \"Or it's you.\"";
    } else if (!game.flags.clueToken) {
      hint = "\"Go back to where the girl was found. Your nose knows more than the police.\" She taps the Moon card.";
    } else if (!game.flags.clueMira) {
      hint = "\"Ask the girl's friends at the college. The living remember what the dead can't tell.\"";
    } else if (!game.flags.clueParty && !game.flags.clueLedger) {
      hint = "\"A party. A man in grey. Ask the host.\" She shivers. \"And the brokers keep books, you know. They write everything down.\"";
    } else if (caseClues() < CLUES_TO_CONFRONT) {
      hint = "\"You're close. One more thread, and you'll see the whole web.\"";
    } else {
      hint = "\"He waits behind the door, at night. Old. Very old.\" She puts the cards away fast. \"Bring a friend. Or bring a stake.\"";
    }
    return {
      noSystem: true,
      speaker: "",
      speaker: "Fortune teller",
      text: `A fortune teller with milky eyes takes your $10 and spreads her cards. ${hint}`,
      portrait: "fortune_teller",
      choices: [{ text: "Back", action: "returnLocation" }]
    };
  },

  marketToken(game) {
    return {
      noSystem: true,
      speaker: "",
      portrait: "vendor",
      text: "You put the crescent token on the blood vendor's counter. He goes very still. \"Where'd you get that?\" His eyes flick to the door behind his stall. \"Those belong to the brokers. The old ones. I don't talk about the old ones.\"",
      choices: [
        {
          text: "Slide him some money ($40)",
          require: { money: 40 },
          effect: { money: -40 },
          setFlags: ["clueLedger"],
          result: "The money vanishes. So does he, for a minute, and he comes back with a ledger page torn out and folded small. 'M. Kell, 2 pints' every week, and then, on the night she died: 'M. Kell, all of it. C.A.' \"You didn't get it from me.\" (-$40. Clue found: the broker's ledger)"
        },
        {
          text: "Talk him round",
          time: 1,
          check: { stat: "charm", target: 15, reputationMatters: true },
          success: {
            setFlags: ["clueLedger"],
            text: "You tell him about Mira, about her photo on the memorial. He swallows hard and shows you the ledger. 'M. Kell, 2 pints' every week, and on the night she died: 'M. Kell, all of it. C.A.' (Clue found: the broker's ledger)"
          },
          fail: {
            text: "\"I sell blood. I don't sell names.\" He turns his back on you. You can try again another day."
          }
        },
        {
          text: "Pin him to the counter",
          time: 1,
          check: { stat: "strength", target: 16, hungerBonus: 5 },
          success: {
            effect: { reputation: -3 },
            setFlags: ["clueLedger"],
            text: "He gives up the ledger with your hand at his throat. 'M. Kell, 2 pints' every week, and on the night she died: 'M. Kell, all of it. C.A.' The whole market saw you do it. (-3 reputation. Clue found: the broker's ledger)"
          },
          fail: {
            effect: { reputation: -3, suspicion: 5 },
            text: "Two of the brokers' men pull you off him and throw you into the street. Someone was watching who'll talk to Harrow. (-3 reputation, +5 suspicion)"
          }
        },
        { text: "Pocket the token and leave", action: "returnLocation" }
      ]
    };
  },

  // ---------- Friend's House ----------

  friendshouse(game) {
    const text = this.byTime(game, {
      Morning: "Ren's house the morning after: empty bottles, someone asleep under a coat on the floor, the fire burned down to ash.",
      Afternoon: "Ren's place in the afternoon. Ren's on the sofa in a dressing gown, watching cartoons, and waves you in without looking.",
      Evening: [
        "Ren's house is filling up. Candles everywhere, music too loud, a fire roaring in the grate. Ren hugs you at the door like always.",
        "Another party at Ren's. Half the college is here, and the other half is on its way."
      ],
      Night: "Ren's party has reached the honest part of the night: people crying in the kitchen, people kissing on the stairs, people asleep by the fire."
    });
    const choices = [
      {
        text: "Join the party",
        time: 1,
        daily: "party",
        require: { time: ["Evening", "Night"], energy: 10 },
        effect: { charm: 2, energy: -10 },
        result: this.random([
          "You dance badly on purpose, laugh at the right moments, and let someone tell you their whole life story. Nobody notices you never drink. (+2 charm, -10 energy)",
          "Truth or dare by the fireplace. You pick truth, and lie beautifully. (+2 charm, -10 energy)"
        ])
      },
      {
        text: "Play cards with Ren's friends",
        time: 1,
        daily: "cards",
        require: { money: 20 },
        check: { stat: "charm", target: 12 },
        success: {
          effect: { money: 35 },
          text: "You can hear their heartbeats speed up when they bluff. It hardly seems fair. (+$35)"
        },
        fail: {
          effect: { money: -20 },
          text: "Ren's cousin cleans everyone out, including you. (-$20)"
        }
      },
      {
        text: "Crash on the sofa",
        time: 1,
        daily: "sofa",
        effect: { energy: 10 },
        result: "Ren throws a blanket over you and turns the music down a notch, which is love, in Ren's language. (+10 energy)",
        portrait: "ren"
      }
    ];
    const renHere = game.time !== "Morning";
    if (game.flags.caseOpen && !game.flags.clueParty && (game.flags.clueMira || game.flags.sawMemorial)) {
      choices.unshift({ text: "Ask Ren about the night Mira disappeared", time: 1, setFlags: ["clueParty"], action: "renMira" });
    }
    return { speaker: "", text, portrait: renHere ? "ren" : null, choices };
  },

  renMira(game) {
    return {
      noSystem: true,
      portrait: "ren_sad",
      speaker: "Ren",
      text: "Ren takes you out to the back step, away from the noise. \"She was so happy that night. She'd met this guy at the market. Older, really pale, grey coat, a silver ring with a moon on it. He said his name was Corvin.\" Ren's hands are shaking. \"They left together. I let her go. I didn't even ask where.\" (Clue found: the man in grey)",
      choices: [
        { text: "\"It's not your fault.\"", action: "returnLocation" }
      ]
    };
  },

  // ---------- The case ----------

  caseNotes(game) {
    const found = CASE_CLUES.filter(c => game.flags[c.flag]);
    const n = found.length;
    let text = n
      ? `You lay it out on your bed. ${found.map(c => c.text).join(" ")}`
      : "You lay out what you know on your bed: a dead girl named Mira Kell, a detective who thinks you did it, and nothing else. Not yet.";
    if (n >= CLUES_TO_CONFRONT) {
      text += " It's enough. C. Ashe, the merchant in the college archive. C.A. in the ledger. Corvin, at Ren's party. Corvin Ashe, an old vampire, and he works out of the back room at the Dark Market. He'll be there at night.";
    } else {
      const hints = [];
      if (!game.flags.clueToken) hints.push("search where she was found");
      if (!game.flags.clueMira) hints.push("ask about her at the college");
      if (!game.flags.clueParty) hints.push("find out where she went on her last night");
      if (game.flags.clueToken && !game.flags.clueLedger) hints.push("find out what the crescent token means at the market");
      text += ` You need more. You could ${hints.join(", or ")}. (${n}/${CASE_CLUES.length} clues, ${CLUES_TO_CONFRONT} needed)`;
    }
    const choices = [];
    if (!game.flags.toldHarrow && !game.flags.harrowDead && n >= 2) {
      choices.push({
        text: "Call Harrow and tell him what you've found",
        require: { affection: { harrow: 25 } },
        setFlags: ["toldHarrow"],
        effect: { suspicion: -15 },
        affection: { harrow: 8 },
        result: "Harrow listens without interrupting, which is a first. \"A broker's ledger. A man in grey.\" A long pause. \"Either you're the best liar I've ever met, or you're trying to help me.\" When you find him, he says, call him first. (-15 suspicion, +8 affection with Harrow. Harrow will back you up.)",
        portrait: "harrow"
      });
    }
    choices.push({ text: "Put it away", action: "returnLocation" });
    return { speaker: "", text, portrait: "protagonist", side: "left", noSystem: true, choices };
  },

  corvinDen(game) {
    const harrowReady = game.flags.toldHarrow || game.flags.harrowAlly || getAffection("harrow") >= 40;
    return {
      noSystem: true,
      speaker: "Corvin Ashe",
      portrait: "corvin",
      text: "Behind the door: a long room lined with cold boxes, and an old man in a grey coat sitting at a desk, writing in a ledger by candlelight. A silver crescent ring on his finger. He doesn't look up. \"The young one who's been asking questions. Sit down. Do you know how many detectives this town has had? I've outlived eleven of them.\"",
      choices: [
        {
          text: "Signal Harrow to move in",
          disabledReason: game.flags.harrowDead ? "Harrow is gone"
            : harrowReady ? null : "Harrow doesn't trust you enough yet",
          effect: { reputation: 15, suspicion: -100 },
          affection: { harrow: 20 },
          setFlags: ["caseClosed", "harrowAlly", "endingJustice"],
          action: "endingJustice"
        },
        {
          text: "Fight him",
          time: 1,
          daily: "fightCorvin",
          require: { energy: 20 },
          check: { stat: "strength", target: 24, hungerBonus: 10 },
          success: {
            effect: { strength: 5, money: 200, suspicion: -40, reputation: -5, blood: 40 },
            setFlags: ["caseClosed", "brokersYours", "endingPredator"],
            action: "endingPredator"
          },
          fail: {
            effect: { energy: -30, blood: -15, suspicion: 5 },
            portrait: "corvin_angry",
            text: "He moves faster than anything you've ever seen. You come to in the alley behind the market with a cracked rib and the taste of your own blood. He let you live. He's laughing at you. You'll need to be stronger. (-30 energy, -15 blood, +5 suspicion)"
          }
        },
        { text: "Hear what he has to say", action: "corvinOffer" },
        { text: "Back out slowly", action: "returnLocation" }
      ]
    };
  },

  corvinOffer(game) {
    return {
      noSystem: true,
      speaker: "Corvin Ashe",
      portrait: "corvin",
      text: "He finally looks up. His eyes are the colour of old ice. \"The girl was an accident. I got greedy. It happens, at my age.\" He closes the ledger. \"But that detective is close now, and he'll hang it on you if he can't find me. So. Bring me Harrow, and you'll never be hungry again. Half the market, yours.\"",
      choices: [
        {
          text: "Accept. Harrow dies tonight.",
          effect: { money: 300, blood: 40, reputation: -10, suspicion: -100 },
          setFlags: ["caseClosed", "harrowDead", "corvinPartner", "endingThrone"],
          action: "endingThrone"
        },
        { text: "Refuse", action: "corvinDen" }
      ]
    };
  },

  // ---------- Endings ----------

  endingJustice(game) {
    return {
      noSystem: true,
      speaker: "",
      text: "You tap the phone in your pocket twice. Corvin is still smiling when the door comes off its hinges. Harrow comes through first, and he isn't holding a gun. He's holding a sharpened chair leg, and he knows exactly what to do with it. Afterwards there's only ash and a grey coat. Harrow sits down heavily. \"So. You lot are real.\" He looks at you for a long time. \"Mira's family gets an answer. The town gets a story about a fire. And you and I are going to have a very long talk.\" Bloodville sleeps a little easier. So do you. (THE KELL CASE: CLOSED. Ending: Justice. +15 reputation, suspicion cleared, +20 affection with Harrow)",
      portrait: "harrow",
      bg: "#0a0a12",
      choices: [{ text: "Life goes on in Bloodville", action: "returnLocation" }]
    };
  },

  endingPredator(game) {
    return {
      noSystem: true,
      speaker: "",
      text: "He's old, and you're hungry. In the end that's all it comes down to. His blood is thick and ancient and it burns all the way down, and when it's done there's only ash on the floor and a ring that fits your finger perfectly. The brokers find you behind his desk the next night. Nobody argues. Harrow finds the ash, the ledger, and no suspect. He closes the case, and from then on he looks at you like he knows. He can't prove a thing. (THE KELL CASE: CLOSED. Ending: Predator. +5 strength, +$200, +40 blood, -40 suspicion, -5 reputation)",
      portrait: "protagonist_angry",
      side: "left",
      bg: "#2a0606",
      choices: [{ text: "Life goes on in Bloodville", action: "returnLocation" }]
    };
  },

  endingThrone(game) {
    return {
      noSystem: true,
      speaker: "",
      text: "You call Harrow and tell him you've found the killer. He comes alone, because he trusts you now, or he wants to. He's still saying your name when you take him. Corvin watches from the doorway, approving. In the morning the papers say a detective is missing, and the Kell case goes cold for good. That night the brokers bow when you walk into the market, and you never go hungry again. Some nights you can still hear Harrow's heartbeat, slowing. (THE KELL CASE: COLD. Ending: Throne. +$300, +40 blood, -10 reputation)",
      portrait: "protagonist",
      side: "left",
      bg: "#1a0000",
      choices: [{ text: "Life goes on in Bloodville", action: "returnLocation" }]
    };
  },

  endingCaught(game) {
    return {
      noSystem: true,
      speaker: "",
      text: "The cuffs are silver-plated. Of course they are. Harrow did his homework. You sit in the back of the car and watch Vespera on the doorstep getting smaller. The trial is quick, and the cell has no windows, which is a kind of mercy. Somewhere out in Bloodville the real killer is still hungry, and nobody is looking for him anymore. (GAME OVER. Ending: Caught. Keep suspicion down: feed carefully, avoid getting seen, and find the real killer before Harrow decides it's you.)",
      portrait: "protagonist_crying",
      side: "left",
      bg: "#050505",
      choices: [{ text: "Start over", action: "restart" }]
    };
  }
};

window.Scenes = Scenes;
