let audio;
let songs = [];
let currentIndex = 0;

async function loadSongs() {
  let A = await fetch("http://127.0.0.1:5500/Assets/Songs/");
  let response = await A.text();


  let parser = new DOMParser();
  let doc = parser.parseFromString(response, "text/html");
  let links = [...doc.querySelectorAll("a")];

  songs = links
    .map(link => link.getAttribute("href"))
    .filter(name => name && name.endsWith(".mp3"))
    .map(name => decodeURIComponent(name.split("/").pop())); // only filename

  console.table(songs);

  renderCards();
}

function renderCards() {
  const container = document.querySelector(".CardContainer");
  container.innerHTML = ""; // clear old

  songs.forEach((song, index) => {
    // --- Card for right side ---
    let card = document.createElement("div");
    card.className = "card";

    card.innerHTML = `
      <div class="card-image">
        <img src="https://i.scdn.co/image/ab67616d00001e0225fa2d19b2363a9520a34409" alt="${song}">
        <button class="play-btn" data-index="${index}">
          <i class="fa-solid fa-play"></i>
        </button>
      </div>
      <div class="card-info">
        <h3>${song.replaceAll("%20", " ")}</h3>
        <p>Unknown Artist</p>
      </div>
    `;

    container.appendChild(card);
  });

  // --- Library list for left side ---
  const library = document.querySelector(".your-library");

  // Remove clearing library.innerHTML, instead use a song-list container
  let songList = document.querySelector(".song-list");
  if (!songList) {
    songList = document.createElement("div");
    songList.className = "song-list";
    library.appendChild(songList);
  }
  songList.innerHTML = "<h3 style='margin:10px 0;'>All Songs</h3>";

  let ul = document.createElement("ul");
  ul.style.listStyle = "none";
  ul.style.padding = "0";

  // Fill in songs
  songs.forEach((song, index) => {
    let cleanName = decodeURIComponent(song.split("/").pop());
    let li = document.createElement("li");
    li.textContent = cleanName;
    li.style.cursor = "pointer";
    li.style.margin = "8px 0";
    li.addEventListener("click", () => playSong(index));
    ul.appendChild(li);
  });

  songList.appendChild(ul);

  // --- Attach play button events for cards ---
  document.querySelectorAll(".play-btn").forEach(btn => {
    btn.addEventListener("click", e => {
      let index = e.currentTarget.dataset.index;
      playSong(index);
    });
  });
}

function playSong(index) {
  currentIndex = parseInt(index);

  if (audio) {
    audio.pause();
  }

  audio = new Audio("http://127.0.0.1:5500/Assets/Songs/" + songs[currentIndex]);
  audio.play().then(() => {
    console.log("Playing:", songs[currentIndex]);
  }).catch(err => {
    console.warn("Autoplay blocked. Click play to start.");
  });

  
  document.querySelector(".track-info img").src =
    "https://i.scdn.co/image/ab67616d00004851126d0517392009b87083f2de";
  document.querySelector(".track-info span").textContent =
    "Now Playing: " + songs[currentIndex].replaceAll("%20", " ");
}

// Playbar controls
document.addEventListener("DOMContentLoaded", () => {
  loadSongs();

  // Play/Pause
  document.querySelector(".songbuttons .fa-play").addEventListener("click", () => {
    if (audio) {
      if (audio.paused) {
        audio.play();
        document.querySelector(".songbuttons .fa-play").className = "fa-solid fa-pause";
      } else {
        audio.pause();
        document.querySelector(".songbuttons .fa-pause").className = "fa-solid fa-play";
      }
    }
  });

  // Next
  document.querySelector(".songbuttons .fa-forward").addEventListener("click", () => {
    if (songs.length > 0) {
      playSong((currentIndex + 1) % songs.length);
    }
  });

  // Previous
  document.querySelector(".songbuttons .fa-backward").addEventListener("click", () => {
    if (songs.length > 0) {
      playSong((currentIndex - 1 + songs.length) % songs.length);
    }
  });
});
const playBtn = document.querySelector(".songbuttons i:nth-child(2)");

playBtn.addEventListener("click", () => {
  if (audio) {
    if (audio.paused) {
      audio.play();
      playBtn.classList.remove("fa-play");
      playBtn.classList.add("fa-pause");
    } else {
      audio.pause();
      playBtn.classList.remove("fa-pause");
      playBtn.classList.add("fa-play");
    }
  }
});

