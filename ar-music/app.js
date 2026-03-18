/**
 * Doll Remix — AR Music App
 * MindAR detects doll markers → Tone.js layers music loops
 *
 * HOW IT WORKS
 * ─────────────
 * 1. User taps "TAP TO BEGIN" → unlocks browser audio context
 * 2. A-Frame + MindAR starts the camera
 * 3. Each <a-entity mindar-image-target="targetIndex: N"> fires
 *    "targetFound" / "targetLost" events when its marker appears/disappears
 * 4. We map each index to a Tone.js Player (a looping audio player)
 * 5. All players share one master transport so they stay in sync
 */

// ── Config ──────────────────────────────────────────────────────────────────

const BPM = 90;

// One entry per doll. Must match the targetIndex in index.html.
// audioId = the <audio> element id in <a-assets>
const DOLLS = [
  { index: 0, name: "KICK",   audioId: "loop-0", color: "#FF6B6B" },
  { index: 1, name: "HI-HAT", audioId: "loop-1", color: "#FFD93D" },
  { index: 2, name: "BASS",   audioId: "loop-2", color: "#6BCB77" },
  { index: 3, name: "CHORDS", audioId: "loop-3", color: "#4D96FF" },
  { index: 4, name: "MELODY", audioId: "loop-4", color: "#C77DFF" },
  { index: 5, name: "FX",     audioId: "loop-5", color: "#FF9F1C" },
];

// ── State ────────────────────────────────────────────────────────────────────

let started = false;
const players = {};       // index → Tone.Player
const active  = new Set(); // indices currently detected

// ── Tone.js setup ────────────────────────────────────────────────────────────

Tone.getTransport().bpm.value = BPM;

/**
 * Build a Tone.Player for each doll that reads from the <audio> element
 * already loaded by A-Frame. Using MediaElementSource avoids double-loading.
 * Each player feeds into a Tone.Volume node for smooth fade-in/out.
 */
function buildPlayers() {
  DOLLS.forEach(({ index, audioId }) => {
    const el = document.getElementById(audioId);
    if (!el) return;

    // Wrap the existing <audio> element so Tone can control it
    const source = new Tone.Player({
      url: el.src,
      loop: true,
      autostart: false,
    }).toDestination();

    // Volume node for smooth mute/unmute (avoids clicks)
    const vol = new Tone.Volume(-Infinity).toDestination();
    source.connect(vol);

    players[index] = { player: source, vol };
  });
}

// ── Audio start/stop helpers ─────────────────────────────────────────────────

function startLoop(index) {
  if (!players[index]) return;
  const { player, vol } = players[index];

  if (player.state !== "started") {
    // Quantize start to next bar so all loops align
    player.sync().start(0);
    if (!Tone.getTransport().state === "started") {
      Tone.getTransport().start();
    }
  }
  // Fade in over 0.3 s
  vol.volume.rampTo(0, 0.3);
}

function stopLoop(index) {
  if (!players[index]) return;
  const { vol } = players[index];
  // Fade out over 0.5 s
  vol.volume.rampTo(-Infinity, 0.5);
}

// ── UI helpers ───────────────────────────────────────────────────────────────

function setCardActive(index, isActive) {
  const card = document.getElementById(`card-${index}`);
  if (!card) return;

  if (isActive) {
    card.classList.add("active");
    card.querySelector(".loop-fill").style.background = DOLLS[index].color;
  } else {
    card.classList.remove("active");
    card.querySelector(".loop-fill").style.background = "";
  }
}

function updateStatus() {
  const el = document.getElementById("status");
  if (active.size === 0) {
    el.textContent = "Point camera at a doll to start";
  } else if (active.size === 1) {
    const name = DOLLS[active.values().next().value]?.name ?? "";
    el.textContent = `${name} is playing`;
  } else {
    const names = [...active].map(i => DOLLS[i]?.name).join(" + ");
    el.textContent = `${names}`;
  }
}

// ── MindAR event wiring ───────────────────────────────────────────────────────

function wireAREvents() {
  const scene = document.querySelector("a-scene");

  DOLLS.forEach(({ index }) => {
    // A-Frame queries for the mindar-image-target entity by attribute
    const selector = `[mindar-image-target="targetIndex: ${index}"]`;
    const entity = scene.querySelector(selector);
    if (!entity) return;

    entity.addEventListener("targetFound", () => {
      if (!started) return; // guard: audio not unlocked yet
      active.add(index);
      startLoop(index);
      setCardActive(index, true);
      updateStatus();

      // Ensure transport is running
      if (Tone.getTransport().state !== "started") {
        Tone.getTransport().start();
      }
    });

    entity.addEventListener("targetLost", () => {
      active.delete(index);
      stopLoop(index);
      setCardActive(index, false);
      updateStatus();
    });
  });
}

// ── Start button ──────────────────────────────────────────────────────────────

document.getElementById("start-btn").addEventListener("click", async () => {
  // Must resume AudioContext on user gesture (browser requirement)
  await Tone.start();
  Tone.getTransport().bpm.value = BPM;

  buildPlayers();
  wireAREvents();

  started = true;

  // Hide start screen, reveal AR
  document.getElementById("start-screen").style.display = "none";
  updateStatus();
});

// ── Beat visualizer (pulses the BPM display) ─────────────────────────────────

Tone.getTransport().scheduleRepeat(() => {
  const bpmEl = document.getElementById("bpm-display");
  bpmEl.classList.add("beat");
  setTimeout(() => bpmEl.classList.remove("beat"), 100);
}, "4n"); // every quarter note
