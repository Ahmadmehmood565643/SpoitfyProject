let audio;
let songs = [];
let currentIndex = 0;

// Point this at your songs dir (yours already was like this)
const BASE_URL = "http://127.0.0.1:5500/Assets/Songs/";

// Default placeholder (used until real art loads or if none found)
const DEFAULT_COVER =
  "https://i.scdn.co/image/ab67616d00001e0225fa2d19b2363a9520a34409";

// Cache artwork objectURLs so we don't parse twice
const artworkCache = new Map(); // key: filename, val: objectURL|null

/* ---------- ID3 cover art reader ---------- */
async function getArtworkForSong(fileName) {
  if (artworkCache.has(fileName)) return artworkCache.get(fileName);

  return new Promise((resolve) => {
    if (!window.jsmediatags) {
      artworkCache.set(fileName, null);
      return resolve(null);
    }

    const url = BASE_URL + encodeURIComponent(fileName);

    // jsmediatags can read remote URLs (same origin recommended)
    window.jsmediatags.read(url, {
      onSuccess: ({ tags }) => {
        const pic = tags && tags.picture;
        if (pic && pic.data && pic.format) {
          const u8 = new Uint8Array(pic.data);
          const blob = new Blob([u8], { type: pic.format || "image/jpeg" });
          const objectUrl = URL.createObjectURL(blob);
          artworkCache.set(fileName, objectUrl);
          resolve(objectUrl);
        } else {
          artworkCache.set(fileName, null);
          resolve(null);
        }
      },
      onError: () => {
        artworkCache.set(fileName, null);
        resolve(null);
      },
    });
  });
}

/* ---------- Fetch list of songs from directory ---------- */
async function loadSongs() {
  const res = await fetch(BASE_URL);
  const html = await res.text();
  const doc = new DOMParser().parseFromString(html, "text/html");
  const links = [...doc.querySelectorAll("a")];   // <-- correct

  songs = links
    .map((a) => a.getAttribute("href"))
    .filter((h) => h && h.endsWith(".mp3"))
    .map((h) => decodeURIComponent(h.split("/").pop()));

  renderCards();
  if (songs.length) playSong(0, false); // preload first title
}

/* ---------- Build cards (right) + library list (left) ---------- */
function renderCards() {
  // Right side cards
  const container = document.querySelector(".CardContainer");
  container.innerHTML = "";
  songs.forEach((song, index) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-image">
        <img alt="${song}" src="${DEFAULT_COVER}">
        <button class="play-btn" data-index="${index}">
          <i class="fa-solid fa-play"></i>
        </button>
      </div>
      <div class="card-info">
        <h3>${song}</h3>
        <p>Unknown Artist</p>
      </div>`;

    // Try to load embedded cover; update the image when ready
    const img = card.querySelector("img");
    getArtworkForSong(song).then((src) => {
      if (src) img.src = src;
    });

    container.appendChild(card);
  });

  // Left side list (kept from your version, shortened here)
  let songList = document.querySelector(".song-list");
  if (!songList) {
    const library = document.querySelector(".your-library");
    songList = document.createElement("div");
    songList.className = "song-list";
    library.appendChild(songList);
  }
  songList.innerHTML = `<h3>All Songs</h3><ul class="songs-ul"></ul>`;
  const ul = songList.querySelector(".songs-ul");

  songs.forEach((song, index) => {
    const li = document.createElement("li");
    li.className = "song-item";
    li.innerHTML = `
      <div class="song-row" style="display:flex;align-items:center;">
        <div class="song-left">
          <span class="song-name" title="${song}">${song}</span>
        </div>
        <div class="song-right">
          <button class="play-now" data-index="${index}" aria-label="Play ${song}">
            <span class="label">Play</span>
          </button>
        </div>
      </div>`;

    // row click = play (ignore clicks on the button itself)
    li.addEventListener("click", (e) => {
      if (e.target.closest(".play-now")) return;
      playSong(index);
    });

    // the only visible control
    li.querySelector(".play-now").addEventListener("click", (e) => {
      e.stopPropagation();
      playSong(index);
    });

    ul.appendChild(li);
  });

  // Card play buttons
  document.querySelectorAll(".play-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      playSong(Number(e.currentTarget.dataset.index));
    });
  });

  document.addEventListener("click", closeAllMenus);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllMenus();
  });

  updateActiveSong();
}

function closeAllMenus() {
  document.querySelectorAll(".song-item.menu-open").forEach((li) => {
    li.classList.remove("menu-open");
    const btn = li.querySelector(".item-menu");
    if (btn) btn.setAttribute("aria-expanded", "false");
  });
}

/* ---------- Core player ---------- */
function playSong(index, shouldPlay = true) {
  currentIndex = Number(index);
  if (audio) audio.pause();

  audio = new Audio(BASE_URL + encodeURIComponent(songs[currentIndex]));
  if (shouldPlay) {
    audio.play().catch(() => { });
    const mainPlay = document.querySelector(".songbuttons i:nth-child(2)");
    if (mainPlay) mainPlay.className = "fa-solid fa-pause";
  }

  // Update Now Playing text
  const trackText = document.querySelector(".track-info span");
  if (trackText) trackText.textContent = "Now Playing: " + songs[currentIndex];

  // Update Now Playing image to real cover if available
  const trackImg = document.querySelector(".track-info img");
  if (trackImg) {
    const cached = artworkCache.get(songs[currentIndex]);
    if (cached) trackImg.src = cached;
    else {
      trackImg.src = DEFAULT_COVER;
      getArtworkForSong(songs[currentIndex]).then((src) => {
        if (src) trackImg.src = src;
      });
    }
  }

  audio.onended = () => playSong((currentIndex + 1) % songs.length);
  updateActiveSong();
}

function updateActiveSong() {
  document.querySelectorAll(".song-item").forEach((li, i) => {
    const isActive = i === currentIndex && audio && !audio.paused;
    li.classList.toggle("active", isActive);
    const btn = li.querySelector(".play-now .label");
    if (btn) btn.textContent = isActive ? "Pause" : "Play";
  });
}

/* ---------- Bind controls ---------- */
document.addEventListener("DOMContentLoaded", () => {
  loadSongs();

  const mainPlay = document.querySelector(".songbuttons i:nth-child(2)");
  const nextBtn = document.querySelector(".songbuttons .fa-forward");
  const prevBtn = document.querySelector(".songbuttons .fa-backward");

  mainPlay.addEventListener("click", () => {
    if (!audio) return;
    if (audio.paused) {
      audio.play();
      mainPlay.className = "fa-solid fa-pause";
    } else {
      audio.pause();
      mainPlay.className = "fa-solid fa-play";
    }
    updateActiveSong();
  });

  nextBtn.addEventListener("click", () => {
    if (songs.length) playSong((currentIndex + 1) % songs.length);
  });
  prevBtn.addEventListener("click", () => {
    if (songs.length)
      playSong((currentIndex - 1 + songs.length) % songs.length);
  });
});
