// story.js - All dialogue, scenes, and branching combinations
// Designed for high variety: random lines + 6 options per interaction

const Story = {
  random(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  homeMorning(game) {
    const texts = [
      `You wake to gray light filtering through the curtains. Blood sits at ${game.blood}. The house is already stirring.`,
      `Another cloudy morning in Bloodville. Your body aches for real blood. Energy: ${game.energy}.`,
      `The ceiling stares back. Three days without feeding and the hunger starts to burn. Today feels heavy.`,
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
  },

  downstairs(game) {
    const texts = [
      `The kitchen smells of coffee and old tension. Vespera looks up as you enter.`,
      `Malrik is at the table, newspaper in hand. He doesn’t glance up.`,
      `Sable is already dressed and heading for the door. She barely acknowledges you.`,
      `Nyx sits quietly by the window, violet eyes distant.`,
      `The house feels smaller this morning. Everyone is moving around you.`,
      `Vespera offers a small, careful smile. “Morning, ${game.name}.”`
    ];
    return {
      speaker: "Vespera",
      text: this.random(texts),
      portrait: Math.random() > 0.5 ? "stepmom" : "stepmom_happy",
      side: "right",
      bg: "#2a1a1a",
      choices: [
        { text: "Talk to Vespera", action: "talkVespera" },
        { text: "Speak with Malrik", action: "talkMalrik" },
        { text: "Try talking to Sable", action: "talkSable" },
        { text: "Approach Nyx", action: "talkNyx" },
        { text: "Grab coffee and leave", action: "leaveHome" },
        { text: "Open map", action: "openMap" }
      ]
    };
  }
  // Additional scenes (talkVespera, talkMalrik, college, market, graveyard, etc.) are in the full local file
};

window.Story = Story;
