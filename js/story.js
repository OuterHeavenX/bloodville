// story.js - All dialogue, scenes, and branching combinations
// Designed for high variety: random lines + 6 options per interaction

const Story = {
  random(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  // Returns a scene's data, or null if there is no scene with that name.
  // Helpers (random, getScene, get...) are not scenes.
  getScene(name, game) {
    if (!name || name === "random" || name.startsWith("get")) return null;
    const scene = this[name];
    return typeof scene === "function" ? scene.call(this, game) : null;
  },

  homeMorning(game) {
    const texts = [
      `You wake to gray light filtering through the curtains. Blood sits at ${game.blood}. The house is already stirring.`,
      `Another cloudy morning in Bloodville. Your body aches for real blood. Energy: ${game.energy}.`,
      game.bloodDays > 0
        ? `The ceiling stares back. ${game.bloodDays} day${game.bloodDays > 1 ? "s" : ""} without feeding and the hunger starts to burn. Today feels heavy.`
        : `The ceiling stares back. You fed recently, and for once the hunger is quiet.`,
      `Vespera’s voice drifts from downstairs. Malrik is already awake. You feel the weight of the day.`,
      `Phone buzzes once then goes silent. Outside, the sky is the color of old bruises.`,
      `You sit up slowly. The need to feed is a constant low pulse under your ribs.`
    ];
    return {
      speaker: "",
      text: this.random(texts),
      portrait: "protagonist",
      side: "left",
      bg: "#1a0f0f",
      choices: this.getHomeChoices(game)
    };
  },

  getHomeChoices(game) {
    return [
      { text: "Go downstairs", action: "downstairs" },
      { text: "Check your phone", action: "checkPhone" },
      { text: "Open the map", action: "openMap" },
      { text: "Rest a little longer", action: "rest" },
      { text: "Look out the window", action: "window" },
      { text: "Think about the night college", action: "thinkCollege" }
    ];
  }
  // Full expanded version with thinkCollege, thinkBlood, classStart, talkStudent, studentFlirt, noticeBoard, startJob and more is in the local file
};

window.Story = Story;
