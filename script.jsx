const API_BASE = "https://pokeapi.co/api/v2/pokemon/";
const TEAM_MAX = 6;

const inputEl = document.getElementById("pokemonNameID");
const findBtn = document.getElementById("findBtn");
const statusEl = document.getElementById("status");

const pokeTitleEl = document.getElementById("pokeTitle");
const pokeImgEl = document.getElementById("pokeImg");

const pokeAudioEl = document.getElementById("pokeAudio");
const audioNoteEl = document.getElementById("audioNote");

const moveSelects = [
  document.getElementById("move1"),
  document.getElementById("move2"),
  document.getElementById("move3"),
  document.getElementById("move4"),
];

const addBtn = document.getElementById("addBtn");
const teamContainer = document.getElementById("teamContainer");

// ----- Simple state -----
let currentPokemon = null;
let team = [];

// ----- Simple cache (localStorage) -----
function getCache() {
  return JSON.parse(localStorage.getItem("pokeCache") || "{}");
}
function setCache(cache) {
  localStorage.setItem("pokeCache", JSON.stringify(cache));
}

// ----- Helpers -----
function setStatus(msg) {
  statusEl.textContent = msg;
}
function clearMoves() {
  for (const sel of moveSelects) {
    sel.innerHTML = `<option value="">-- Select a move --</option>`;
    sel.disabled = true;
  }
}
function fillMoves(moveNames) {
  for (const sel of moveSelects) {
    sel.innerHTML = `<option value="">-- Select a move --</option>`;
    for (const m of moveNames) {
      const opt = document.createElement("option");
      opt.value = m;
      opt.textContent = m;
      sel.appendChild(opt);
    }
    sel.disabled = false;
  }
}
function getSelectedMoves() {
  return moveSelects.map((s) => s.value).filter((v) => v);
}

// ----- Render team (simple) -----
function renderTeam() {
  if (team.length === 0) {
    teamContainer.textContent = "No team members yet.";
    return;
  }

  teamContainer.innerHTML = "";
  team.forEach((m, i) => {
    const div = document.createElement("div");
    div.style.border = "1px solid #ccc";
    div.style.padding = "10px";
    div.style.margin = "10px 0";

    div.innerHTML = `
      <strong>${m.name} (#${m.id})</strong><br>
      ${m.spriteUrl ? `<img src="${m.spriteUrl}" alt="${m.name}" width="80"><br>` : ""}
      Moves: ${m.moves.length ? m.moves.join(", ") : "(none)"}
    `;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remove";
    removeBtn.type = "button";
    removeBtn.onclick = () => {
      team.splice(i, 1);
      renderTeam();
      addBtn.disabled = !currentPokemon || team.length >= TEAM_MAX;
    };

    div.appendChild(document.createElement("br"));
    div.appendChild(removeBtn);
    teamContainer.appendChild(div);
  });
}

// ----- Main: fetch Pokémon -----
async function loadPokemon(query) {
  // 1) check cache first
  const cache = getCache();
  if (cache[query]) return { data: cache[query], fromCache: true };

  
  // 2) otherwise fetch
  const res = await fetch(API_BASE + encodeURIComponent(query));
  if (!res.ok) throw new Error("Pokémon not found");

  const data = await res.json();

  

  // 3) save to cache
  cache[query] = data;
  setCache(cache);

  return { data, fromCache: false };
}

// ----- Button click -----
findBtn.addEventListener("click", async () => {
  const query = (inputEl.value || "").trim().toLowerCase();
  if (!query) {
    setStatus("Enter a Pokémon name or ID.");
    return;
  }

  setStatus("Loading...");
  pokeTitleEl.textContent = "Loading...";
  pokeImgEl.style.display = "none";
  pokeImgEl.src = "";
  pokeAudioEl.style.display = "none";
  pokeAudioEl.src = "";
  audioNoteEl.textContent = "";
  clearMoves();
  addBtn.disabled = true;
  currentPokemon = null;

  try {
    const { data, fromCache } = await loadPokemon(query);

    const spriteUrl =
      data?.sprites?.other?.["official-artwork"]?.front_default ||
      data?.sprites?.front_default ||
      "";

    const cryUrl = data?.cries?.latest || data?.cries?.legacy || "";

    const moveNames = (data.moves || [])
      .map((x) => x?.move?.name)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    currentPokemon = {
      id: data.id,
      name: data.name,
      spriteUrl,
      cryUrl,
      movesList: moveNames,
    };

    // Update UI
    pokeTitleEl.textContent = `${data.name} (#${data.id})`;

    if (spriteUrl) {
      pokeImgEl.src = spriteUrl;
      pokeImgEl.alt = data.name;
      pokeImgEl.style.display = "inline";
    }

    if (cryUrl) {
      pokeAudioEl.src = cryUrl;
      pokeAudioEl.style.display = "inline";
      audioNoteEl.textContent = "";
    } else {
      audioNoteEl.textContent = "No cry audio available for this Pokémon.";
    }

    fillMoves(moveNames);

    addBtn.disabled = team.length >= TEAM_MAX;
    setStatus(fromCache ? "Loaded (cached)" : "Loaded");
  } catch (e) {
    setStatus(e.message || "Error");
    pokeTitleEl.textContent = "No Pokémon loaded";
  }
});

// ----- Add to team -----
addBtn.addEventListener("click", () => {
  if (!currentPokemon) return;
  if (team.length >= TEAM_MAX) {
    setStatus(`Team is full (max ${TEAM_MAX}).`);
    return;
  }

  team.push({
    id: currentPokemon.id,
    name: currentPokemon.name,
    spriteUrl: currentPokemon.spriteUrl,
    moves: getSelectedMoves(),
  });

  renderTeam();
  addBtn.disabled = team.length >= TEAM_MAX;
  setStatus(`${currentPokemon.name} added to team`);
});

// Initial
clearMoves();
renderTeam();
addBtn.disabled = true;
