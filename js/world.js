// world.js - Game data: feeding sources, jobs and characters.
// Everything here uses the choice fields described above handleChoice in
// game.js. Change numbers and text here; the engine reads them.

// Ways to feed, offered at each location on top of the scene's own choices.
// They use the same choice fields as story scenes (see handleChoice).
const FEEDING_SOURCES = {
  market: [
    {
      text: "Buy synthetic blood ($50)",
      time: 1,
      require: { money: 50 },
      effect: { money: -50, blood: 30 },
      result: "The vendor slides a cold bag across the counter without meeting your eyes. It's thin and tastes of plastic, but the hunger eases. (+30 blood, -$50)"
    }
  ],
  graveyard: [
    {
      text: "Hunt for prey",
      time: 1,
      require: { time: ["Evening", "Night"], energy: 15 },
      effect: { energy: -15 },
      check: { stat: "strength", target: 15, hungerBonus: 10 },
      success: {
        effect: { blood: 35, strength: 2 },
        text: "A drifter cutting through the headstones. You are on him before he can turn. Warm blood, the real thing. You leave him dazed but breathing. (+35 blood, +2 strength)"
      },
      fail: {
        effect: { reputation: -5, suspicion: 8 },
        text: "He's faster than he looks, and he screams. Lights come on in the groundskeeper's hut and you have to run. (-5 reputation, +8 suspicion)"
      }
    },
    {
      text: "Drink from the rats in the crypt",
      time: 1,
      onlyWhenHungry: true,
      effect: { blood: 10, charm: -1 },
      result: "You hate yourself a little. It's barely enough, but the edge of the hunger dulls. (+10 blood, -1 charm)"
    }
  ]
};

// Seducing someone to feed works anywhere there are people around after dark.
["college", "schoolyard", "friendshouse"].forEach(loc => {
  FEEDING_SOURCES[loc] = [
    {
      text: "Lure someone somewhere quiet to feed",
      time: 1,
      require: { time: ["Evening", "Night"] },
      check: { stat: "charm", target: 10, hungerPenalty: 10, reputationMatters: true },
      success: {
        effect: { blood: 25, charm: 2 },
        text: "A few words, a look held a moment too long, and they follow you into the dark. Afterwards they remember only a pleasant dizziness. (+25 blood, +2 charm)"
      },
      fail: {
        effect: { reputation: -5, suspicion: 8 },
        text: "They see something in your eyes they don't like and back away. Someone nearby noticed. (-5 reputation, +8 suspicion)"
      }
    }
  ];
});

// Paid work, offered at each location. Pay goes up with the stat named in
// payStat (half a dollar per point), and each shift raises that stat by 1.
// minReputation: locked below this. maxReputation: locked above this (shady
// work nobody respectable gets offered). reputation: change per shift.
const JOBS = {
  market: [{
    text: "Haul crates for the stallholders",
    times: ["Evening", "Night"],
    energy: 15,
    pay: 25,
    payStat: "strength",
    result: "Crates of things you don't ask about, carried through alleys that smell of rust. The stallholders pay in crumpled notes."
  }, {
    text: "Collect debts for the blood brokers",
    times: ["Night"],
    energy: 20,
    pay: 45,
    payStat: "strength",
    maxReputation: 29,
    reputation: -3,
    result: "The brokers only hire people with nothing left to lose. You knock on doors, and people pay. Word gets around about who's collecting."
  }],
  college: [{
    text: "Tutor first-years in the night library",
    times: ["Evening", "Night"],
    energy: 10,
    pay: 25,
    payStat: "charm",
    minReputation: 30,
    reputation: 2,
    result: "Three nervous first-years and a stack of anatomy notes. They hang on your every word, and you try not to stare at their necks."
  }],
  graveyard: [{
    text: "Dig graves for the caretaker",
    times: ["Night"],
    energy: 20,
    pay: 30,
    payStat: "strength",
    minReputation: 15,
    reputation: 2,
    result: "The old caretaker never asks why you only work at night. The soil is cold and heavy and the pay is fair."
  }],
  schoolyard: [{
    text: "Run errands for the groundskeeper",
    times: ["Morning", "Afternoon"],
    energy: 10,
    pay: 15,
    payStat: "charm",
    reputation: 2,
    result: "Deliveries, a broken gate, a lost key. The daylight makes your skin itch, but it's honest money."
  }]
};

// What the town thinks of you, from reputation. modifier changes affection
// gains (multiplied by each character's reputationTaste) and, x5, the odds
// of checks with reputationMatters.
const REPUTATION_TIERS = [
  { min: 0, name: "Notorious", modifier: -2 },
  { min: 10, name: "Whispered about", modifier: -1 },
  { min: 30, name: "Unremarkable", modifier: 0 },
  { min: 60, name: "Respected", modifier: 1 },
  { min: 80, name: "Admired", modifier: 2 }
];

// Affection levels. A character's level is the highest one their affection
// has reached.
const AFFECTION_TIERS = [
  { min: 0, name: "Distant" },
  { min: 20, name: "Warming" },
  { min: 40, name: "Close" },
  { min: 60, name: "Trusted" },
  { min: 80, name: "Devoted" }
];

const TALK_GAIN = 3;              // affection per conversation, plus charm / 10
const GIFT_COST = 20;
const GIFT_GAIN = 8;
const WILLING_FEED_AFFECTION = 60; // affection needed to ask to feed
const WILLING_FEED_BLOOD = 40;
const WILLING_FEED_COOLDOWN = 3;   // days before you can feed from them again
const FRENZY_AFFECTION_LOSS = 5;   // everyone hears about it

// The people you can build relationships with.
// schedule: where they are at each time of day (missing = not around).
// lines: what they say when you spend time with them, by affection.
const CHARACTERS = {
  vespera: {
    name: "Vespera",
    noFeed: { vesperaTurned: "Vespera has no blood to give now" },  // can't feed from them once this flag is set
    portrait: "stepmom",
    affection: 25,
    reputationTaste: 1,   // 1 = cares what people think, -1 = likes a dark reputation, 0 = doesn't care
    reputationLines: {
      low: "Vespera hesitates. \"The neighbours have been saying things about you. I told them they're wrong. They are wrong, aren't they?\"",
      high: "Vespera beams. \"Mrs. Hale stopped me at the market to say how polite you are. I nearly fainted.\""
    },
    reputationMoods: { low: "sad", high: "happy" },
    schedule: { Morning: "home", Evening: "home" },
    lines: {
      low: [
        "Vespera pours you coffee you won't drink and asks about your classes. She listens like the answer matters.",
        "\"You look pale. Paler.\" She smiles, but her eyes are worried."
      ],
      high: [
        "Vespera laughs at something you say, really laughs, and for a moment the house feels warm.",
        "\"I know what you are,\" she says quietly. \"It doesn't change anything.\""
      ]
    },
    feedText: "Vespera rolls back her sleeve without a word and looks away. Afterwards she squeezes your hand. \"Whatever you need.\"",
    feedMood: "happy"
  },
  malrik: {
    name: "Malrik",
    portrait: "dad",
    affection: 5,
    reputationTaste: 2,
    reputationLines: {
      low: "Malrik doesn't look up. \"I've had three phone calls about you this week. This family has a name in this town. Don't make me regret giving you mine.\"",
      high: "Malrik nods at you. \"The council mentioned you. Favourably.\" It's the warmest thing he's ever said."
    },
    reputationMoods: { low: "angry", high: "happy" },
    schedule: { Morning: "home", Night: "home" },
    lines: {
      low: [
        "Malrik turns a page of his newspaper. \"Something you need?\" He doesn't look up.",
        "You talk. He grunts twice. It's practically a conversation."
      ],
      high: [
        "Malrik folds the paper and actually looks at you. \"You're handling it better than I did at your age.\"",
        "He tells you a story about his own first year in Bloodville. You didn't know he had any."
      ]
    },
    feedText: "Malrik sighs, sets down his glass and offers his wrist like it's a handshake. \"Don't make it a habit.\"",
    feedMood: "annoyed"
  },
  sable: {
    name: "Sable",
    portrait: "sable",
    affection: 10,
    reputationTaste: 1,
    reputationLines: {
      low: "Sable steps away from you as her friends walk past. \"Don't. Not here. Do you know what people are saying?\"",
      high: "Sable waves you over in front of her friends, like being seen with you is a good thing now."
    },
    reputationMoods: { low: "annoyed", high: "happy" },
    schedule: { Morning: "home", Afternoon: "schoolyard", Evening: "college" },
    lines: {
      low: [
        "Sable raises an eyebrow. \"Are you following me?\" She lets you walk with her anyway.",
        "She answers in single words, but she doesn't leave."
      ],
      high: [
        "Sable saves you a seat without being asked and pretends it was an accident.",
        "\"You're less boring than you used to be,\" she says. From her, that's a lot."
      ]
    },
    feedText: "Sable pulls her collar aside and rolls her eyes. \"Hurry up before I change my mind.\" Her pulse is racing.",
    feedMood: "annoyed"
  },
  harrow: {
    name: "Detective Harrow",
    portrait: "harrow",
    affection: 5,
    metFlag: "caseOpen",      // only around once the Kell case starts
    goneFlag: "harrowDead",
    reputationTaste: 2,
    reputationLines: {
      low: "Harrow doesn't bother hiding the notebook. \"Half this town crosses the street when they see you. Want to tell me why?\"",
      high: "Harrow tips his hat. \"Funny. Everyone I ask about you says something nice. I'm not used to that in this job.\""
    },
    reputationMoods: { low: "angry", high: null },
    schedule: { Afternoon: "college", Night: "market" },
    lines: {
      low: [
        "Harrow buys two coffees and pushes one at you. He watches you not drink it. \"Thought so,\" he says, and doesn't explain.",
        "He talks about the case without telling you anything, watching your face the whole time. You give him nothing back."
      ],
      high: [
        "Harrow tells you about his daughter, away at university in the city. \"I moved here for a quiet life. Bloodville. What was I thinking.\"",
        "\"Off the record,\" Harrow says, \"I don't think you did it. I think you know who did.\" He lets the silence sit."
      ]
    },
    feedText: "Harrow looks at his wrist for a long time, then rolls up his sleeve. \"If this ever comes out, I'll swear I fainted.\" His heart is pounding, but he doesn't pull away.",
    feedMood: "sad"
  },
  nyx: {
    name: "Nyx",
    noFeed: { nyxTurned: "Nyx has no blood to give now" },  // can't feed from them once this flag is set
    portrait: "nyx",
    affection: 15,
    reputationTaste: -1,
    reputationLines: {
      low: "Nyx's eyes light up. \"Everyone's scared of you now. I think it suits you.\"",
      high: "Nyx wrinkles her nose. \"Everyone likes you now. It's boring. You used to be interesting.\""
    },
    reputationMoods: { low: "laughing", high: "annoyed" },
    schedule: { Afternoon: "home", Night: "graveyard" },
    lines: {
      low: [
        "Nyx is sketching headstones. She shows you one, then hides the rest.",
        "Her violet eyes follow you. \"You're hungry,\" she says. It isn't a question."
      ],
      high: [
        "Nyx reads you a poem she wrote about the graveyard at night. It's about you, a little.",
        "She leans her head on your shoulder and neither of you says anything for a long time."
      ]
    },
    feedText: "Nyx offers her wrist before you can ask. \"I wanted to know what it feels like,\" she whispers.",
    feedMood: "happy"
  }
};

// ---------- Events ----------
// Events interrupt you when you return to a location's main scene.
//   trigger:  "morning" (the first time you're at a location's main scene
//             after a new day starts) or "arrive" (after travelling there)
//   location: only at this location (optional)
//   times:    only at these times of day (optional)
//   maxReputation: only at or below this reputation. The chance scales
//             down from `chance` at 0 reputation to nothing just above it
//   minReputation: only at or above this reputation. The chance scales up
//             from a quarter of `chance` there to all of it at 100
//   after:    { eventId: times } it must already have happened
//   blockedBy: ["flagName"], never happens once any of these flags is set
//   once:     true to happen only once
//   flags:    ["flagName"], only once all of these story flags are set
//   setFlags: ["flagName"], set as soon as the event happens
//   minDay:   not before this day
//   minSuspicion: only when Harrow's suspicion is at least this
//   cooldown: days before it can happen again
//   portrait: shown with the event (optional). Choices and check outcomes
//             can also have a portrait, shown with their result text
//   choices:  normal choices (checks, requires, effects, results...).
//             A choice with no result/check/action just goes back.
// Story scenes can also start an event with the action "event:<id>".

const EVENTS = [
  {
    id: "policeVisit",
    trigger: "morning",
    location: "home",
    maxReputation: 29,
    blockedBy: ["harrowDead"],
    chance: 0.45,
    cooldown: 3,
    speaker: "Detective Harrow",
    portrait: "harrow",
    text: "A knock at the door, too early. A tired man in a rumpled coat holds up a badge. \"Detective Harrow. There've been some reports about you. Mind if I ask a few questions?\" Behind you, Malrik has gone very still.",
    choices: [
      {
        text: "Answer his questions politely",
        check: { stat: "charm", target: 12, reputationMatters: true },
        success: {
          effect: { reputation: 3, suspicion: -5 },
          text: "You keep your voice even and your answers boring. Harrow closes his notebook. \"Probably nothing, then.\" He doesn't sound convinced, but he leaves. (+3 reputation, -5 suspicion)",
          portrait: "harrow"
        },
        fail: {
          effect: { reputation: -2, suspicion: 5 },
          text: "One answer too quick, one pause too long. Harrow writes something down and underlines it. \"I'll be seeing you.\" (-2 reputation, +5 suspicion)",
          portrait: "harrow_angry"
        }
      },
      {
        text: "Ask Vespera to vouch for you",
        require: { affection: { vespera: 40 } },
        effect: { reputation: 2 },
        affection: { vespera: -2 },
        result: "Vespera appears at your shoulder with coffee and a smile. \"Home all night, Detective. I'd have heard.\" Harrow looks from her to you, and lets it go. She doesn't meet your eyes after he leaves. (+2 reputation, -2 affection with Vespera)",
        portrait: "stepmom_sad"
      },
      {
        text: "Slip him some cash to go away ($60)",
        require: { money: 60 },
        effect: { money: -60 },
        check: { stat: "charm", target: 10 },
        success: {
          text: "The money disappears into his coat. \"Must have been a mix-up.\" He's gone before the kettle boils. (-$60)"
        },
        fail: {
          effect: { reputation: -5, suspicion: 8 },
          text: "He pockets the money and gives you a long look. \"Attempted bribery. That's going in the report.\" (-$60, -5 reputation, +8 suspicion)",
          portrait: "harrow_angry"
        }
      },
      {
        text: "Shut the door in his face",
        effect: { reputation: -3, suspicion: 5 },
        affection: { malrik: -4 },
        result: "The door slams. Through the wood you hear him laugh, once. Malrik doesn't say a word to you all morning. (-3 reputation, +5 suspicion, -4 affection with Malrik)",
        portrait: "dad_angry"
      }
    ]
  },
  {
    id: "policeStation",
    trigger: "morning",
    location: "home",
    maxReputation: 14,
    after: { policeVisit: 2 },
    blockedBy: ["harrowAlly", "harrowDead"],
    chance: 0.5,
    cooldown: 4,
    speaker: "Detective Harrow",
    portrait: "harrow_angry",
    text: "Two officers this time, and a car idling at the kerb. Harrow waits in the passenger seat. \"Down to the station. Just a chat.\" It is not just a chat.",
    choices: [
      {
        text: "Keep calm and answer carefully",
        time: 2,
        check: { stat: "charm", target: 15, reputationMatters: true },
        success: {
          effect: { reputation: 3 },
          text: "Three hours under a buzzing light. You don't slip once. Eventually Harrow rubs his eyes and lets you go. (+3 reputation, 2 AP)"
        },
        fail: {
          effect: { money: -50, energy: -20 },
          text: "They find enough to fine you for: trespassing in the graveyard after dark. You walk home at noon, drained and lighter in the wallet. (-$50, -20 energy, 2 AP)"
        }
      },
      {
        text: "Demand a lawyer ($80)",
        time: 1,
        require: { money: 80 },
        effect: { money: -80, reputation: 1 },
        result: "The lawyer is expensive and very bored, and you're out within the hour. (-$80, +1 reputation, 1 AP)"
      },
      {
        text: "Let the hunger show in your eyes",
        time: 1,
        check: { stat: "strength", target: 18, hungerBonus: 10 },
        success: {
          effect: { reputation: -5 },
          text: "The young officer taking notes drops his pen. They let you go very quickly. Nobody in that room will forget your face. (-5 reputation, 1 AP)"
        },
        fail: {
          effect: { reputation: -8, energy: -25, blood: -10 },
          text: "It doesn't scare them. It gets you a night in a cell with the lights on. (-8 reputation, -25 energy, -10 blood, 1 AP)"
        }
      }
    ]
  },
  {
    id: "vigilantes",
    trigger: "arrive",
    location: "graveyard",
    times: ["Evening", "Night"],
    maxReputation: 9,
    chance: 0.5,
    cooldown: 2,
    speaker: "Townsfolk",
    portrait: "townsfolk",
    text: "Torches between the headstones. Half a dozen townsfolk with sharpened stakes, and a priest who looks like he'd rather be anywhere else. Someone points at you. \"That's the one.\"",
    choices: [
      {
        text: "Fight them off",
        check: { stat: "strength", target: 18, hungerBonus: 10 },
        success: {
          effect: { reputation: -3, blood: 15, strength: 1 },
          text: "You leave them groaning in the wet grass. One of them was bleeding, and you didn't waste it. (-3 reputation, +15 blood, +1 strength)"
        },
        fail: {
          effect: { energy: -30, reputation: -2 },
          text: "There are too many. A stake scrapes your ribs before you break free and run. (-30 energy, -2 reputation)"
        }
      },
      {
        text: "Talk them down",
        check: { stat: "charm", target: 20, reputationMatters: true },
        success: {
          effect: { reputation: 4 },
          text: "You speak softly, reasonably, like someone with nothing to hide. One by one the torches lower. The priest looks relieved. (+4 reputation)"
        },
        fail: {
          effect: { energy: -20, reputation: -2 },
          text: "The more you talk, the angrier they get. You run before it turns into something worse. (-20 energy, -2 reputation)"
        }
      },
      {
        text: "Run for home",
        effect: { energy: -10 },
        action: "travel_home"
      }
    ]
  },
  {
    id: "vandalism",
    trigger: "morning",
    location: "home",
    maxReputation: 19,
    chance: 0.3,
    cooldown: 5,
    speaker: "",
    portrait: "dad_angry",
    text: "Broken glass in the hallway. Someone threw a brick through the front window in the night, and painted across the door in red: LEECH. Malrik is standing in the mess, staring at you.",
    choices: [
      {
        text: "Pay for the repairs ($40)",
        require: { money: 40 },
        effect: { money: -40 },
        affection: { malrik: 3 },
        result: "You hand Malrik the money before he can ask. He looks at it for a long moment, then nods. (-$40, +3 affection with Malrik)",
        portrait: "dad"
      },
      {
        text: "Clean it up yourself",
        time: 1,
        effect: { energy: -15 },
        affection: { malrik: 1, vespera: 1 },
        result: "It takes all morning to scrub the paint off. Vespera brings you gloves. Malrik brings you a second bucket without being asked. (-15 energy, +1 affection with Malrik and Vespera, 1 AP)",
        portrait: "stepmom_happy"
      },
      {
        text: "Find out who did it",
        time: 1,
        check: { stat: "strength", target: 14 },
        success: {
          effect: { reputation: -1 },
          affection: { malrik: 2, nyx: 2 },
          text: "Red paint on a neighbour's boy's sleeves. You have a quiet word. He won't do it again, and he'll tell everyone why. (-1 reputation, +2 affection with Malrik and Nyx, 1 AP)",
          portrait: "dad_happy"
        },
        fail: {
          text: "Nobody on the street saw anything. Nobody ever does. (1 AP)"
        }
      },
      {
        text: "Step over the glass and leave",
        affection: { malrik: -5, vespera: -2 },
        result: "You leave them to deal with it. The door shuts behind you on the sound of Vespera sweeping. (-5 affection with Malrik, -2 with Vespera)",
        portrait: "stepmom_crying"
      }
    ]
  },

  // ----- High reputation -----

  {
    id: "councilGala",
    trigger: "morning",
    location: "home",
    minReputation: 60,
    chance: 0.35,
    cooldown: 7,
    portrait: "councilwoman",
    speaker: "",
    text: "A cream envelope on the doormat, sealed in wax: the Bloodville Town Council requests the pleasure of your company at the Founders' Gala tonight. Malrik reads it twice over your shoulder.",
    choices: [
      {
        text: "Attend and work the room",
        time: 2,
        effect: { energy: -15 },
        check: { stat: "charm", target: 18, reputationMatters: true },
        success: {
          effect: { reputation: 4, charm: 2, money: 60 },
          setFlags: ["councilContact"],
          text: "Champagne you can't drink and people who suddenly want to know you. A councilwoman presses a card into your hand and an envelope of 'consulting fees' into your pocket. (+4 reputation, +2 charm, +$60, -15 energy, 2 AP)"
        },
        fail: {
          effect: { reputation: -2 },
          text: "You say the wrong thing to the wrong founder's widow, and the room goes quiet for one terrible second. (-2 reputation, -15 energy, 2 AP)"
        }
      },
      {
        text: "Take Vespera as your guest",
        time: 2,
        require: { affection: { vespera: 40 } },
        effect: { energy: -10, reputation: 2 },
        affection: { vespera: 6, malrik: 3 },
        result: "Vespera hasn't been to anything like it in years. She dances, laughs, and on the walk home takes your arm. Malrik waits up, and asks how it went. (+2 reputation, +6 affection with Vespera, +3 with Malrik, -10 energy, 2 AP)",
        portrait: "stepmom_laughing"
      },
      {
        text: "Slip away from the party to feed",
        time: 2,
        effect: { energy: -10 },
        check: { stat: "charm", target: 20, hungerPenalty: 10 },
        success: {
          effect: { blood: 30 },
          text: "A tipsy alderman, a quiet balcony, a moment he'll remember as the best part of the evening. Old blood, rich blood. (+30 blood, -10 energy, 2 AP)"
        },
        fail: {
          effect: { reputation: -10 },
          text: "A waiter walks in at exactly the wrong moment. By midnight the whole gala is talking about it. (-10 reputation, -10 energy, 2 AP)"
        }
      },
      {
        text: "Send your apologies",
        result: "You write a polite note. Malrik looks disappointed, but says nothing.",
        portrait: "dad_annoyed"
      }
    ]
  },
  {
    id: "harrowApology",
    trigger: "morning",
    location: "home",
    minReputation: 60,
    after: { policeVisit: 1 },
    blockedBy: ["harrowDead"],
    once: true,
    chance: 0.6,
    speaker: "Detective Harrow",
    portrait: "harrow_sad",
    text: "Harrow again, but no badge this time, and his hat is in his hands. \"I had you wrong. Half the town vouches for you now. I came to say so in person.\"",
    choices: [
      {
        text: "Accept his apology",
        setFlags: ["harrowAlly"],
        effect: { reputation: 3, suspicion: -20 },
        result: "You shake his hand. His grip is warm, and he doesn't flinch at how cold yours is. \"If anyone gives you trouble, you call me.\" (+3 reputation, -20 suspicion. The police won't take you in again.)",
        portrait: "harrow"
      },
      {
        text: "Ask him about the blood brokers",
        setFlags: ["harrowAlly", "harrowTip"],
        effect: { money: 80 },
        result: "He hesitates, then tells you which broker is about to be raided. You get there first and collect what he owes you before the police do. (+$80. The police won't take you in again.)"
      },
      {
        text: "Remind him how wrong he was",
        effect: { reputation: -2 },
        affection: { nyx: 3 },
        result: "He takes it, jaw tight, and leaves without another word. Nyx, listening from the stairs, applauds quietly. (-2 reputation, +3 affection with Nyx)",
        portrait: "nyx_laughing"
      }
    ]
  },
  {
    id: "studentAdmirer",
    trigger: "arrive",
    location: "college",
    times: ["Evening", "Night"],
    minReputation: 50,
    chance: 0.35,
    cooldown: 3,
    portrait: "admirer",
    speaker: "",
    text: "A first-year with ink-stained fingers catches you in the corridor. \"Everyone says you're the person to ask. Would you... I mean, I could use a mentor.\"",
    choices: [
      {
        text: "Agree to tutor them privately",
        time: 1,
        effect: { money: 40, reputation: 1, energy: -10 },
        result: "An hour of essays and nervous questions. They pay double what the library does and promise to tell their friends. (+$40, +1 reputation, -10 energy, 1 AP)"
      },
      {
        text: "Accept what they're really offering",
        time: 1,
        effect: { blood: 25, charm: 1 },
        result: "They roll up a sleeve before you've said a word. \"I know what you are. I don't mind. I want to.\" Afterwards they look at you like you've given them something. (+25 blood, +1 charm, 1 AP)"
      },
      {
        text: "Turn them down kindly",
        effect: { reputation: 1 },
        result: "You point them to a better tutor and wish them luck. They walk away glowing anyway. (+1 reputation)"
      }
    ]
  },
  {
    id: "vendorGift",
    trigger: "arrive",
    location: "market",
    minReputation: 60,
    chance: 0.4,
    cooldown: 4,
    portrait: "vendor",
    speaker: "",
    text: "The blood vendor waves you over and slides a bag across the counter before you can reach for your wallet. \"On the house. Good customers are worth keeping.\"",
    choices: [
      {
        text: "Accept it gratefully",
        effect: { blood: 30 },
        result: "Cold and thin as ever, but free tastes better. (+30 blood)"
      },
      {
        text: "Insist on paying ($50)",
        require: { money: 50 },
        effect: { money: -50, blood: 30, reputation: 2 },
        result: "The vendor grins and tells the next three customers about you. (+30 blood, -$50, +2 reputation)"
      }
    ]
  },
  {
    id: "neighbourBasket",
    trigger: "morning",
    location: "home",
    minReputation: 50,
    chance: 0.3,
    cooldown: 5,
    speaker: "",
    portrait: "stepmom_crying",
    text: "A basket on the doorstep: a cake, a bottle of wine, a card signed by half the street. 'For the family. Thank you for everything.' Vespera holds the card like it might break.",
    choices: [
      {
        text: "Share it with the family",
        affection: { vespera: 3, malrik: 2, sable: 2 },
        result: "Breakfast turns into something close to a celebration. Even Sable stays at the table. Nyx eats most of the cake and pretends she didn't. (+3 affection with Vespera, +2 with Malrik and Sable)",
        portrait: "stepmom_laughing"
      },
      {
        text: "Give it to Vespera",
        affection: { vespera: 6 },
        result: "\"For me?\" She laughs and hides the card in her apron pocket, and you catch her reading it again later. (+6 affection with Vespera)",
        portrait: "stepmom_happy"
      }
    ]
  }
];

// ---------- The Kell case (Detective Harrow's storyline) ----------
// A college student, Mira Kell, is found drained in the graveyard and
// Harrow thinks you did it. The real killer is Corvin Ashe, an old vampire
// who runs the blood brokers at the Dark Market. Find enough clues and you
// can go after him (scenes.js has the investigation and the endings).
// Suspicion goes up when you're careless and down slowly each day; at 90+
// Harrow comes to arrest you.

const CASE_CLUES = [
  { flag: "clueToken", text: "A brass token stamped with a crescent moon, dropped where Mira's body was found. The blood brokers use them as receipts." },
  { flag: "clueLedger", text: "A broker's ledger: 'M. Kell, 2 pints' every week, and on the night she died, 'M. Kell, all of it. C.A.'" },
  { flag: "clueMira", text: "Mira was selling her blood at the market to pay her rent. The last place anyone saw her was a party at Ren's." },
  { flag: "clueParty", text: "At Ren's party, Mira left with a pale man in a grey coat with a silver crescent ring. He called himself Corvin." }
];
const CLUES_TO_CONFRONT = 3;

function caseClues() {
  return CASE_CLUES.filter(c => game.flags[c.flag]).length;
}

EVENTS.push(
  {
    id: "harrowBody",
    trigger: "arrive",
    location: "graveyard",
    minDay: 2,
    once: true,
    blockedBy: ["caseOpen"],
    chance: 1,
    setFlags: ["caseOpen"],
    speaker: "Detective Harrow",
    portrait: "harrow",
    text: "Blue lights between the headstones and yellow tape around the old crypt. Under a sheet, a girl's hand, white as paper. A man in a rumpled coat ducks under the tape and walks straight to you. \"Detective Harrow. Mira Kell, nineteen, a student at the college. Not a drop of blood left in her.\" He looks at your pale face for a long moment. \"Where were you last night?\"",
    choices: [
      {
        text: "\"At home. Ask my family.\"",
        check: { stat: "charm", target: 12, reputationMatters: true },
        success: {
          effect: { suspicion: 5 },
          text: "Harrow writes it down. \"I will ask them.\" He hands you a card. \"If you think of anything, call me. If you leave town, I'll know.\" (+5 suspicion)",
          portrait: "harrow"
        },
        fail: {
          effect: { suspicion: 15 },
          text: "Your voice comes out too flat, too rehearsed. Harrow's pen stops. \"Interesting.\" He doesn't say what's interesting. (+15 suspicion)",
          portrait: "harrow_angry"
        }
      },
      {
        text: "Look at the body",
        check: { stat: "strength", target: 10, hungerBonus: 10 },
        success: {
          effect: { suspicion: 10 },
          setFlags: ["sawBody"],
          text: "Two neat punctures at her throat, and the smell of another vampire on her, old and cold. Not you. Someone older. Harrow sees you looking. \"Something you recognise?\" (+10 suspicion)",
          portrait: "harrow"
        },
        fail: {
          effect: { suspicion: 15 },
          text: "The smell of her hits you, and the hunger rises so fast you have to turn away. When you look up, Harrow is watching you very carefully. (+15 suspicion)",
          portrait: "harrow_angry"
        }
      },
      {
        text: "Walk away without a word",
        effect: { suspicion: 20 },
        result: "You feel his eyes on your back all the way to the gate. (+20 suspicion)",
        portrait: "harrow_angry"
      }
    ]
  },
  {
    id: "harrowNews",
    trigger: "morning",
    location: "home",
    minDay: 4,
    once: true,
    blockedBy: ["caseOpen"],
    chance: 1,
    setFlags: ["caseOpen"],
    speaker: "Malrik",
    portrait: "mira",
    text: "Malrik lowers the newspaper so you can see the front page. STUDENT FOUND DRAINED IN BLOODVILLE GRAVEYARD. A photo of a smiling girl, Mira Kell, and below it a detective's name: Harrow. \"Tell me,\" Malrik says quietly, \"that this has nothing to do with you.\"",
    choices: [
      {
        text: "\"It wasn't me.\"",
        affection: { malrik: 2 },
        result: "He holds your eyes for a long moment, then nods. \"Then someone else in this town is doing what we do. That's worse.\" He folds the paper. \"Be careful. The police will be looking at all of us.\" (+2 affection with Malrik)",
        portrait: "dad_sad"
      },
      {
        text: "\"Would you even care?\"",
        affection: { malrik: -3 },
        result: "\"I care about this family surviving,\" he says, and leaves the paper on the table for you. (-3 affection with Malrik)",
        portrait: "dad_angry"
      }
    ]
  },
  {
    id: "harrowTail",
    trigger: "arrive",
    times: ["Evening", "Night"],
    flags: ["caseOpen"],
    blockedBy: ["caseClosed", "harrowDead"],
    minSuspicion: 40,
    chance: 0.4,
    cooldown: 3,
    speaker: "",
    portrait: "harrow",
    text: "The same grey car has been behind you for three streets. When you stop, it stops. Through the windscreen, Harrow raises a coffee cup at you.",
    choices: [
      {
        text: "Go over and talk to him",
        check: { stat: "charm", target: 14, reputationMatters: true },
        success: {
          effect: { suspicion: -8 },
          affection: { harrow: 3 },
          text: "You lean on his car door and ask if he's lost. He laughs despite himself. Ten minutes later you're arguing about football, and he drives off looking less sure of himself. (-8 suspicion, +3 affection with Harrow)",
          portrait: "harrow"
        },
        fail: {
          effect: { suspicion: 3 },
          text: "\"Just a drive, kid. Free country.\" He doesn't move the car. (+3 suspicion)",
          portrait: "harrow_angry"
        }
      },
      {
        text: "Lose him in the alleys",
        effect: { energy: -10 },
        check: { stat: "strength", target: 14 },
        success: {
          text: "Over a wall, across two roofs, down a drainpipe. By the time he's turned the car around you're gone. (-10 energy)"
        },
        fail: {
          effect: { suspicion: 6 },
          text: "You come out of the last alley right in front of his headlights. He doesn't even look surprised. (-10 energy, +6 suspicion)",
          portrait: "harrow_angry"
        }
      },
      {
        text: "Ignore him and act normal",
        effect: { suspicion: -2 },
        result: "You do the most boring things you can think of until he gets bored too. (-2 suspicion)"
      }
    ]
  },
  {
    id: "harrowSecondBody",
    trigger: "morning",
    location: "home",
    flags: ["caseOpen"],
    blockedBy: ["caseClosed"],
    minDay: 8,
    once: true,
    chance: 0.5,
    speaker: "",
    portrait: "stepmom_sad",
    text: "Vespera turns the radio up. Another one: a young man from the market, found drained behind the stalls last night. Police are asking anyone who saw anything to come forward. She looks at you and doesn't ask.",
    choices: [
      {
        text: "Ask Vespera to tell Harrow you were home",
        require: { affection: { vespera: 40 } },
        effect: { suspicion: -5 },
        affection: { vespera: -1 },
        result: "She calls the station herself before you can change your mind. \"Home all night. I'd know.\" It's true this time, which somehow makes it harder for her to say. (-5 suspicion, -1 affection with Vespera)",
        portrait: "stepmom"
      },
      {
        text: "Say nothing",
        effect: { suspicion: 10 },
        result: "Nobody can say where you were last night, and Harrow will ask. Whoever is doing this is getting hungrier, and the town is getting scared. (+10 suspicion)"
      }
    ]
  },
  {
    id: "harrowSearch",
    trigger: "morning",
    location: "home",
    flags: ["caseOpen"],
    blockedBy: ["caseClosed", "harrowAlly", "harrowDead"],
    minSuspicion: 65,
    chance: 0.5,
    cooldown: 5,
    speaker: "Detective Harrow",
    portrait: "harrow_angry",
    text: "Harrow on the doorstep with two officers and a folded piece of paper. \"Search warrant. Your room first.\" Somewhere upstairs is the cooler where you keep blood for bad nights.",
    choices: [
      {
        text: "Let them search and stay calm",
        check: { stat: "charm", target: 16, reputationMatters: true },
        success: {
          effect: { suspicion: -15 },
          text: "Nyx has already moved the cooler to her own room, under her bed, among her sketchbooks. They find nothing. Harrow apologises to Vespera on his way out. (-15 suspicion)",
          portrait: "harrow_sad"
        },
        fail: {
          effect: { suspicion: 15, reputation: -5 },
          text: "They find the cooler. You say it's for a medical condition. Harrow photographs every bag. (+15 suspicion, -5 reputation)",
          portrait: "harrow_angry"
        }
      },
      {
        text: "Get Nyx to distract them",
        require: { affection: { nyx: 40 } },
        effect: { suspicion: -10 },
        affection: { nyx: 2 },
        result: "Nyx starts a screaming fight with you on the landing, tears and everything, while the officers stand there embarrassed and the cooler goes out of the back window. They leave without searching half the house. Nyx bows. (-10 suspicion, +2 affection with Nyx)",
        portrait: "nyx_laughing"
      },
      {
        text: "Refuse to let them in",
        effect: { suspicion: 10, reputation: -3 },
        affection: { malrik: -3 },
        result: "The warrant is real and refusing only makes it worse. They come in anyway, and now the whole street has watched you argue with the police. (+10 suspicion, -3 reputation, -3 affection with Malrik)",
        portrait: "dad_angry"
      }
    ]
  },
  {
    id: "harrowArrest",
    priority: true,
    trigger: "morning",
    location: "home",
    flags: ["caseOpen"],
    blockedBy: ["caseClosed", "harrowDead"],
    minSuspicion: 90,
    chance: 1,
    cooldown: 2,
    speaker: "Detective Harrow",
    portrait: "harrow_angry",
    text: "Sirens this time, and no knock. Harrow stands in the hallway with handcuffs in one hand. \"I've got enough. You're coming with me.\" Vespera is crying on the stairs.",
    choices: [
      {
        text: "Plead your innocence",
        check: { stat: "charm", target: 22, reputationMatters: true },
        success: {
          effect: { suspicion: -30 },
          text: "You tell him about the other vampire's smell on Mira, about the crescent, about everything you can say without saying what you are. He listens. Then he puts the cuffs away. \"You've got one week. Then I come back.\" (-30 suspicion)",
          portrait: "harrow_sad"
        },
        fail: {
          action: "endingCaught"
        }
      },
      {
        text: "Remind him what you've done for him",
        require: { affection: { harrow: 50 } },
        effect: { suspicion: -40 },
        affection: { harrow: -5 },
        result: "\"Damn it.\" He looks at the cuffs, at you, at Vespera. \"Somebody upstairs wants a name. If it isn't you, find me who it is. Fast.\" He leaves without you. (-40 suspicion, -5 affection with Harrow)",
        portrait: "harrow_sad"
      },
      {
        text: "Run",
        check: { stat: "strength", target: 20, hungerBonus: 10 },
        success: {
          effect: { suspicion: -10, reputation: -10, energy: -30 },
          text: "Out of the back window and over the fence before he can draw. You spend the day in the crypt. By night the search has moved on, but now everyone knows you ran. (-10 suspicion, -10 reputation, -30 energy)"
        },
        fail: {
          action: "endingCaught"
        }
      }
    ]
  }
);

// ---------- Tips for new players ----------
// Shown once each, in a card above the dialogue, the first time `when` is
// true (atLocation: only at a location's main scene). Players can turn
// them off in Menu > Settings. See systems.js.

const HINTS = [
  { id: "time", atLocation: true, when: g => true,
    text: "Each part of the day has three actions: the dots by the clock. Most choices use one, and so does travelling. When they run out, time moves on." },
  { id: "map", atLocation: true, when: g => g.hints.time,
    text: "Open the Map to go somewhere else. Every place changes with the time of day, and so do the people you'll find there." },
  { id: "hunger", when: g => isHungry(),
    text: "You're hungry. Blood drains every night, and three days without feeding ends in a frenzy. Feed on strangers (risky), buy blood at the market, or ask someone who trusts you." },
  { id: "people", atLocation: true, when: g => presentCharacters().length > 0,
    text: "Someone you know is here: their name is in the choices. Spend time with them or bring a gift. Affection unlocks their storyline." },
  { id: "star", atLocation: true, when: g => Object.keys(STORYLINES).some(id => {
      const step = STORYLINES[id][arcProgress(id).step];
      return step && knowsCharacter(id) && getAffection(id) >= step.affection;
    }),
    text: "Someone likes you enough for the next step of their story. Look for the \u2605 choice in their menu. Steps open at 20, 40, 60 and 80 affection, a day apart." },
  { id: "suspicion", atLocation: true, when: g => g.suspicion > 0,
    text: "Suspicion is how sure Detective Harrow is about you. Messy feeding raises it, quiet days lower it. Stats shows where you stand." },
  { id: "case", atLocation: true, when: g => g.flags.caseOpen,
    text: "A murder case is open. Clues turn up around town, and you can go over them at home. With three, you can act." },
  { id: "reputation", atLocation: true, when: g => g.reputation < 25,
    text: "Your reputation is slipping. Low reputation brings the police round and closes some doors. Work and good deeds win it back." },
  { id: "messages", atLocation: true, when: g => g.messages.length > 0,
    text: "You've got a text. New messages show as a badge on the Phone button." },
  { id: "saving", atLocation: true, when: g => g.day >= 2,
    text: "The game saves itself as you go. The Menu has three save slots, settings, and the history log. Log and Auto are on the text box too." }
];

// ---------- Phone messages ----------
// Checked every morning; each arrives once, when `when` is true.
// text can be a function of game. See systems.js.

// A text when someone's next storyline step is ready, one per step.
const ARC_TEXTS = {
  vespera: [
    "Could you give me a hand in the kitchen when you're home? No rush. \u2014V",
    "I owe you an honest conversation. Come find me when the house is quiet.",
    "Can't sleep again. If you're up, I'll be downstairs.",
    "I've been thinking about something. About us. Come home when you can."
  ],
  malrik: [
    "We should talk. Find me.",
    "Tonight. Just the two of us. Dress for the cold.",
    "You've earned some answers. Come and ask.",
    "There's something I've kept for you. Come home."
  ],
  sable: [
    "hey. you free today? I need to get out of the house",
    "ok I have questions. like a LOT of questions. find me",
    "bad night. can you come",
    "roof. later. bring a jacket"
  ],
  nyx: [
    "come find me. I want to show you something. don't make it weird",
    "I need to ask you something and I need you to not laugh",
    "if mom asks I'm at a friend's",
    "I've decided something. come find me."
  ],
  harrow: [
    "Got time for a drink? Off the record.",
    "I pulled some old files. Thought you'd want to see them.",
    "We need to have a straight conversation, you and me.",
    "I have an offer for you. In person."
  ]
};

function arcReady(g, id) {
  const step = STORYLINES[id]?.[arcProgress(id).step];
  return !!step && knowsCharacter(id) && getAffection(id) >= step.affection && arcProgress(id).lastDay < g.day;
}

const MESSAGES = [
  // One message per storyline step, from the person whose story it is.
  ...Object.keys(ARC_TEXTS).flatMap(id => ARC_TEXTS[id].map((text, step) => ({
    id: `arc_${id}_${step}`,
    from: CHARACTERS[id].name,
    when: g => arcProgress(id).step === step && arcReady(g, id),
    text
  }))),
  { id: "sableDinner", from: "Sable", when: g => g.day >= 2,
    text: "mom says family dinner is 'not optional' this week. I'm just the messenger" },
  { id: "renParty", from: "Ren", when: g => g.day >= 3,
    text: "party at mine, any night this week. bring people. or don't, there'll be plenty" },
  { id: "harrowCard", from: "Det. Harrow", when: g => g.flags.caseOpen && !g.flags.caseClosed,
    text: "This is Detective Harrow. You were near the college around the time Mira Kell went missing. I'd like a word. Afternoons, I'm usually at the college." },
  { id: "vesperaWorry", from: "Vespera", when: g => g.bloodDays >= 2,
    text: "You looked so pale at breakfast. Please eat something. Whatever that means for you." },
  { id: "threat1", from: "Unknown number", when: g => g.suspicion >= 40 && !g.flags.caseClosed,
    text: "Careful. The detective has your face on his wall. People like us can't afford that." },
  { id: "threat2", from: "Unknown number", when: g => g.suspicion >= 70 && !g.flags.caseClosed,
    text: "He's close now. Clean up your mess or leave town." },
  { id: "harrowThanks", from: "Det. Harrow", when: g => g.flags.caseClosed && !g.flags.harrowDead,
    text: "Kell's file is closed. I don't understand all of it and I don't think I want to. Thank you." }
];
