// game.js - Core engine, UI, state, map, and scene runner

const game = {
  name: "",
  day: 1,
  time: "Morning",
  blood: 40,
  energy: 60,
  money: 120,
  charm: 10,
  strength: 12,
  reputation: 5,
  actionPoints: 3,
  bloodDays: 0,
  location: "home",
  lastScene: "homeMorning"
};

const portraits = {
  protagonist: "imagine_images/909d874f-6431-4f3c-a1f3-cffb1dced47a.jpg",
  protagonist_sad: "imagine_images/ca652c38-00bf-425b-b29c-7ff9332be825.jpg",
  protagonist_crying: "imagine_images/d164b162-5f1e-4919-b339-cb9df7419f2e.jpg",
  protagonist_laughing: "imagine_images/e113bbf0-1a92-443a-8103-304ea73d4ec7.jpg",
  protagonist_happy: "imagine_images/f629b1ee-68a4-4ad1-bf58-26952cc9c29c.jpg",
  protagonist_angry: "imagine_images/cc17fe39-140e-4cf9-8fa0-0093d045d553.jpg",
  protagonist_annoyed: "imagine_images/784b09d7-98ad-4821-90ed-b7f78b5960dd.jpg",
  stepmom: "imagine_images/6e290cbf-2eb4-4169-a8d0-684b29d2586c.jpg",
  stepmom_happy: "imagine_images/e001c247-18b1-404b-902e-6e7225089843.jpg",
  stepmom_sad: "imagine_images/74ea5d22-27a2-48c6-b660-a52c51a2e637.jpg",
  dad: "imagine_images/bf27d2bd-2a00-4013-8557-b7992f95e666.jpg",
  dad_angry: "imagine_images/e416261d-aee3-4258-944b-15d9d4c76ce7.jpg",
  dad_annoyed: "imagine_images/ce152dd7-1e19-4e43-81b6-9cceccddde6d.jpg",
  sable: "imagine_images/36d9699d-9dd2-427c-95cb-2e49033d64a8.jpg",
  sable_annoyed: "imagine_images/959bdaa6-8263-40a4-8290-6cc7fade9019.jpg",
  nyx: "imagine_images/698bb57c-f277-4e85-82ad-36bf4979cca1.jpg",
  nyx_happy: "imagine_images/9dad643c-bc85-45d3-800d-b86dff0b33a9.jpg"
};

const locations = {
  home: { name: "Home", bg: "#1a0f0f", scene: "homeMorning" },
  college: { name: "Bloodville College", bg: "#0f1a2a", scene: "college" },
  schoolyard: { name: "School Yard", bg: "#1a2a1a", scene: "schoolyard" },
  graveyard: { name: "Graveyard", bg: "#0a0a12", scene: "graveyard" },
  market: { name: "Dark Market", bg: "#2a1a0a", scene: "market" },
  friendshouse: { name: "Friend's House", bg: "#1a1a2a", scene: "friendshouse" }
};

function saveGame() {
  localStorage.setItem("bloodville_save", JSON.stringify(game));
}

function loadGame() {
  const data = localStorage.getItem("bloodville_save");
  if (data) Object.assign(game, JSON.parse(data));
}

function showScene(bg = "#111") {
  const scene = document.getElementById("scene");
  scene.style.background = bg;
  scene.innerHTML = "";
}

function showPortrait(key, side = "right") {
  if (!portraits[key]) return;
  const img = document.createElement("img");
  img.src = portraits[key];
  img.className = "character-portrait";
  img.style[side] = "5%";
  document.getElementById("scene").appendChild(img);
}

function dialogue(speaker, text, choices) {
  document.getElementById("speaker").textContent = speaker || "";
  document.getElementById("text").textContent = text;
  const box = document.getElementById("choices");
  box.innerHTML = "";
  if (!choices) return;
  choices.slice(0, 6).forEach(c => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.textContent = c.text;
    btn.onclick = () => handleChoice(c);
    box.appendChild(btn);
  });
}

function handleChoice(choice) {
  if (choice.effect) {
    Object.keys(choice.effect).forEach(stat => {
      if (game[stat] !== undefined) {
        game[stat] = Math.max(0, Math.min(100, game[stat] + choice.effect[stat]));
      }
    });
  }
  if (choice.action) {
    if (choice.action.startsWith("travel_")) {
      const loc = choice.action.replace("travel_", "");
      travelTo(loc);
    } else if (choice.action === "openMap") {
      openMap();
    } else if (choice.action === "openStats") {
      openStats();
    } else if (choice.action === "returnCurrent") {
      runScene(game.lastScene);
    } else if (window.Explicit && window.Explicit[choice.action]) {
      const data = window.Explicit.getScene(choice.action, game);
      if (data) {
        showScene(data.bg || "#1a0a0a");
        if (data.portrait) showPortrait(data.portrait, data.side || "right");
        dialogue(data.speaker, data.text, data.choices);
        return;
      }
    } else if (window.Story[choice.action]) {
      runScene(choice.action);
    } else {
      runScene(game.lastScene);
    }
  }
  saveGame();
  updateHUD();
}

function runScene(sceneName) {
  game.lastScene = sceneName;
  const data = window.Story.getScene(sceneName, game);
  if (!data) return;
  showScene(data.bg || locations[game.location]?.bg || "#111");
  if (data.portrait) showPortrait(data.portrait, data.side || "right");
  dialogue(data.speaker, data.text, data.choices);
  updateHUD();
}

function updateHUD() {
  const locName = locations[game.location]?.name || game.location;
  document.getElementById("time").textContent = `Day ${game.day} · ${game.time} · ${locName}`;
}

function updateStatsPanel() {
  document.getElementById("stats-content").innerHTML = `
    <p><b>Blood</b></p><div class="stat-bar"><div class="stat-fill" style="width:${game.blood}%"></div></div>
    <p><b>Energy</b></p><div class="stat-bar"><div class="stat-fill" style="width:${game.energy}%"></div></div>
    <p><b>Money:</b> $${game.money}</p>
    <p><b>Charm:</b> ${game.charm}</p>
    <p><b>Strength:</b> ${game.strength}</p>
    <p><b>Reputation:</b> ${game.reputation}</p>
    <p><b>Action Points:</b> ${game.actionPoints}</p>
    <p style="color:#ff4d4d;"><b>Days without blood:</b> ${game.bloodDays}/3</p>
  `;
}

function openStats() {
  updateStatsPanel();
  document.getElementById("status-panel").style.display = "flex";
}

function closePanel(id) {
  document.getElementById(id).style.display = "none";
}

function openMap() {
  const container = document.getElementById("map-locations");
  container.innerHTML = "";
  Object.keys(locations).forEach(key => {
    const loc = locations[key];
    const btn = document.createElement("button");
    btn.className = "map-loc";
    btn.textContent = loc.name;
    btn.onclick = () => travelTo(key);
    container.appendChild(btn);
  });
  document.getElementById("map-panel").style.display = "flex";
}

function travelTo(locKey) {
  if (!locations[locKey]) return;
  game.location = locKey;
  game.energy = Math.max(0, game.energy - 5);
  closePanel("map-panel");
  const scene = locations[locKey].scene;
  runScene(scene);
  saveGame();
}

function buyBlood() {
  if (game.money >= 50) {
    game.money -= 50;
    game.blood = Math.min(100, game.blood + 30);
    game.bloodDays = 0;
    dialogue("", "You drink the synthetic blood. The hunger eases.", [
      { text: "Continue", action: "returnCurrent" }
    ]);
  } else {
    dialogue("", "Not enough money.", [{ text: "Back", action: "returnCurrent" }]);
  }
  saveGame();
}

document.getElementById("stats-btn").onclick = openStats;
document.getElementById("phone-btn").onclick = () => runScene("checkPhone");
document.getElementById("map-btn").onclick = openMap;
document.getElementById("menu-btn").onclick = () => {
  if (confirm("Save and return to title?")) {
    saveGame();
    location.reload();
  }
};

document.getElementById("start-btn").onclick = () => {
  const name = document.getElementById("name-input").value.trim() || "Kael";
  game.name = name;
  document.getElementById("name-entry").style.display = "none";
  saveGame();
  runScene("homeMorning");
};

loadGame();
if (game.name) {
  document.getElementById("name-entry").style.display = "none";
  runScene(game.lastScene || "homeMorning");
}

window.buyBlood = buyBlood;
window.openMap = openMap;
window.openStats = openStats;
