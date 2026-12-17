
const API = "https://itunes.apple.com/search";

const audio = document.getElementById("audio");

let tracks = [];
let currentIndex = -1;
let favorites = JSON.parse(localStorage.getItem("vibeFavorites") || "[]");
let recent = JSON.parse(localStorage.getItem("vibeRecent") || "[]");

let isShuffle = false;
let isRepeat = false;
let currentPage = "home";
let searchTimer;

// ELEMENTS

const popularTracks = document.getElementById("popularTracks");
const searchResults = document.getElementById("searchResults");
const favoriteTracks = document.getElementById("favoriteTracks");
const recentTracks = document.getElementById("recentTracks");
const queueTracks = document.getElementById("queueTracks");

// API SEARCH

async function searchMusic(term, limit = 30) {
    const url = `${API}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}&country=US`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("API error");
        }

        const data = await response.json();

        return data.results.filter(song => song.previewUrl);

    } catch (error) {
        console.error(error);
        return [];
    }
}

// LOAD POPULAR MUSIC

async function loadPopular() {
    popularTracks.innerHTML = '<div class="loading">🎵 Loading music...</div>';

    const artists = [
        "The Weeknd",
        "Taylor Swift",
        "Drake",
        "Billie Eilish",
        "Eminem",
        "Dua Lipa"
    ];

    const results = await Promise.all(
        artists.map(artist => searchMusic(artist, 10))
    );

    const allSongs = results.flat();

    const uniqueSongs = [
        ...new Map(allSongs.map(song => [song.trackId, song])).values()
    ];

    tracks = uniqueSongs;

    renderTracks(tracks, popularTracks);
}

// RENDER TRACKS

function renderTracks(list, container) {
    container.innerHTML = "";

    if (!list.length) {
        container.innerHTML = '<div class="empty">😔 Musiqa topilmadi</div>';
        return;
    }

    list.forEach((song, index) => {
        const liked = favorites.some(item => item.trackId === song.trackId);

        const card = document.createElement("div");
        card.className = "music-card";

        card.innerHTML = `
            <div class="cover-wrap">
                <img src="${song.artworkUrl100?.replace("100x100", "400x400") || ""}"
                     alt="Album cover" loading="lazy">

                <button class="card-play">▶</button>
            </div>

            <h3 title="${escapeHTML(song.trackName)}">
                ${escapeHTML(song.trackName)}
            </h3>

            <p>${escapeHTML(song.artistName)}</p>

            <div class="card-bottom">
                <small>${escapeHTML(song.primaryGenreName || "Music")}</small>
                <button class="${liked ? "liked" : ""}" title="Favorite">
                    ${liked ? "♥" : "♡"}
                </button>
            </div>
        `;

        card.querySelector(".card-play").addEventListener("click", () => {
            playSong(song, list);
        });

        card.querySelector(".cover-wrap img").addEventListener("error", e => {
            e.target.src = "https://placehold.co/300x300/211536/ffffff?text=VIBE";
        });

        card.querySelector(".card-bottom button").addEventListener("click", () => {
            toggleFavorite(song);
            renderTracks(list, container);
        });

        container.appendChild(card);
    });
}

// HTML TEXT SECURITY

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// PLAY SONG

function playSong(song, list = tracks) {
    const sourceList = list.length ? list : tracks;

    tracks = sourceList;
    currentIndex = tracks.findIndex(item => item.trackId === song.trackId);

    if (currentIndex < 0) return;

    audio.pause();
    audio.src = song.previewUrl;

    document.getElementById("currentCover").src =
        song.artworkUrl100?.replace("100x100", "400x400") || "";

    document.getElementById("currentTitle").textContent = song.trackName;
    document.getElementById("currentArtist").textContent = song.artistName;

    updateLikeButton();

    recent = [
        song,
        ...recent.filter(item => item.trackId !== song.trackId)
    ].slice(0, 30);

    localStorage.setItem("vibeRecent", JSON.stringify(recent));

    renderTracks(recent, recentTracks);

    audio.play()
        .then(() => {
            document.getElementById("playBtn").textContent = "Ⅱ";
        })
        .catch(() => {
            document.getElementById("playBtn").textContent = "▶";
        });
}

// PLAY / PAUSE

document.getElementById("playBtn").addEventListener("click", () => {
    if (currentIndex === -1) {
        if (tracks.length) {
            playSong(tracks[0]);
        }
        return;
    }

    if (audio.paused) {
        audio.play()
            .then(() => {
                document.getElementById("playBtn").textContent = "Ⅱ";
            })
            .catch(console.error);
    } else {
        audio.pause();
        document.getElementById("playBtn").textContent = "▶";
    }
});

// NEXT SONG

function nextSong() {
    if (!tracks.length) return;

    if (isShuffle) {
        currentIndex = Math.floor(Math.random() * tracks.length);
    } else {
        currentIndex++;

        if (currentIndex >= tracks.length) {
            currentIndex = 0;
        }
    }

    playSong(tracks[currentIndex]);
}

// PREVIOUS SONG

function previousSong() {
    if (!tracks.length) return;

    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }

    currentIndex--;

    if (currentIndex < 0) {
        currentIndex = tracks.length - 1;
    }

    playSong(tracks[currentIndex]);
}

document.getElementById("nextBtn").addEventListener("click", nextSong);
document.getElementById("prevBtn").addEventListener("click", previousSong);

audio.addEventListener("ended", () => {
    if (isRepeat) {
        audio.currentTime = 0;
        audio.play();
    } else {
        nextSong();
    }
});

// SHUFFLE

document.getElementById("shuffleBtn").addEventListener("click", () => {
    isShuffle = !isShuffle;

    document.getElementById("shuffleBtn")
        .classList.toggle("active", isShuffle);
});

// REPEAT

document.getElementById("repeatBtn").addEventListener("click", () => {
    isRepeat = !isRepeat;

    document.getElementById("repeatBtn")
        .classList.toggle("active", isRepeat);
});

// PROGRESS

audio.addEventListener("timeupdate", () => {
    const progress = document.getElementById("progress");

    if (audio.duration && Number.isFinite(audio.duration)) {
        progress.value = (audio.currentTime / audio.duration) * 100;

        document.getElementById("currentTime").textContent =
            formatTime(audio.currentTime);

        document.getElementById("duration").textContent =
            formatTime(audio.duration);
    }
});

document.getElementById("progress").addEventListener("input", e => {
    if (audio.duration && Number.isFinite(audio.duration)) {
        audio.currentTime = (e.target.value / 100) * audio.duration;
    }
});

function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";

    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);

    return `${min}:${String(sec).padStart(2, "0")}`;
}

// VOLUME

document.getElementById("volume").addEventListener("input", e => {
    audio.volume = Number(e.target.value);
});

// FAVORITES

function toggleFavorite(song) {
    const exists = favorites.some(item => item.trackId === song.trackId);

    if (exists) {
        favorites = favorites.filter(item => item.trackId !== song.trackId);
    } else {
        favorites.push(song);
    }

    localStorage.setItem("vibeFavorites", JSON.stringify(favorites));

    renderTracks(favorites, favoriteTracks);
    updateLikeButton();
}

function updateLikeButton() {
    const current = tracks[currentIndex];

    if (!current) return;

    const liked = favorites.some(item => item.trackId === current.trackId);

    document.getElementById("likeCurrent").textContent =
        liked ? "♥" : "♡";
}

document.getElementById("likeCurrent").addEventListener("click", () => {
    if (currentIndex >= 0) {
        toggleFavorite(tracks[currentIndex]);
    }
});

// SEARCH

const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    const term = searchInput.value.trim();

    if (!term) {
        if (currentPage === "search") {
            searchResults.innerHTML = '<div class="empty">Musiqa qidirishni boshlang 🔍</div>';
        }
        return;
    }

    showPage("search");

    searchResults.innerHTML = '<div class="loading">🔍 Searching...</div>';

    searchTimer = setTimeout(async () => {
        const results = await searchMusic(term, 40);

        renderTracks(results, searchResults);

        if (results.length) {
            tracks = results;
        }
    }, 500);
});

document.getElementById("clearSearch").addEventListener("click", () => {
    searchInput.value = "";
    searchResults.innerHTML = "";
    searchInput.focus();
});

// NAVIGATION

function showPage(page) {
    currentPage = page;

    const pages = {
        home: "homePage",
        search: "searchPage",
        favorites: "favoritesPage",
        recent: "recentPage",
        queue: "queuePage"
    };

    Object.entries(pages).forEach(([key, id]) => {
        document.getElementById(id).classList.toggle("hidden", key !== page);
    });

    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.page === page);
    });

    if (page === "favorites") {
        renderTracks(favorites, favoriteTracks);
    }

    if (page === "recent") {
        renderTracks(recent, recentTracks);
    }

    if (page === "queue") {
        renderTracks(tracks.slice(currentIndex + 1), queueTracks);
    }
}

document.querySelectorAll(".nav-btn[data-page]").forEach(btn => {
    btn.addEventListener("click", () => {
        showPage(btn.dataset.page);
    });
});

document.getElementById("showQueue").addEventListener("click", () => {
    showPage("queue");
});

document.getElementById("exploreBtn").addEventListener("click", () => {
    document.getElementById("searchInput").focus();
    showPage("search");
});

document.getElementById("seeAll").addEventListener("click", () => {
    showPage("search");
    searchResults.innerHTML = "";
    renderTracks(tracks, searchResults);
});

// GENRE / ARTIST FILTERS

document.querySelectorAll(".chip").forEach(chip => {
    chip.addEventListener("click", async () => {
        document.querySelectorAll(".chip").forEach(item => {
            item.classList.remove("active");
        });

        chip.classList.add("active");

        popularTracks.innerHTML = '<div class="loading">Loading...</div>';

        const results = await searchMusic(chip.dataset.term, 30);

        tracks = results;
        renderTracks(tracks, popularTracks);
    });
});

// ARTIST RECOMMENDATIONS

const artists = [
    "The Weeknd",
    "Taylor Swift",
    "Drake",
    "Billie Eilish",
    "Eminem",
    "Dua Lipa"
];

async function loadArtists() {
    const artistList = document.getElementById("artistList");

    const results = await Promise.all(
        artists.map(name => searchMusic(name, 1))
    );

    artistList.innerHTML = "";

    results.forEach((songs, index) => {
        if (!songs.length) return;

        const song = songs[0];

        const div = document.createElement("div");
        div.className = "artist-card";

        div.innerHTML = `
            <img src="${song.artworkUrl100}" alt="${escapeHTML(artists[index])}">
            <h4>${escapeHTML(artists[index])}</h4>
            <p>Artist</p>
        `;

        div.addEventListener("click", async () => {
            searchInput.value = artists[index];
            showPage("search");

            searchResults.innerHTML = '<div class="loading">Loading...</div>';

            const results = await searchMusic(artists[index], 30);
            tracks = results;
            renderTracks(results, searchResults);
        });

        artistList.appendChild(div);
    });
}

// DARK / LIGHT MODE

const themeToggle = document.getElementById("themeToggle");

if (localStorage.getItem("vibeTheme") === "light") {
    document.body.classList.add("light");
}

function updateThemeButton() {
    themeToggle.textContent = document.body.classList.contains("light")
        ? "🌙 Dark Mode"
        : "☀️ Light Mode";
}

updateThemeButton();

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light");

    const theme = document.body.classList.contains("light")
        ? "light"
        : "dark";

    localStorage.setItem("vibeTheme", theme);

    updateThemeButton();
});

// INITIALIZATION

audio.volume = 0.7;

loadPopular();
loadArtists();

renderTracks(favorites, favoriteTracks);
renderTracks(recent, recentTracks);



