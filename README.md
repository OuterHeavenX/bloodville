# bloodville
Bloodville - Adult dark fantasy visual novel / life sim. HTML5 mobile-ready vampire game.

## Writing content

- `js/story.js` and `js/es.js`: main story and intimate scenes. A scene here replaces one of the same name in the files below.
- `js/scenes.js`: location scenes and the Kell murder case.
- `js/storylines.js`: each character's personal storyline.
- `js/houses.js`: the eleven houses on the town map, each with a resident, scenes by time of day, and its own feeding, work or training. Each uses `backgrounds/friendshouse.jpg` until it gets its own picture (`backgrounds/<key>.jpg`).
- `js/life.js`: the endless everyday layer: calendar (weekdays, seasons, moon, holidays), daily wants and Resolve, levelled perks, career ranks, home upgrades, and affection that fades if you ignore people.
- `js/townsfolk.js`: ordinary people who come and go each season, made from twelve roles and random names. Friends (affection 60+) stay.
- `js/chapter2.js`: Chapter 2, The Vane Claim (starts a few days after the Kell case closes). Isolde's portrait goes in `imagine_images/isolde.jpg` (and a cut-out in `sprites/isolde.webp`); until then she speaks with an empty stage.
- `js/world.js`: feeding, jobs, characters, reputation and random events, plus the new-player tips (HINTS) and phone texts (MESSAGES).
- `js/systems.js`: settings, history log, save slots, auto-play, synthesised sound, tips and phone messages. No story text here.
- `imagine_images/`: character portraits. `sprites/`: the same pictures cut out (WebP with transparency), used on the stage. A portrait without a sprite falls back to its picture, faded at the edges.
- `docs/INTIMATE_SCENES.md`: how to write the intimate scenes the storylines lead into.
