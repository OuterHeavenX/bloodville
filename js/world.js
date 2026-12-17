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
        effect: { reputation: -5 },
        text: "He's faster than he looks, and he screams. Lights come on in the groundskeeper's hut and you have to run. (-5 reputation)"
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
      check: { stat: "charm", target: 12, hungerPenalty: 10, reputationMatters: true },
      success: {
        effect: { blood: 25, charm: 2 },
        text: "A few words, a look held a moment too long, and they follow you into the dark. Afterwards they remember only a pleasant dizziness. (+25 blood, +2 charm)"
      },
      fail: {
        effect: { reputation: -5 },
        text: "They see something in your eyes they don't like and back away. Someone nearby noticed. (-5 reputation)"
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
    portrait: "stepmom",
    happyPortrait: "stepmom_happy",
    affection: 25,
    reputationTaste: 1,   // 1 = cares what people think, -1 = likes a dark reputation, 0 = doesn't care
    reputationLines: {
      low: "Vespera hesitates. \"The neighbours have been saying things about you. I told them they're wrong. They are wrong, aren't they?\"",
      high: "Vespera beams. \"Mrs. Hale stopped me at the market to say how polite you are. I nearly fainted.\""
    },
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
    feedText: "Vespera rolls back her sleeve without a word and looks away. Afterwards she squeezes your hand. \"Whatever you need.\""
  },
  malrik: {
    name: "Malrik",
    portrait: "dad",
    happyPortrait: "dad",
    affection: 5,
    reputationTaste: 2,
    reputationLines: {
      low: "Malrik doesn't look up. \"I've had three phone calls about you this week. This family has a name in this town. Don't make me regret giving you mine.\"",
      high: "Malrik nods at you. \"The council mentioned you. Favourably.\" It's the warmest thing he's ever said."
    },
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
    feedText: "Malrik sighs, sets down his glass and offers his wrist like it's a handshake. \"Don't make it a habit.\""
  },
  sable: {
    name: "Sable",
    portrait: "sable",
    happyPortrait: "sable",
    affection: 10,
    reputationTaste: 1,
    reputationLines: {
      low: "Sable steps away from you as her friends walk past. \"Don't. Not here. Do you know what people are saying?\"",
      high: "Sable waves you over in front of her friends, like being seen with you is a good thing now."
    },
    schedule: { Afternoon: "schoolyard", Evening: "college" },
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
    feedText: "Sable pulls her collar aside and rolls her eyes. \"Hurry up before I change my mind.\" Her pulse is racing."
  },
  nyx: {
    name: "Nyx",
    portrait: "nyx",
    happyPortrait: "nyx_happy",
    affection: 15,
    reputationTaste: -1,
    reputationLines: {
      low: "Nyx's eyes light up. \"Everyone's scared of you now. I think it suits you.\"",
      high: "Nyx wrinkles her nose. \"Everyone likes you now. It's boring. You used to be interesting.\""
    },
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
    feedText: "Nyx offers her wrist before you can ask. \"I wanted to know what it feels like,\" she whispers."
  }
};
