// es.js - Explicit intimate scenes for Bloodville
// All characters are adults (20+). Scenes are consensual.
// Hooks: intimate_vespera, intimate_sable, intimate_nyx, intimate_harrow
// (see docs/INTIMATE_SCENES.md). Blood and affection are given by the
// choice that finishes a scene, not by the choices leading into it.

const Explicit = {
  random(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  // Returns a scene's data, or null if there is no scene with that name.
  // Helpers (random, getScene) are not scenes.
  getScene(name, game) {
    if (!name || name === "random" || name === "getScene") return null;
    const scene = this[name];
    return typeof scene === "function" ? scene.call(this, game) : null;
  },

  // ========== VESPERA ==========
  intimate_vespera(game) {
    const firstTime = !game.flags.vespera_intimate_done;
    return {
      speaker: "Vespera",
      portrait: "stepmom_happy",
      side: "right",
      noSystem: true,
      text: firstTime
        ? `The back step is cool under you both. Dusk paints the yard gray. Vespera’s hand finds yours. “I’ve wanted this longer than I should admit, ${game.name}.”`
        : this.random([
            `She meets you on the step again, already smiling. “I was hoping you’d come.”`,
            `The house is quiet. She leans into you without speaking at first.`,
            `“Same place,” she murmurs. “It feels safer out here.”`
          ]),
      choices: [
        { text: "Kiss her slowly", action: "vespera_kiss" },
        { text: "Pull her closer", action: "vespera_closer" },
        { text: "Ask if she’s sure", action: "vespera_sure" },
        { text: "Stop here", setFlags: ["vespera_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  vespera_kiss(game) {
    return {
      speaker: "Vespera",
      portrait: "stepmom",
      noSystem: true,
      text: `The kiss is careful at first, then deeper. Her fingers curl in your shirt. “Don’t stop,” she whispers against your mouth.`,
      choices: [
        { text: "Keep kissing her", action: "vespera_more" },
        { text: "Slide a hand under her clothes", action: "vespera_touch" },
        { text: "Offer your wrist", action: "vespera_feed_you" },
        { text: "Pull back", setFlags: ["vespera_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  vespera_closer(game) {
    return {
      speaker: "Vespera",
      portrait: "stepmom_happy",
      noSystem: true,
      text: `She shifts onto your lap, dress riding up. The kiss turns hungry. Her pulse is loud under your hands.`,
      choices: [
        { text: "Touch her", action: "vespera_touch" },
        { text: "Let her lead", action: "vespera_leads" },
        { text: "Bite her wrist gently", action: "vespera_feed_from" },
        { text: "Slow down", action: "vespera_kiss" }
      ]
    };
  },

  vespera_sure(game) {
    return {
      speaker: "Vespera",
      portrait: "stepmom",
      noSystem: true,
      text: `She cups your face. “I’ve thought about this. About you. Yes. I’m sure.” Her voice is steady.`,
      choices: [
        { text: "Kiss her", action: "vespera_kiss" },
        { text: "Hold her instead", setFlags: ["vespera_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  vespera_touch(game) {
    return {
      speaker: "Vespera",
      portrait: "stepmom",
      noSystem: true,
      text: `Your hand slips beneath fabric. She gasps, then presses closer. “Yes. Like that.” The step creaks under you both.`,
      choices: [
        { text: "Keep going", action: "vespera_more" },
        { text: "Feed from her wrist", action: "vespera_feed_from" },
        { text: "Let her touch you", action: "vespera_leads" },
        { text: "Stop and hold her", setFlags: ["vespera_intimate_done"], result: "You stay wrapped around each other until the light fades. (+affection with Vespera)", portrait: "stepmom_happy" }
      ]
    };
  },

  vespera_more(game) {
    return {
      speaker: "Vespera",
      portrait: "stepmom_happy",
      noSystem: true,
      text: `Clothes shift. Skin meets skin. She moves with you, quiet and intent, until the only sound is breathing and the distant street.`,
      choices: [
        {
          text: "Finish together",
          setFlags: ["vespera_intimate_done"],
          affection: { vespera: 4 },
          result: "She rests her forehead against yours afterward, smiling softly. “Stay a little longer.” (+4 affection with Vespera)",
          portrait: "stepmom_happy"
        },
        { text: "Feed while you continue", action: "vespera_feed_from" },
        { text: "Slow down and just hold her", setFlags: ["vespera_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  vespera_leads(game) {
    return {
      speaker: "Vespera",
      portrait: "stepmom",
      noSystem: true,
      text: `She guides your hands, then yours guide hers. The pace is hers. She watches your face the whole time.`,
      choices: [
        { text: "Follow her lead", action: "vespera_more" },
        { text: "Offer your neck", action: "vespera_feed_you" },
        { text: "End it gently", setFlags: ["vespera_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  vespera_feed_from(game) {
    const canFeed = !game.flags.vesperaTurned;
    if (!canFeed) {
      return {
        speaker: "Vespera",
        portrait: "stepmom",
        noSystem: true,
        text: `She shakes her head with a small smile. “I don’t have blood to give anymore. But I still want you.”`,
        choices: [
          { text: "Continue without feeding", action: "vespera_more" },
          { text: "Let her bite you instead", action: "vespera_feed_you" }
        ]
      };
    }
    return {
      speaker: "Vespera",
      portrait: "stepmom",
      noSystem: true,
      text: `She offers her wrist. You bite carefully. Warm blood fills your mouth while she holds you close and doesn’t look away.`,
      choices: [
        {
          text: "Drink and stay with her",
          effect: { blood: 25 },
          affection: { vespera: 3 },
          setFlags: ["vespera_intimate_done"],
          result: "The hunger eases. She strokes your hair while you both catch your breath. (+25 blood, +3 affection with Vespera)",
          portrait: "stepmom_happy"
        },
        { text: "Stop feeding and just hold her", setFlags: ["vespera_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  vespera_feed_you(game) {
    return {
      speaker: "Vespera",
      portrait: "stepmom",
      noSystem: true,
      text: `You tilt your head. Her teeth are careful. The sting is sharp, then warm. She drinks slowly, then kisses the mark.`,
      choices: [
        {
          text: "Let her finish",
          effect: { blood: -15, energy: 10 },
          affection: { vespera: 2 },
          setFlags: ["vespera_intimate_done"],
          result: "She licks the wound closed and rests against you. “Thank you.” (+2 affection with Vespera)",
          portrait: "stepmom_happy"
        },
        { text: "Pull her into another kiss", action: "vespera_kiss" }
      ]
    };
  },

  // ========== SABLE ==========
  intimate_sable(game) {
    const firstTime = !game.flags.sable_intimate_done;
    return {
      speaker: "Sable",
      portrait: "sable_happy",
      side: "right",
      noSystem: true,
      text: firstTime
        ? `The roof is cold. City lights below. Sable’s hands are in your jacket. “Don’t make this weird,” she says, then kisses you like she’s been waiting.`
        : this.random([
            `She finds you on the roof again. “Couldn’t sleep. Figured you’d be up here.”`,
            `“Same spot,” she says, already reaching for you. “Don’t overthink it.”`,
            `The wind cuts across the roof. She steps in close anyway.`
          ]),
      choices: [
        { text: "Kiss her back hard", action: "sable_kiss" },
        { text: "Pull her against you", action: "sable_against" },
        { text: "Ask what she wants", action: "sable_wants" },
        { text: "Stop", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  sable_kiss(game) {
    return {
      speaker: "Sable",
      portrait: "sable",
      noSystem: true,
      text: `The kiss is sharp and honest. She bites your lip lightly, then laughs once against your mouth. “There. Less talking.”`,
      choices: [
        { text: "Keep going", action: "sable_more" },
        { text: "Slide hands under her clothes", action: "sable_touch" },
        { text: "Bite her neck", action: "sable_feed" },
        { text: "Slow it down", action: "sable_wants" }
      ]
    };
  },

  sable_against(game) {
    return {
      speaker: "Sable",
      portrait: "sable_happy",
      noSystem: true,
      text: `You back her against the low wall. She hooks a leg around you and pulls you in. “Better.”`,
      choices: [
        { text: "Fuck her here", action: "sable_more" },
        { text: "Go down on her", action: "sable_oral" },
        { text: "Let her take control", action: "sable_leads" },
        { text: "Feed from her", action: "sable_feed" }
      ]
    };
  },

  sable_wants(game) {
    return {
      speaker: "Sable",
      portrait: "sable",
      noSystem: true,
      text: `She looks at you straight. “You. Here. No speeches.” Then softer: “And don’t vanish after.”`,
      choices: [
        { text: "Give her what she asked for", action: "sable_more" },
        { text: "Kiss her instead of answering", action: "sable_kiss" },
        { text: "Promise you’ll stay", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  sable_touch(game) {
    return {
      speaker: "Sable",
      portrait: "sable",
      noSystem: true,
      text: `Your hands find skin under the jacket and shirt. She exhales hard and presses into the touch. “Yeah. That.”`,
      choices: [
        { text: "Keep touching her", action: "sable_more" },
        { text: "Drop to your knees", action: "sable_oral" },
        { text: "Let her undress you", action: "sable_leads" },
        { text: "Stop", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  sable_more(game) {
    return {
      speaker: "Sable",
      portrait: "sable_happy",
      noSystem: true,
      text: `Clothes shoved aside. Cold air and hot skin. She meets every thrust, one hand fisted in your hair, the other braced on the wall.`,
      choices: [
        {
          text: "Finish inside her",
          setFlags: ["sable_intimate_done"],
          affection: { sable: 4 },
          result: "She stays against you afterward, breathing hard, then laughs once. “Not bad.” (+4 affection with Sable)",
          portrait: "sable_happy"
        },
        { text: "Pull out and finish on her", setFlags: ["sable_intimate_done"], affection: { sable: 3 }, result: "She watches you, then pulls you in for a rough kiss. (+3 affection with Sable)", portrait: "sable" },
        { text: "Bite her while you finish", action: "sable_feed" },
        { text: "Slow down and hold her", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  sable_oral(game) {
    return {
      speaker: "Sable",
      portrait: "sable",
      noSystem: true,
      text: `You drop down. She braces on the wall and swears under her breath as your mouth finds her. Her thighs tense, then shake.`,
      choices: [
        { text: "Make her come", action: "sable_more" },
        { text: "Stand and fuck her", action: "sable_against" },
        { text: "Let her return the favor", action: "sable_leads" },
        { text: "Stop", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  sable_leads(game) {
    return {
      speaker: "Sable",
      portrait: "sable_happy",
      noSystem: true,
      text: `She pushes you back and climbs on. The pace is hers—fast, then slower when she wants to watch your face. “Stay still.”`,
      choices: [
        { text: "Let her finish", action: "sable_more" },
        { text: "Flip her", action: "sable_against" },
        { text: "Offer your neck", action: "sable_feed_you" },
        { text: "End it", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  sable_feed(game) {
    const knows = game.flags.sableKnows;
    return {
      speaker: "Sable",
      portrait: knows ? "sable" : "sable_annoyed",
      noSystem: true,
      text: knows
        ? `She tilts her head. “Careful.” You bite. Blood hits your tongue—real, hot. She grips your shoulder and doesn’t pull away.`
        : `She stiffens. “What the—wait.” You stop before breaking skin. Her eyes are wide.`,
      choices: knows
        ? [
            {
              text: "Drink carefully",
              effect: { blood: 25 },
              affection: { sable: 2 },
              setFlags: ["sable_intimate_done"],
              result: "She stays close while you feed, one hand in your hair. When you pull back she kisses the mark. (+25 blood, +2 affection with Sable)",
              portrait: "sable_happy"
            },
            { text: "Stop and just fuck her", action: "sable_more" }
          ]
        : [
            { text: "Explain", action: "sable_wants" },
            { text: "Stop completely", setFlags: ["sable_intimate_done"], action: "returnLocation" }
          ]
    };
  },

  sable_feed_you(game) {
    return {
      speaker: "Sable",
      portrait: "sable",
      noSystem: true,
      text: `You bare your throat. Her teeth are hesitant, then sure. The pull is sharp. She drinks, then licks the wound like she’s testing the taste.`,
      choices: [
        {
          text: "Let her take what she needs",
          effect: { blood: -10 },
          affection: { sable: 3 },
          setFlags: ["sable_intimate_done"],
          result: "She pulls back, breathing hard, and rests her forehead on yours. “Okay. That was… a lot.” (+3 affection with Sable)",
          portrait: "sable_happy"
        },
        { text: "Kiss her after", action: "sable_kiss" }
      ]
    };
  },

  // ========== NYX ==========
  intimate_nyx(game) {
    const firstTime = !game.flags.nyx_intimate_done;
    return {
      speaker: "Nyx",
      portrait: "nyx",
      side: "right",
      noSystem: true,
      text: firstTime
        ? `Candlelight flickers over the crypt walls. Nyx’s violet eyes are dark. “I sketched this,” she says quietly. “You. Here. With me.” Then she kisses you.`
        : this.random([
            `She’s already waiting among the candles. “I knew you’d come.”`,
            `The crypt smells of wax and stone. She reaches for you without speaking.`,
            `“Again,” she whispers. “I want it again.”`
          ]),
      choices: [
        { text: "Kiss her deeply", action: "nyx_kiss" },
        { text: "Ask what she wants most", action: "nyx_wants" },
        { text: "Pull her into the shadows", action: "nyx_shadows" },
        { text: "Stop", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_kiss(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx_happy",
      noSystem: true,
      text: `The kiss is slow and consuming. She tastes like the night air. Her hands map your chest like she’s memorizing it.`,
      choices: [
        { text: "Keep kissing", action: "nyx_more" },
        { text: "Bite her", action: "nyx_bite" },
        { text: "Let her undress you", action: "nyx_undress" },
        { text: "Hold her instead", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_wants(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx",
      noSystem: true,
      text: `“The bite,” she says without hesitation. “And you. Both. I’ve wanted the teeth more than anything.” Her voice is steady.`,
      choices: [
        { text: "Give her the bite", action: "nyx_bite" },
        { text: "Fuck her first", action: "nyx_more" },
        { text: "Kiss her instead of answering", action: "nyx_kiss" },
        { text: "Refuse the bite for now", action: "nyx_more" }
      ]
    };
  },

  nyx_shadows(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx",
      noSystem: true,
      text: `You draw her deeper into the crypt. Candles gutter. She presses against you, already reaching for skin.`,
      choices: [
        { text: "Take her against the stone", action: "nyx_more" },
        { text: "Go to your knees for her", action: "nyx_oral" },
        { text: "Bite her throat", action: "nyx_bite" },
        { text: "Just hold her", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_more(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx_happy",
      noSystem: true,
      text: `Stone at her back. Your bodies locked together. She whispers your name and doesn’t look away, even when her breath breaks.`,
      choices: [
        {
          text: "Finish with her",
          setFlags: ["nyx_intimate_done"],
          affection: { nyx: 4 },
          result: "She stays wrapped around you afterward, fingers tracing your jaw. “Don’t leave yet.” (+4 affection with Nyx)",
          portrait: "nyx_happy"
        },
        { text: "Bite her while you move", action: "nyx_bite" },
        { text: "Let her ride you", action: "nyx_leads" },
        { text: "Slow down", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_bite(game) {
    const turned = game.flags.nyxTurned;
    if (turned) {
      return {
        speaker: "Nyx",
        portrait: "nyx",
        noSystem: true,
        text: `She smiles, fangs showing. “I can bite back now.” She offers her throat anyway. “Still want it from you.”`,
        choices: [
          { text: "Bite her carefully", effect: { blood: 15 }, affection: { nyx: 3 }, setFlags: ["nyx_intimate_done"], result: "The blood is thinner now, but she still arches into it. (+15 blood, +3 affection with Nyx)", portrait: "nyx_happy" },
          { text: "Let her bite you instead", action: "nyx_feed_you" }
        ]
      };
    }
    return {
      speaker: "Nyx",
      portrait: "nyx",
      noSystem: true,
      text: `She bares her throat without hesitation. “Please.” You sink in. Hot blood floods your mouth. She moans and holds you there.`,
      choices: [
        {
          text: "Drink while you fuck her",
          effect: { blood: 30 },
          affection: { nyx: 5 },
          setFlags: ["nyx_intimate_done", "nyx_bitten"],
          result: "She comes with your fangs still in her. When you pull back she’s smiling, dazed and bright. (+30 blood, +5 affection with Nyx)",
          portrait: "nyx_happy"
        },
        { text: "Drink gently then stop", effect: { blood: 20 }, affection: { nyx: 3 }, setFlags: ["nyx_intimate_done"], result: "You seal the wound. She kisses you, tasting her own blood on your mouth. (+20 blood, +3 affection with Nyx)", portrait: "nyx" },
        { text: "Stop", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_oral(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx",
      noSystem: true,
      text: `You kneel on the cold stone. She threads fingers through your hair and watches you work, breathing unevenly, violet eyes half-lidded.`,
      choices: [
        { text: "Make her come on your tongue", action: "nyx_more" },
        { text: "Stand and take her", action: "nyx_shadows" },
        { text: "Let her return it", action: "nyx_leads" },
        { text: "Stop", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_leads(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx_happy",
      noSystem: true,
      text: `She pushes you down onto the stone and climbs over you. The candles throw her shadow huge on the wall. She moves like she’s painting something only she can see.`,
      choices: [
        { text: "Let her take what she wants", action: "nyx_more" },
        { text: "Bite her from below", action: "nyx_bite" },
        { text: "Flip positions", action: "nyx_shadows" },
        { text: "End it gently", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_undress(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx",
      noSystem: true,
      text: `She undresses you piece by piece, pausing to sketch the lines of you with her eyes. Then her hands follow where her gaze went.`,
      choices: [
        { text: "Pull her down with you", action: "nyx_more" },
        { text: "Bite her", action: "nyx_bite" },
        { text: "Return the favor", action: "nyx_shadows" },
        { text: "Just hold her", setFlags: ["nyx_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  nyx_feed_you(game) {
    return {
      speaker: "Nyx",
      portrait: "nyx",
      noSystem: true,
      text: `She bites carefully at first, then deeper. The pull is intimate. She drinks, then kisses the mark like a thank-you.`,
      choices: [
        {
          text: "Let her take more",
          effect: { blood: -15 },
          affection: { nyx: 3 },
          setFlags: ["nyx_intimate_done"],
          result: "She pulls back with blood on her lips and a soft, stunned look. “I understand now.” (+3 affection with Nyx)",
          portrait: "nyx_happy"
        },
        { text: "Kiss her after", action: "nyx_kiss" }
      ]
    };
  },

  // ========== HARROW ==========
  intimate_harrow(game) {
    const firstTime = !game.flags.harrow_intimate_done;
    return {
      speaker: "Harrow",
      portrait: "harrow",
      side: "right",
      noSystem: true,
      text: firstTime
        ? `Midnight at the graveyard gate. Harrow’s coat is open. He looks at you like he’s already lost the argument with himself. You pull him in by the collar. The kiss is rough and surprised.`
        : this.random([
            `He’s waiting by the gate, hands in his pockets. “Figured you’d show.”`,
            `The graveyard is quiet. He steps closer without being asked.`,
            `“Couldn’t sleep,” he says. “You neither, I bet.”`
          ]),
      choices: [
        { text: "Kiss him harder", action: "harrow_kiss" },
        { text: "Push him against the gate", action: "harrow_gate" },
        { text: "Ask if he wants this", action: "harrow_wants" },
        { text: "Stop", setFlags: ["harrow_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  harrow_kiss(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow",
      noSystem: true,
      text: `The kiss turns deeper. His hands find your waist, hesitant then sure. He tastes like coffee and the night. “Christ,” he mutters against your mouth.`,
      choices: [
        { text: "Keep kissing", action: "harrow_more" },
        { text: "Get hands under his coat", action: "harrow_touch" },
        { text: "Offer your neck", action: "harrow_feed_you" },
        { text: "Pull back", setFlags: ["harrow_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  harrow_gate(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow",
      noSystem: true,
      text: `You press him to the iron. The gate rattles. He grabs your hips and pulls you in, the kiss turning hungry.`,
      choices: [
        { text: "Fuck him against the gate", action: "harrow_more" },
        { text: "Drop to your knees", action: "harrow_oral" },
        { text: "Let him lead", action: "harrow_leads" },
        { text: "Slow down", action: "harrow_kiss" }
      ]
    };
  },

  harrow_wants(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow_sad",
      noSystem: true,
      text: `He laughs once, short. “I’ve spent thirty years hunting your kind. And here I am.” His hands stay on you. “Yes. I want this.”`,
      choices: [
        { text: "Kiss him", action: "harrow_kiss" },
        { text: "Take him somewhere quieter", action: "harrow_more" },
        { text: "Just hold him", setFlags: ["harrow_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  harrow_touch(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow",
      noSystem: true,
      text: `Hands under the coat, then under the shirt. He’s warm. Solid. He exhales hard when you touch him and doesn’t stop you.`,
      choices: [
        { text: "Keep going", action: "harrow_more" },
        { text: "Go to your knees", action: "harrow_oral" },
        { text: "Let him undress you", action: "harrow_leads" },
        { text: "Stop", setFlags: ["harrow_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  harrow_more(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow",
      noSystem: true,
      text: `Clothes shoved aside against the cold iron. He meets you thrust for thrust, one hand braced on the gate, the other gripping your shoulder. Neither of you speaks much.`,
      choices: [
        {
          text: "Finish with him",
          setFlags: ["harrow_intimate_done"],
          affection: { harrow: 4 },
          result: "He stays against you afterward, breathing hard, then rests his forehead on yours for a moment. “Stay a minute.” (+4 affection with Harrow)",
          portrait: "harrow"
        },
        { text: "Let him take over", action: "harrow_leads" },
        { text: "Offer your neck", action: "harrow_feed_you" },
        { text: "Slow down and just hold him", setFlags: ["harrow_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  harrow_oral(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow",
      noSystem: true,
      text: `You drop down. He swears quietly and threads a hand into your hair. The gate is cold at his back. He doesn’t last long.`,
      choices: [
        { text: "Finish him with your mouth", action: "harrow_more" },
        { text: "Stand and take him", action: "harrow_gate" },
        { text: "Let him return it", action: "harrow_leads" },
        { text: "Stop", setFlags: ["harrow_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  harrow_leads(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow",
      noSystem: true,
      text: `He turns you, presses you to the gate, and takes over. The pace is controlled, almost careful, until it isn’t. His breath is hot against your neck.`,
      choices: [
        { text: "Let him finish", action: "harrow_more" },
        { text: "Push back and take control", action: "harrow_gate" },
        { text: "Offer your throat", action: "harrow_feed_you" },
        { text: "End it", setFlags: ["harrow_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  harrow_feed_you(game) {
    return {
      speaker: "Harrow",
      portrait: "harrow",
      noSystem: true,
      text: `You bare your neck. He hesitates, then bites. The pull is strong. He drinks like a man who’s been thirsty a long time, then pulls back looking stunned.`,
      choices: [
        {
          text: "Let him take what he needs",
          effect: { blood: -20 },
          affection: { harrow: 3 },
          setFlags: ["harrow_intimate_done"],
          result: "He licks the wound closed with surprising care, then kisses you once, slow. “Didn’t think I’d ever…” He doesn’t finish. (+3 affection with Harrow)",
          portrait: "harrow"
        },
        { text: "Kiss him after", action: "harrow_kiss" }
      ]
    };
  }
};

window.Explicit = Explicit;
