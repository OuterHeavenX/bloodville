// es.js - Explicit sexual scenes and attraction-driven content
// All characters are adults. Hardcore content. Randomized dialogue + 6 options.

const Explicit = {
  random(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  // Returns a scene's data, or null if there is no scene with that name.
  getScene(name, game) {
    if (!name || name === "random" || name.startsWith("get")) return null;
    const scene = this[name];
    return typeof scene === "function" ? scene.call(this, game) : null;
  },

  startIntimate(game, character) {
    return {
      speaker: "Her",
      text: "The moment shifts.",
      choices: [
        { text: "Kiss her hard", action: "kissDeep" },
        { text: "Push her against the wall", action: "wallPush" },
        { text: "Tell her what you want", action: "demand" },
        { text: "Go slow and tease", action: "tease" },
        { text: "Bite and feed while fucking", action: "feedAndFuck" },
        { text: "Stop", action: "stop" }
      ]
    };
  }
  // Full version with wallPush, sheTakesControl, bendOver, cumInside, neckBite, talkAfter, stop and more is local
};

window.Explicit = Explicit;
