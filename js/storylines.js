// storylines.js - Each character's personal storyline.
//
// Every character has four steps, unlocked at 20, 40, 60 and 80 affection,
// at least a day apart. The next step appears as a ★ choice in their menu
// (talk to them where they are). The engine handles that: see arcChoices in
// game.js. The scenes below are added to the Scenes book from scenes.js.
//
// Intimate scenes are not written here. At the end of a romance, a choice
// leads to the scene "intimate_<id>" in es.js if it exists, and otherwise
// the moment fades out. See docs/INTIMATE_SCENES.md.
//
// The family: Malrik (your father, a vampire), Vespera (your stepmother,
// human), and her daughters Sable and Nyx (your stepsisters, both adults).

// locked(game): return a reason to keep the step locked, or null.
const STORYLINES = {
  vespera: [
    { title: "Help Vespera in the kitchen", affection: 20, scene: "vespera1" },
    { title: "Ask about the scars on her wrist", affection: 40, scene: "vespera2" },
    { title: "Find Vespera awake at night", affection: 60, scene: "vespera3" },
    { title: "Vespera's question", affection: 80, scene: "vespera4" }
  ],
  malrik: [
    { title: "Ask Malrik about his first year", affection: 20, scene: "malrik1" },
    { title: "Go out with Malrik at night", affection: 40, scene: "malrik2",
      locked: g => g.time === "Night" ? null : "only at night" },
    { title: "Ask Malrik who made him", affection: 60, scene: "malrik3" },
    { title: "Malrik's ring", affection: 80, scene: "malrik4" }
  ],
  sable: [
    { title: "Walk with Sable", affection: 20, scene: "sable1" },
    { title: "Sable has questions", affection: 40, scene: "sable2" },
    { title: "Sable's bad night", affection: 60, scene: "sable3" },
    { title: "Up on the roof with Sable", affection: 80, scene: "sable4" }
  ],
  nyx: [
    { title: "Look at Nyx's sketchbook", affection: 20, scene: "nyx1" },
    { title: "Nyx asks you something", affection: 40, scene: "nyx2" },
    { title: "Nyx is missing", affection: 60, scene: "nyx3",
      locked: g => g.time === "Night" ? null : "only at night" },
    { title: "Nyx's choice", affection: 80, scene: "nyx4" }
  ],
  harrow: [
    { title: "Have a drink with Harrow", affection: 20, scene: "harrow1" },
    { title: "Ask about Harrow's old files", affection: 40, scene: "harrow2" },
    { title: "Harrow asks what you are", affection: 60, scene: "harrow3" },
    { title: "Harrow's offer", affection: 80, scene: "harrow4",
      locked: g => g.flags.caseClosed ? null : "after the Kell case is closed" }
  ]
};

// Name of the intimate scene for a character, if es.js has one.
function intimateScene(id) {
  const name = `intimate_${id}`;
  return window.Explicit && typeof window.Explicit[name] === "function" ? name : null;
}

// The choice that ends a storyline in romance. Leads to the intimate scene
// when there is one, and otherwise fades out with fadeText.
function romanceChoice(id, text, fadeText, extra = {}) {
  const scene = intimateScene(id);
  return {
    text,
    ...extra,
    setFlags: [...(extra.setFlags || []), `romance_${id}`],
    ...(scene ? { action: scene } : { result: fadeText })
  };
}

Object.assign(Scenes, {

  // ---------- Vespera: why she stays ----------

  vespera1(game) {
    return {
      noSystem: true,
      speaker: "Vespera",
      portrait: "stepmom",
      text: "Vespera is chopping onions for a dinner only she will eat. She hands you a knife without asking. \"Your father used to help me with this. Before.\" She doesn't say before what. \"Did he ever tell you how we met? A dance at the town hall. He didn't eat a thing all night and I thought he was shy.\" She laughs. \"I found out what he was three months later. I stayed anyway.\"",
      choices: [
        {
          text: "\"Why did you stay?\"",
          affection: { vespera: 3 },
          result: "She thinks about it for a long time. \"Because he was kind to me when nobody else was. Because the girls needed a home. And because once you know a thing like that, the rest of the world looks very ordinary.\" She smiles at you. \"And then you came, and I had another one to look after.\" (+3 affection with Vespera)",
          portrait: "stepmom_happy"
        },
        {
          text: "\"You could have run.\"",
          affection: { vespera: 2 },
          result: "\"Where to?\" She scrapes the onions into the pan. \"There's no town without monsters, love. This one just has honest ones.\" (+2 affection with Vespera)",
          portrait: "stepmom"
        }
      ]
    };
  },

  vespera2(game) {
    return {
      noSystem: true,
      speaker: "Vespera",
      portrait: "stepmom_sad",
      text: "She's rolled her sleeves up to wash the dishes, and you see them: small white scars on the inside of her wrist, dozens of them, years of them. She notices you looking and doesn't pull her sleeves down. \"Your father, mostly. In the bad years, before the market sold the bags. And you, once or twice, when you were new and couldn't stop.\" She dries her hands. \"I don't regret it.\"",
      choices: [
        {
          text: "\"You shouldn't have to do that.\"",
          affection: { vespera: 3 },
          setFlags: ["vesperaProtected"],
          result: "\"No,\" she agrees. \"But I'm glad I could.\" She lets you hold her hand, scars and all. When you promise she'll never have to again, she pretends to believe you. (+3 affection with Vespera)",
          portrait: "stepmom_crying"
        },
        {
          text: "Kiss the scars",
          affection: { vespera: 4 },
          result: "Her breath catches. For a long moment neither of you moves. Then she takes her hand back, gently, and turns to the sink. \"Go on,\" she says, not unkindly. Her ears are red. (+4 affection with Vespera)",
          portrait: "stepmom"
        }
      ]
    };
  },

  vespera3(game) {
    return {
      noSystem: true,
      speaker: "Vespera",
      portrait: "stepmom_crying",
      text: "Three in the morning, and the kitchen light is on. Vespera at the table in her dressing gown, a photo album open in front of her. Her wedding day. \"Look at him,\" she says. \"He hasn't changed at all. And look at me.\" She touches the lines by her eyes. \"I'm going to get old in this house, with all of you staying exactly the same. And one day I'll be gone and you'll still be young, and you'll forget my voice.\"",
      choices: [
        {
          text: "Hold her until she stops crying",
          affection: { vespera: 4 },
          result: "She cries into your shoulder for a long time. Your skin is cold and she doesn't seem to mind. When the sky starts going grey she wipes her eyes and laughs at herself. \"Look at the state of me. Go to bed before the sun catches you.\" (+4 affection with Vespera)",
          portrait: "stepmom_sad"
        },
        {
          text: "\"I won't ever forget you.\"",
          affection: { vespera: 3 },
          result: "\"You will,\" she says. \"But it's lovely of you to say.\" She closes the album and keeps her hand on yours a moment longer than she needs to. (+3 affection with Vespera)",
          portrait: "stepmom"
        },
        {
          text: "\"Malrik could turn you.\"",
          affection: { vespera: 2, malrik: -2 },
          setFlags: ["vesperaTurnIdea"],
          result: "She goes very still. \"He's never offered.\" A pause. \"I've never asked.\" She looks at you differently after that, like you've opened a door she'd been standing outside for twenty years. (+2 affection with Vespera, -2 with Malrik)",
          portrait: "stepmom_sad"
        }
      ]
    };
  },

  vespera4(game) {
    const asked = game.flags.vesperaTurnIdea;
    return {
      noSystem: true,
      speaker: "Vespera",
      portrait: "stepmom",
      text: `Vespera finds you on the back step at dusk and sits beside you, closer than usual. ${asked ? "\"I've been thinking about what you said. About being turned.\"" : "\"I've been thinking. About getting old. About being turned.\""} She turns her wrist over in her lap. \"Your father would do it, if I asked. But I'm not asking him. I'm asking you. Should I?\"`,
      choices: [
        {
          text: "\"Stay human. Stay you.\"",
          affection: { vespera: 5 },
          setFlags: ["vesperaHuman", "vesperaBond"],
          result: "She lets out a long breath, like she's been holding it for years. \"Thank you,\" she says. \"I think I needed someone to say that.\" She leans her head on your shoulder and you watch the light go together. (Vespera's storyline complete. +5 affection with Vespera)",
          portrait: "stepmom_happy"
        },
        {
          text: "\"Do it. Then I'll never lose you.\"",
          affection: { vespera: 5, malrik: 3 },
          setFlags: ["vesperaTurned", "vesperaBond"],
          result: "Malrik turns her that night, with you holding her hand. When she wakes, two nights later, she looks at the sunrise through the curtains for a long time, and then she closes them. \"Well,\" she says. \"No more onions.\" (Vespera's storyline complete. Vespera is a vampire now. +5 affection with Vespera, +3 with Malrik)",
          portrait: "stepmom_laughing"
        },
        romanceChoice("vespera", "Answer her with a kiss",
          "She kisses you back. Inside, someone turns on the radio. Neither of you goes in for a long time. (Vespera's storyline complete. +5 affection with Vespera)",
          { affection: { vespera: 5 }, setFlags: ["vesperaBond"], portrait: "stepmom_happy" })
      ]
    };
  },

  // ---------- Malrik: where he came from ----------

  malrik1(game) {
    return {
      noSystem: true,
      speaker: "Malrik",
      portrait: "dad",
      text: "Malrik puts the newspaper down when you ask. That alone is new. \"My first year? 1923. I was a clerk at the bank. A man came in to open an account at midnight and I thought it was a joke.\" He turns his signet ring. \"Three weeks later I was dead, and then I wasn't. I spent a year sleeping in a coal cellar, feeding on stray dogs. I thought I was the only one.\"",
      choices: [
        {
          text: "\"Why didn't you tell me any of this?\"",
          affection: { malrik: 3 },
          result: "\"Because I wanted you to have it easier than I did.\" He picks the paper back up, but he doesn't read it. \"I see now that keeping you in the dark wasn't the same thing.\" (+3 affection with Malrik)",
          portrait: "dad_sad"
        },
        {
          text: "\"Stray dogs?\"",
          affection: { malrik: 2 },
          result: "His mouth twitches. \"Don't tell your stepmother.\" It's the closest thing to a joke you've ever heard from him. (+2 affection with Malrik)",
          portrait: "dad_laughing"
        }
      ]
    };
  },

  malrik2(game) {
    return {
      noSystem: true,
      speaker: "Malrik",
      portrait: "dad",
      text: "\"Get your coat.\" He walks you across town in silence, out past the graveyard to the woods. A deer, frozen in the torchlight of his eyes. \"Watch.\" He's fast and quiet and careful, and when it's done the deer walks away, dazed but alive. \"You hunt like a starving dog. Loud. Messy. People notice. This is how you hunt without getting caught.\"",
      choices: [
        {
          text: "Practise until you get it right",
          time: 1,
          effect: { strength: 2, energy: -15, blood: 20, suspicion: -5 },
          affection: { malrik: 3 },
          setFlags: ["malrikTaught"],
          result: "It takes you half the night. On the fourth try the deer doesn't even run. Malrik puts a hand on your shoulder, once, and takes it away. (+2 strength, +20 blood, -5 suspicion, -15 energy, +3 affection with Malrik)",
          portrait: "dad_happy"
        }
      ]
    };
  },

  malrik3(game) {
    const knowsCorvin = game.flags.caseClosed || caseClues() >= CLUES_TO_CONFRONT;
    return {
      noSystem: true,
      speaker: "Malrik",
      portrait: "dad_sad",
      text: `Malrik pours himself a glass of something dark and doesn't drink it. "The man at the bank. The one who made me. He never told me his name, but I saw it once, in a ledger he left on my counter. C. Ashe." He looks at you. ${knowsCorvin ? "\"You know the name. I can see it on your face.\"" : "\"I hear he's still in Bloodville. I've spent a hundred years making sure our paths don't cross.\""}`,
      choices: [
        {
          text: "Tell him what you know",
          affection: { malrik: 4 },
          setFlags: ["malrikKnowsCorvin"],
          result: game.flags.caseClosed
            ? (game.flags.endingThrone
              ? "You tell him about the back room, and the offer, and what you said yes to. Malrik closes his eyes. \"Then you're his now,\" he says quietly. \"Just like I was.\" (+4 affection with Malrik)"
              : "You tell him Corvin is ash. Malrik sits very still for a long time. Then he laughs, one short, shocked laugh, and pours a second glass for you. (+4 affection with Malrik)")
            : "You tell him about Mira Kell, the ledger, the crescent ring. His hand tightens on the glass until it cracks. \"So he's still killing. Still careless.\" He looks up. \"If you go after him, you don't go alone.\" (+4 affection with Malrik)",
          portrait: "dad_angry"
        },
        {
          text: "\"Why does he scare you?\"",
          affection: { malrik: 2 },
          result: "\"Because he made me, and he can unmake me. Old ones can do that to their children.\" He finally drinks. \"And because I was grateful to him for years. That's the worst part.\" (+2 affection with Malrik)",
          portrait: "dad_sad"
        }
      ]
    };
  },

  malrik4(game) {
    return {
      noSystem: true,
      speaker: "Malrik",
      portrait: "dad",
      text: "Malrik calls you into his study, the room you were never allowed into as a child. He takes the signet ring off his finger, the one he's worn as long as you can remember. \"It was my father's. The human one. It's the only thing I took from my old life.\" He holds it out. \"I've been a cold man, and a bad father, and I was afraid that if I loved you properly I'd have to watch you become what I am. You became it anyway. You did it better.\"",
      choices: [
        {
          text: "Take the ring",
          effect: { reputation: 5 },
          affection: { malrik: 5 },
          setFlags: ["malrikBond", "malrikRing"],
          result: "It fits. Of course it fits. Malrik clears his throat twice and then gives up and hugs you, awkward and fierce, like a man who has forgotten how. (Malrik's storyline complete. +5 affection with Malrik, +5 reputation: the family name carries weight in Bloodville)",
          portrait: "dad_crying"
        },
        {
          text: "\"Keep it. Just be here.\"",
          affection: { malrik: 6 },
          setFlags: ["malrikBond"],
          result: "He puts the ring back on slowly. \"I can do that,\" he says. And from then on, he does: at breakfast, at dusk, at the door when you come home late. (Malrik's storyline complete. +6 affection with Malrik)",
          portrait: "dad_happy"
        }
      ]
    };
  },

  // ---------- Sable: finding out ----------

  sable1(game) {
    return {
      noSystem: true,
      speaker: "Sable",
      portrait: "sable_annoyed",
      text: "Sable lets you walk with her, mostly so she has someone to complain to. \"Mum's making a family dinner on Sunday. Family dinner. Like we're that kind of family.\" She kicks a stone. \"You don't even eat. Nyx draws coffins at the table. Your dad reads the paper like we're all furniture.\" A pause. \"Sorry. He's your dad.\"",
      choices: [
        {
          text: "\"No, you're right. We're a weird family.\"",
          affection: { sable: 3 },
          result: "She laughs, surprised. \"We're so weird.\" For the rest of the walk she tells you every strange thing she's noticed about the house, and you try not to look guilty about half of them. (+3 affection with Sable)",
          portrait: "sable_laughing"
        },
        {
          text: "\"Your mum's trying. Give her a chance.\"",
          affection: { sable: 1, vespera: 2 },
          result: "Sable rolls her eyes, but she goes to the dinner on Sunday, and she stays for dessert. (+1 affection with Sable, +2 with Vespera)",
          portrait: "sable"
        }
      ]
    };
  },

  sable2(game) {
    return {
      noSystem: true,
      speaker: "Sable",
      portrait: "sable",
      text: "Sable corners you on the stairs. \"Okay. I've been keeping a list.\" She actually has a list. \"You don't eat. You don't go out in the sun. You don't show up in the hall mirror, I checked. Mum keeps blood in the cooler and tells me it's for her iron. And everyone in this house is weirdly cold.\" She folds the list. \"So either I'm going mad, or you're going to tell me the truth.\"",
      choices: [
        {
          text: "Tell her the truth",
          affection: { sable: 4 },
          setFlags: ["sableKnows"],
          result: "You tell her everything. She listens, white-faced, without interrupting once. At the end she says, \"Show me.\" You do. She doesn't scream. She reaches out and touches one fang with a fingertip, very carefully. \"Okay,\" she whispers. \"Okay. That's... okay.\" (+4 affection with Sable)",
          portrait: "sable_crying"
        },
        {
          text: "Lie to her",
          check: { stat: "charm", target: 16 },
          success: {
            affection: { sable: 1 },
            text: "A rare condition, light sensitivity, a strict diet. You almost believe it yourself. Sable studies your face for a long time. \"Fine,\" she says. She doesn't believe you either. (+1 affection with Sable)",
            portrait: "sable_annoyed"
          },
          fail: {
            affection: { sable: -3 },
            setFlags: ["sableKnows"],
            text: "Halfway through the lie, the hall light catches your eyes and they flash red. Sable takes a step back. \"Don't,\" she says. \"Don't lie to me. Not on top of everything else.\" She goes to her room and locks the door. She knows. (-3 affection with Sable)",
            portrait: "sable_angry"
          }
        }
      ]
    };
  },

  sable3(game) {
    const knows = game.flags.sableKnows;
    return {
      noSystem: true,
      speaker: "Sable",
      portrait: "sable_crying",
      text: "Your phone buzzes after midnight: Sable. 'Can you come get me. Please.' You find her outside a bar near the college with her arms wrapped around herself, and a man from her class hovering too close, telling her she's overreacting, she should come back inside, he'll walk her home.",
      choices: [
        {
          text: "Make him leave",
          check: { stat: "strength", target: 14, hungerBonus: 5 },
          success: {
            affection: { sable: 5 },
            text: `You don't even touch him. You just step between them and let him see your eyes. He leaves so fast he forgets his coat. Sable holds your arm the whole way home. ${knows ? "\"Thank you,\" she says at the door. \"I'm glad you're what you are.\"" : "\"How did you do that?\" she asks. You don't answer."} (+5 affection with Sable)`,
            portrait: "sable_sad"
          },
          fail: {
            effect: { reputation: -3, suspicion: 4 },
            affection: { sable: 3 },
            text: "He shoves you and you shove back, too hard. He goes through a window. People film it. But Sable is safe, and she holds your hand in the taxi and won't let go. (-3 reputation, +4 suspicion, +3 affection with Sable)",
            portrait: "sable_sad"
          }
        },
        {
          text: "Talk him down and take her home",
          check: { stat: "charm", target: 12 },
          success: {
            affection: { sable: 4 },
            text: "A few calm words and he backs off, muttering. You put your jacket round Sable's shoulders. She falls asleep against you in the taxi. (+4 affection with Sable)"
          },
          fail: {
            affection: { sable: 2 },
            text: "He won't listen, so you just take Sable's hand and walk away, and he shouts after you all the way down the street. Sable laughs shakily. \"My hero.\" She means it, though. (+2 affection with Sable)"
          }
        }
      ]
    };
  },

  sable4(game) {
    return {
      noSystem: true,
      speaker: "Sable",
      portrait: "sable",
      text: "Sable takes you up the fire escape to the college roof, her secret place. The whole town below, all those lit windows. \"I used to come up here to get away from everyone,\" she says. \"From the house. From you, mostly.\" She isn't looking at you. \"And now you're the only one I want to bring up here. Which is a problem, isn't it? Because you're my stepbrother, technically, and you're... whatever you are. And I can't stop thinking about you.\"",
      choices: [
        romanceChoice("sable", "Close the distance between you",
          "She kisses you first, as if she's tired of waiting for you to work it out. Below you, Bloodville goes on with its night. Up here, nobody can see. (Sable's storyline complete. +5 affection with Sable)",
          { affection: { sable: 5 }, setFlags: ["sableBond"], portrait: "sable_happy" }),
        {
          text: "\"We can't. But I'm not going anywhere.\"",
          affection: { sable: 3 },
          setFlags: ["sableBond"],
          result: "She nods, eyes bright. \"Yeah. I know.\" She sits with her shoulder against yours until the sky goes grey, and you both pretend that's enough. (Sable's storyline complete. +3 affection with Sable)",
          portrait: "sable_sad"
        }
      ]
    };
  },

  // ---------- Nyx: wanting to be turned ----------

  nyx1(game) {
    return {
      noSystem: true,
      speaker: "Nyx",
      portrait: "nyx",
      text: "Nyx leaves her sketchbook open on the stairs, which means she wants you to see it. Page after page of the graveyard, the crypt, the house at night. And you. Asleep in the dark. Standing at the window. Feeding, once, drawn from somewhere you didn't know she was watching. Every drawing is careful and beautiful. In none of them do you look like a monster.",
      choices: [
        {
          text: "\"These are amazing.\"",
          affection: { nyx: 3 },
          result: "Nyx goes pink to the ears and snatches the book back. \"They're not finished.\" But she leaves the next one on your pillow. (+3 affection with Nyx)",
          portrait: "nyx_happy"
        },
        {
          text: "\"You've been following me.\"",
          affection: { nyx: 2 },
          result: "\"Obviously.\" She doesn't even pretend to be sorry. \"You're the only interesting thing that's ever happened to this family.\" (+2 affection with Nyx)",
          portrait: "nyx_laughing"
        }
      ]
    };
  },

  nyx2(game) {
    return {
      noSystem: true,
      speaker: "Nyx",
      portrait: "nyx",
      text: "Nyx sits on the end of your bed with her knees pulled up. \"I want you to turn me.\" She says it like she's been practising. \"Don't say I'm too young, I'm twenty. Don't say I don't know what it's like, I've watched you for two years. I hate the sun. I hate being warm. I hate that one day I'll be old and you'll still look like this.\" Her voice cracks. \"Please.\"",
      choices: [
        {
          text: "\"No. Not now. Maybe not ever.\"",
          affection: { nyx: 1 },
          result: "Her face crumples, then hardens. \"Fine.\" She slams the door hard enough to shake the pictures. You hear her crying through the wall, and then you hear her stop, which is worse. (+1 affection with Nyx)",
          portrait: "nyx_angry"
        },
        {
          text: "\"Ask me again in a year.\"",
          affection: { nyx: 3 },
          setFlags: ["nyxPromise"],
          result: "\"A year.\" She turns it over. \"Okay. I can do a year.\" She marks the date in her sketchbook with a tiny drawing of a bat, and you realise she's actually going to hold you to it. (+3 affection with Nyx)",
          portrait: "nyx_happy"
        }
      ]
    };
  },

  nyx3(game) {
    const corvin = !game.flags.caseClosed;
    return {
      noSystem: true,
      speaker: "",
      portrait: "nyx_crying",
      text: `Nyx's bed is empty and her sketchbook is gone. Her last drawing is a page torn out and left behind: the graveyard gate at midnight, and a tall figure waiting in the fog. You find her there, standing very close to a pale stranger ${corvin ? "in a grey coat, a silver crescent on his finger" : "with too many teeth"}, her collar already pulled aside. "If you won't do it," she says, "someone else will."`,
      choices: [
        {
          text: "Drive him off",
          check: { stat: "strength", target: corvin ? 20 : 16, hungerBonus: 10 },
          success: {
            affection: { nyx: 4 },
            setFlags: ["nyxSaved"],
            text: "You hit him hard enough to crack a headstone. He hisses, looks at you, at her, and decides she isn't worth it. Nyx sobs the whole way home and holds on to you so tightly you can feel her heartbeat through your coat. (+4 affection with Nyx)",
            portrait: "nyx_crying"
          },
          fail: {
            effect: { energy: -30, blood: -10 },
            affection: { nyx: 3 },
            setFlags: ["nyxSaved"],
            text: "He throws you into the mud like you weigh nothing. But Nyx sees you get up, bleeding, and get between them again, and that's what changes her mind. \"Stop. Stop, I'll go home.\" He laughs and lets her. (-30 energy, -10 blood, +3 affection with Nyx)",
            portrait: "nyx_crying"
          }
        },
        {
          text: "Talk to Nyx, not him",
          check: { stat: "charm", target: 15 },
          success: {
            affection: { nyx: 5 },
            setFlags: ["nyxSaved"],
            text: "You tell her that if it ever happens, it should be someone who loves her. Her eyes fill. She steps away from the stranger and takes your hand. He shrugs and melts into the fog. (+5 affection with Nyx)",
            portrait: "nyx_sad"
          },
          fail: {
            effect: { energy: -20 },
            affection: { nyx: 2 },
            setFlags: ["nyxSaved"],
            text: "She won't listen, so in the end you pick her up and carry her home kicking and screaming. She doesn't speak to you for a day. Then she leaves a drawing on your pillow: you, carrying her through the fog. (-20 energy, +2 affection with Nyx)",
            portrait: "nyx_angry"
          }
        }
      ]
    };
  },

  nyx4(game) {
    return {
      noSystem: true,
      speaker: "Nyx",
      portrait: "nyx",
      text: `Nyx finds you in the crypt, her favourite place, with candles already lit. "${game.flags.nyxPromise ? "It's not been a year. I know." : "I'm going to ask one more time."}" She sits close beside you on the stone. "You came for me in the graveyard. Nobody's ever come for me before. So I'm asking you, not anyone else. Turn me. Or tell me why I should stay like this. Either way, I want it to be you."`,
      choices: [
        {
          text: "Turn her",
          effect: { blood: 10 },
          affection: { nyx: 5 },
          setFlags: ["nyxTurned", "nyxBond"],
          result: "She takes your hand and guides it to her throat herself. Afterwards she sleeps for two nights in the crypt, and you never leave her side. When she wakes, the first thing she does is laugh at how loud the world is. The second thing she does is draw you. (Nyx's storyline complete. Nyx is a vampire now. +5 affection with Nyx)",
          portrait: "nyx_laughing"
        },
        {
          text: "\"Stay human. Stay warm. For me.\"",
          affection: { nyx: 4 },
          setFlags: ["nyxHuman", "nyxBond"],
          result: "She's quiet for a long time. \"Okay,\" she says at last. \"But you have to stay too. Here. With me.\" You promise. She falls asleep against you in the candlelight, warm, alive, and finally not in a hurry to be anything else. (Nyx's storyline complete. +4 affection with Nyx)",
          portrait: "nyx_happy"
        },
        romanceChoice("nyx", "Kiss her instead of answering",
          "She makes a small, surprised sound against your mouth, and then she's pulling you closer. The candles burn down. Neither of you notices. (Nyx's storyline complete. +5 affection with Nyx)",
          { affection: { nyx: 5 }, setFlags: ["nyxBond"], portrait: "nyx_happy" })
      ]
    };
  },

  // ---------- Harrow: the detective ----------

  harrow1(game) {
    return {
      noSystem: true,
      speaker: "Detective Harrow",
      portrait: "harrow",
      text: "Harrow buys a whisky and a glass of water, and slides the water to you. \"Figured.\" He talks about the city, about twenty years on the murder squad, about his wife leaving and his daughter growing up without him. \"I took the Bloodville job because nothing ever happens here. That's what they told me.\" He laughs into his glass. \"Nothing ever happens here.\"",
      choices: [
        {
          text: "Listen",
          affection: { harrow: 3 },
          result: "You let him talk. It's clearly been a long time since anyone has. When he leaves he squeezes your shoulder. \"You're a good listener for a suspect.\" (+3 affection with Harrow)",
          portrait: "harrow"
        },
        {
          text: "\"Why are you really here?\"",
          affection: { harrow: 2 },
          result: "He looks at you over the glass for a long time. \"Ask me again when I trust you.\" (+2 affection with Harrow)",
          portrait: "harrow_sad"
        }
      ]
    };
  },

  harrow2(game) {
    return {
      noSystem: true,
      speaker: "Detective Harrow",
      portrait: "harrow_sad",
      text: "Harrow's flat is boxes and files, nothing on the walls but one photo of a girl in a graduation gown. He pulls out a folder older than you look. \"1961. 1987. 2004. Young people found drained, in towns all over this country, always within a few miles of a blood dealer. My first case as a rookie was one of them. I've been chasing the same pattern for thirty years.\" He taps the map. \"Every line ends here. Bloodville.\"",
      choices: [
        {
          text: "\"You came here hunting.\"",
          affection: { harrow: 3 },
          setFlags: ["harrowHunting"],
          result: "\"I came here to finish it,\" he says. \"One way or another.\" He closes the folder. \"You're the first person I've shown this to who didn't laugh.\" (+3 affection with Harrow)",
          portrait: "harrow"
        },
        {
          text: "Look at the photo instead",
          affection: { harrow: 4 },
          result: "\"Lily. She's at university now. She doesn't call.\" He turns the frame a little toward the light. \"Don't tell her I said that.\" You don't know her, but you promise anyway. (+4 affection with Harrow)",
          portrait: "harrow_sad"
        }
      ]
    };
  },

  harrow3(game) {
    const knows = game.flags.endingJustice;
    return {
      noSystem: true,
      speaker: "Detective Harrow",
      portrait: "harrow",
      text: knows
        ? "Harrow sits across from you, turning his hat in his hands. \"I saw what happened to Corvin. I saw what you knew. So I'm only going to ask once, and I'd like the truth.\" He looks you in the eye. \"How long have you been dead?\""
        : "Harrow sets his coffee down. \"You don't eat. You don't show up on the station cameras. Your skin is cold. I've seen you in daylight maybe twice.\" He keeps his voice level. \"I'm a detective. I've detected. So: are you going to tell me what you are, or do I have to say it?\"",
      choices: [
        {
          text: "Tell him the truth",
          affection: { harrow: 5 },
          setFlags: ["harrowKnows"],
          result: "When you finish, Harrow is quiet for so long you think he might leave. Then he picks up his coffee. \"Thirty years,\" he says. \"Thirty years and I finally find one, and it's someone I like.\" He drinks. \"Life's a joke, isn't it?\" (+5 affection with Harrow)",
          portrait: "harrow_sad"
        },
        {
          text: "\"I can't tell you. For your own sake.\"",
          affection: { harrow: 2 },
          result: "\"That's an answer,\" he says, \"whether you meant it to be or not.\" He doesn't push. Somehow that's worse. (+2 affection with Harrow)",
          portrait: "harrow"
        }
      ]
    };
  },

  harrow4(game) {
    return {
      noSystem: true,
      speaker: "Detective Harrow",
      portrait: "harrow",
      text: "Harrow meets you at the graveyard gate at midnight, coat collar up. \"Corvin wasn't the only one. There are others in this town, and some of them are worse.\" He holds out a spare key to his flat. \"I can't fight them. You can. I can make sure nobody looks too hard at where you were. Partners.\" He clears his throat. \"And for what it's worth, you're the only person in Bloodville I actually want to see.\"",
      choices: [
        {
          text: "Take the key. Partners.",
          effect: { suspicion: -30, money: 100 },
          affection: { harrow: 5 },
          setFlags: ["harrowPartner", "harrowBond"],
          result: "You shake on it. His hand is warm. Over the next weeks the police lose interest in you completely, and some nights you come home to an envelope of cash and a file with a name in it. (Harrow's storyline complete. -30 suspicion, +$100, +5 affection with Harrow)",
          portrait: "harrow"
        },
        romanceChoice("harrow", "Pull him in by his coat collar",
          "He's surprised for exactly one second. Then he isn't. The key ends up in your pocket and his hat ends up somewhere in the long grass. (Harrow's storyline complete. +5 affection with Harrow)",
          { affection: { harrow: 5 }, effect: { suspicion: -30 }, setFlags: ["harrowPartner", "harrowBond"], portrait: "harrow" })
      ]
    };
  }
});

window.STORYLINES = STORYLINES;
