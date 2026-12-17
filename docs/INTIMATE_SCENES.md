# Writing intimate scenes for Bloodville

This guide is for whoever writes Bloodville's intimate scenes, a person or an AI. It explains where the scenes go, how the game finds them, and the format they must follow.

Bloodville is an adult dark-fantasy visual novel and life sim. You play a young vampire living with your human stepmother's family in a gothic town. The rest of the game is already written. Your job is to add the intimate scenes that the character storylines lead into.

**Every character in these scenes is an adult, 20 or older.** Every scene must be clearly consensual.

---

## 1. Where your scenes go

Add all of your scenes to **`js/es.js`**, inside the `Explicit` object. Don't change any other file.

Keep the `random` and `getScene` helpers at the top of `Explicit` as they are. The game uses `getScene` to find your scenes:

```js
const Explicit = {
  random(arr) { ... },          // keep
  getScene(name, game) { ... }, // keep: the game finds your scenes through it

  intimate_sable(game) { ... }, // your scenes go here
  ...
};
window.Explicit = Explicit;     // keep
```

You can also add scene names of your own, for example `sable_morningAfter`. Any function in `Explicit` is a scene, and a choice can lead to it with `action: "sable_morningAfter"`.

---

## 2. The entry points (hooks)

The game opens these four scenes. **Each one only appears in the game once a function with that exact name exists in `es.js`.** Until then, the storyline fades out instead and there's no broken button.

| Scene name | Character | When it opens |
|---|---|---|
| `intimate_vespera` | Vespera | At the end of her storyline, if you pick **"Answer her with a kiss"**. They're on the back step of the family house at dusk. |
| `intimate_sable` | Sable | At the end of her storyline, if you pick **"Close the distance between you"**. They're on the college roof at night. |
| `intimate_nyx` | Nyx | At the end of her storyline, if you pick **"Kiss her instead of answering"**. They're in the candlelit crypt in the graveyard. |
| `intimate_harrow` | Detective Harrow | At the end of his storyline, if you pick **"Pull him in by his coat collar"**. They're at the graveyard gate at midnight. |

**The same scene is reused later.** After a romance ending, the character's menu gets a **"♥ Spend the night together"** choice, once a day, and it opens the same `intimate_<id>` scene again. So the first time and later times share one scene. You can tell them apart like this:

```js
intimate_sable(game) {
  const firstTime = !game.flags.sable_intimate_done;
  ...
  // and on the choice that ends the scene:
  { text: "...", setFlags: ["sable_intimate_done"], action: "returnLocation" }
}
```

There's no hook for **Malrik**. He's the player's father, and his storyline is a family one.

---

## 3. Scene format

A scene is a function that takes `game` (the current state) and returns an object:

```js
intimate_nyx(game) {
  return {
    speaker: "Nyx",            // name tag on speech bubbles ("" for none)
    portrait: "nyx_happy",     // picture shown (see section 5)
    side: "right",             // "right" for others, "left" for the player
    noSystem: true,            // ALWAYS true here: hides feeding/work buttons
    text: "Narration here. \"Dialogue in double quotes.\" More narration.",
    choices: [
      { text: "Choice the player sees", action: "nextSceneName" },
      { text: "Another choice", action: "returnLocation" }
    ]
  };
}
```

### How text is shown
The game looks like a visual novel. The location art fills the screen, the player stands on the left, the `portrait` character stands on the right, and the text appears in a dialogue box underneath them.
- **Narration** shows in italics with no name.
- **Anything in "double quotes"** is spoken. It shows with the `speaker`'s name above the box, and that character is lit up while the other dims. Curly quotes “ ” work too.
- **A note in brackets at the very end** listing stat changes, like `(+5 affection with Nyx, +20 blood)`, shows as a red badge under the last line.
- Text is split into pages of about 190 characters at sentence ends, and the player taps to go on. Keep each screen to about **120 words** or fewer, and split longer moments into several scenes that lead into each other with `action`.
- Don't use single quotes for dialogue. They show as narration.

### Choice fields you can use
| Field | Example | What it does |
|---|---|---|
| `text` | `"Kiss her"` | Button label (required) |
| `action` | `"intimate_nyx_2"` | Go to another scene. **`"returnLocation"`** ends the scene and goes back to the game |
| `result` | `"Text..."` | Show this text with a Continue button, then go back to the game. Use this instead of `action` for a one-screen ending |
| `effect` | `{ blood: 20, energy: -10 }` | Change stats: `blood`, `energy`, `money`, `charm`, `strength`, `reputation`, `suspicion` |
| `affection` | `{ nyx: 3 }` | Change affection (0–100) |
| `setFlags` | `["nyx_bitten"]` | Story flags that stay set (`game.flags.nyx_bitten`) |
| `portrait` | `"nyx_happy"` | Picture shown with the `result` text |
| `require` | `{ blood: 30 }` | Locked (greyed out) unless met. Also `{ time: ["Night"] }`, `{ affection: { nyx: 90 } }`, `{ flags: ["nyxTurned"] }` |
| `time` | `1` | Action points it costs (the day has 4 time slots of 3 AP). Usually leave this out, because the hook already costs 1 AP |

**Every path must end** with `action: "returnLocation"` or a `result`. A scene with no way out traps the player.

Feeding during intimacy fits the game well. A choice with `effect: { blood: 25 }` counts as feeding, so it resets the hunger timer.

---

## 4. What you can read from `game`

Use these to change the text based on what has happened:

| Value | Meaning |
|---|---|
| `game.name` | The player's name |
| `game.time` | `"Morning"`, `"Afternoon"`, `"Evening"`, `"Night"` |
| `game.location` | `"home"`, `"college"`, `"schoolyard"`, `"graveyard"`, `"market"`, `"friendshouse"` |
| `game.blood` | 0–100. Low means the player is hungry |
| `game.relationships.<id>.affection` | 0–100 |
| `game.flags.<flag>` | Story flags, listed below |
| `this.random([...])` | Pick a random line from a list. Good for variety on repeat visits |

Story flags worth reacting to:

| Flag | Meaning |
|---|---|
| `vesperaTurned` / `vesperaHuman` | Vespera chose to become a vampire, or to stay human. Either may be unset if the player went straight to the kiss |
| `vesperaTurnIdea` | The player suggested Malrik could turn her |
| `sableKnows` | Sable knows the player is a vampire. Before this she has only suspected |
| `nyxTurned` / `nyxHuman` / `nyxPromise` | Nyx was turned, stayed human, or was promised "ask again in a year" |
| `nyxSaved` | The player rescued Nyx from a stranger in the graveyard |
| `harrowKnows` | Harrow knows what the player is |
| `harrowPartner` | Harrow and the player work together |
| `endingJustice` / `endingPredator` / `endingThrone` | How the Kell murder case ended. Throne means Harrow is dead |
| `romance_<id>` | Set when the romance ending was picked (the hook itself) |

A vampire has no blood to give. If `vesperaTurned` or `nyxTurned` is set, that character can't be fed from. They can bite the player instead.

---

## 5. Characters and portraits

The player character is a young man, pale, dark hair and red eyes. Portrait keys: `protagonist`, `protagonist_happy`, `protagonist_sad`, `protagonist_angry`, `protagonist_annoyed`, `protagonist_laughing`, `protagonist_crying`. Use `side: "left"` for these.

**Vespera** (`vespera`). Your **stepmother**, human, early 40s. Warm, gentle, lonely. Married to Malrik, the player's father, and knows what the family are. She has let them feed from her wrist for years, and her storyline is about growing old among people who never age. She's tender, a little guilty and hungry for being seen.
Portraits: `stepmom`, `stepmom_happy`, `stepmom_sad`, `stepmom_crying`, `stepmom_angry`, `stepmom_annoyed`, `stepmom_laughing`.

**Sable** (`sable`). Vespera's daughter, so your **stepsister**. 22, a student at Bloodville College. Sharp, sarcastic and guarded, and keeps lists. In her storyline she slowly works out what you are, you protect her, and she confesses on the college roof. She covers feelings with jokes, then turns suddenly, fiercely honest.
Portraits: `sable`, `sable_happy`, `sable_sad`, `sable_crying`, `sable_angry`, `sable_annoyed`, `sable_laughing`.

**Nyx** (`nyx`). Vespera's younger daughter, also your **stepsister**. 20, goth, an artist with violet eyes who sketches you constantly. She wants to be turned. She's intense, romantic and morbid, and craves the bite itself.
Portraits: `nyx`, `nyx_happy`, `nyx_sad`, `nyx_crying`, `nyx_angry`, `nyx_annoyed`, `nyx_laughing`.

**Detective Harrow** (`harrow`). Late 40s, rumpled coat, tired eyes, a dry sense of humour. Divorced, with a grown daughter who doesn't call. He spent 30 years hunting vampires and fell for one. He's gruff, surprised by his own feelings, and gentle underneath.
Portraits: `harrow`, `harrow_angry`, `harrow_sad`.

Other portraits you might use: `dad` (Malrik), `ren` and `ren_sad` (a friend), `townsfolk`.

**Tone:** gothic, sensual and dark, with blood, cold skin against warm, heartbeats and hunger. Keep each character's voice consistent with the storyline scenes in `js/storylines.js`. Read those first.

---

## 6. A skeleton to start from

This is a placeholder showing the structure only. Replace the bracketed text.

```js
  intimate_sable(game) {
    const firstTime = !game.flags.sable_intimate_done;
    return {
      speaker: "Sable",
      portrait: "sable_happy",
      noSystem: true,
      text: firstTime
        ? "[First time: picks up from the kiss on the college roof.] \"[Sable's line]\""
        : this.random([
            "[A later night, variation 1.]",
            "[A later night, variation 2.]"
          ]),
      choices: [
        { text: "[Option A]", action: "intimate_sable_2" },
        { text: "[Option B]", action: "intimate_sable_2" },
        { text: "Stop here", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },

  intimate_sable_2(game) {
    return {
      speaker: "Sable",
      portrait: "sable",
      noSystem: true,
      text: "[Next screen.]",
      choices: [
        {
          text: "[Feed from her, with her consent]",
          effect: { blood: 25 },
          affection: { sable: 2 },
          setFlags: ["sable_intimate_done"],
          result: "[Afterwards.] (+25 blood, +2 affection with Sable)",
          portrait: "sable_happy"
        },
        { text: "[Hold her afterwards]", setFlags: ["sable_intimate_done"], action: "returnLocation" }
      ]
    };
  },
```

The existing `startIntimate` scene in `es.js` is an older generic placeholder. Its follow-up scenes (`kissDeep`, `wallPush` and so on) aren't in the repository. You can replace it, or rewrite it as a shared scene the four hooks lead into.

---

## 7. Checking your work

1. Open `index.html` in a browser. It needs no build step and no server.
2. In the browser console, jump straight to a scene to test it:
   ```js
   game.location = "college"; game.time = "Night"; runScene("intimate_sable");
   ```
3. To play into a hook normally, set up the storyline's last step and open the character's menu:
   ```js
   game.relationships.sable.affection = 85;
   game.arcs.sable = { step: 3, lastDay: 0 };
   game.location = "college"; game.time = "Evening"; runScene("person:sable");
   ```
   Then pick **★ Up on the roof with Sable** and **Close the distance between you**.
4. Check that every path gets back to the game and that the console shows no errors. A scene name that doesn't exist shows "[This scene … hasn't been written yet.]".
