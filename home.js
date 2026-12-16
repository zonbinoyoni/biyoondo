const slider = document.getElementById("mySlider");
const handle = slider ? slider.querySelector(".slider-handle") : null;

let dragging = false;

const audioPlayer = document.getElementById("miniPlayerAudio");
const trackName = document.getElementById("miniPlayerTrack");
const playButton = document.getElementById("miniPlayerPlay");
const nextButton = document.getElementById("miniPlayerNext");
const seekControl = document.getElementById("miniPlayerSeek");
const volumeControl = document.getElementById("miniPlayerVolume");
const introAudio = document.getElementById("miniPlayerIntroAudio");
let audioTracks = [];
let shuffledTracks = [];
let currentTrackIndex = 0;
let startupSoundPending = false;

function shuffleAudioTracks(previousTrack = "") {
  shuffledTracks = [...audioTracks];

  for (let index = shuffledTracks.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledTracks[index], shuffledTracks[randomIndex]] = [
      shuffledTracks[randomIndex],
      shuffledTracks[index]
    ];
  }

  if (shuffledTracks.length > 1 && shuffledTracks[0].file === previousTrack) {
    const swapIndex = 1 + Math.floor(Math.random() * (shuffledTracks.length - 1));
    [shuffledTracks[0], shuffledTracks[swapIndex]] = [
      shuffledTracks[swapIndex],
      shuffledTracks[0]
    ];
  }

  currentTrackIndex = 0;
}

function updatePlayButton() {
  const isPlaying = !audioPlayer.paused || (introAudio && !introAudio.paused);
  playButton.textContent = isPlaying ? "Ⅱ" : "▶";
  playButton.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
}

function playStartupSound() {
  if (!startupSoundPending) return;

  introAudio.volume = audioPlayer.volume;
  introAudio.play().catch((error) => {
    if (error.name !== "NotAllowedError") {
      console.error("Startup sound playback failed:", error);
      startupSoundPending = false;
      playCurrentTrack();
    }
    updatePlayButton();
  });
}

function playCurrentTrack() {
  audioPlayer.play().catch((error) => {
    trackName.textContent = "Playback failed";
    console.error("Audio playback failed:", error);
    updatePlayButton();
  });
}

function loadAudioTrack(autoplay = false) {
  const track = shuffledTracks[currentTrackIndex];
  if (!track) {
    trackName.textContent = "No audio files";
    playButton.disabled = true;
    nextButton.disabled = true;
    seekControl.disabled = true;
    return;
  }

  playButton.disabled = false;
  nextButton.disabled = false;
  seekControl.disabled = true;
  trackName.textContent = track.label;
  seekControl.value = "0";
  seekControl.max = "0";
  audioPlayer.src = `audio/${encodeURIComponent(track.file)}`;
  audioPlayer.load();
  updatePlayButton();

  if (autoplay) playCurrentTrack();
}

function playNextTrack(autoplay = !audioPlayer.paused) {
  const previousTrack = shuffledTracks[currentTrackIndex]?.file;
  if (currentTrackIndex + 1 >= shuffledTracks.length) {
    shuffleAudioTracks(previousTrack || "");
  } else {
    currentTrackIndex++;
  }
  loadAudioTrack(autoplay);
}

async function initializeAudioPlayer() {
  try {
    const response = await fetch("audio/tracks.json");
    if (!response.ok) throw new Error(`Playlist request failed: ${response.status}`);

    const manifest = await response.json();
    if (
      !manifest ||
      !Array.isArray(manifest.tracks) ||
      !manifest.tracks.every((track) =>
        track &&
        typeof track.file === "string" &&
        typeof track.label === "string" &&
        !track.file.includes("/") &&
        !track.file.includes("\\")
      )
    ) {
      throw new Error("Audio playlist has an invalid format");
    }

    audioTracks = manifest.tracks;
    shuffleAudioTracks();
    loadAudioTrack();
    startupSoundPending = true;
    playStartupSound();
  } catch (error) {
    trackName.textContent = "Playlist unavailable";
    playButton.disabled = true;
    nextButton.disabled = true;
    seekControl.disabled = true;
    console.error("Unable to load audio playlist:", error);
  }
}

if (audioPlayer && trackName && playButton && nextButton && seekControl && volumeControl) {
  audioPlayer.volume = Number(volumeControl.value);

  playButton.addEventListener("click", () => {
    if (!audioPlayer.paused) {
      audioPlayer.pause();
    } else if (introAudio && !introAudio.paused) {
      introAudio.pause();
    } else if (startupSoundPending) {
      playStartupSound();
    } else {
      playCurrentTrack();
    }
  });

  nextButton.addEventListener("click", () => {
    if (startupSoundPending) {
      introAudio.pause();
      startupSoundPending = false;
      playCurrentTrack();
    } else {
      playNextTrack();
    }
  });

  audioPlayer.addEventListener("play", () => {
    updatePlayButton();
  });

  audioPlayer.addEventListener("pause", () => {
    updatePlayButton();
  });

  audioPlayer.addEventListener("loadedmetadata", () => {
    seekControl.max = String(audioPlayer.duration);
    seekControl.disabled = false;
  });

  audioPlayer.addEventListener("timeupdate", () => {
    seekControl.value = String(audioPlayer.currentTime);
  });

  audioPlayer.addEventListener("ended", () => playNextTrack(true));

  introAudio.addEventListener("play", updatePlayButton);
  introAudio.addEventListener("pause", updatePlayButton);
  introAudio.addEventListener("ended", () => {
    startupSoundPending = false;
    loadAudioTrack(true);
  });

  audioPlayer.addEventListener("error", () => {
    trackName.textContent = "Unable to load audio";
    seekControl.disabled = true;
    console.error("Unable to load audio track:", audioPlayer.currentSrc, audioPlayer.error);
  });

  seekControl.addEventListener("input", () => {
    audioPlayer.currentTime = Number(seekControl.value);
  });

  volumeControl.addEventListener("input", () => {
    audioPlayer.volume = Number(volumeControl.value);
    introAudio.volume = audioPlayer.volume;
  });

  initializeAudioPlayer();
}

// Реальная нижняя граница контента
function getContentBottom() {
  const bottom = document.querySelector(".bottom-image");
  if (!bottom) return 0;
  const rect = bottom.getBoundingClientRect();
  return rect.bottom + window.scrollY;
}

function getSectionOneHeight() {
  const section = document.querySelector(".section-one");
  return section ? section.offsetHeight : 0;
}

function updateSectionOneHeight() {
  const section = document.querySelector(".section-one");
  const text = document.querySelector(".plans-block");
  if (!section || !text) return;

  const sectionTop = section.getBoundingClientRect().top + window.scrollY;
  const textBottom = text.getBoundingClientRect().bottom + window.scrollY;
  const sectionHeight = Math.ceil(textBottom - sectionTop + 32);
  section.style.minHeight = `${sectionHeight}px`;
}

function updateSectionTwoVisibility() {
  const section = document.querySelector(".section-two");
  if (!section) return;

  document.documentElement.classList.toggle(
    "section-two-visible",
    section.getBoundingClientRect().top < window.innerHeight
  );
}

// maxScroll через позицию .bottom-image + запас
function getMaxScroll() {
  const BOTTOM_PADDING = 40;

  const contentBottom = getContentBottom();
  const viewport = window.innerHeight;

  const byElement = Math.max(0, contentBottom + BOTTOM_PADDING - viewport);

  const realScrollHeight = Math.max(
    document.body.scrollHeight,
    document.documentElement.scrollHeight
  );
  const byScrollHeight = Math.max(0, realScrollHeight - viewport);

  return Math.max(byElement, byScrollHeight);
}

// Лимиты слайдера
function getScrollLimits() {
  const maxScroll = getMaxScroll();

  const maxPosition = slider && handle
    ? Math.max(0, slider.clientHeight - handle.offsetHeight)
    : 0;

  return { maxScroll, maxPosition };
}

// Позиция handle по скроллу
function updateHandle() {
  if (!slider || !handle) return;

  void document.body.offsetHeight;

  const { maxScroll, maxPosition } = getScrollLimits();
  const progress = maxScroll > 0
    ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
    : 0;

  handle.style.top = `${progress * maxPosition}px`;
}

// Единственный обработчик drag
if (slider && handle) {
  handle.addEventListener("mousedown", (event) => {
    dragging = true;
    event.preventDefault();
  });

  document.addEventListener("mouseup", () => {
    dragging = false;
  });

  document.addEventListener("mousemove", (event) => {
    if (!dragging) return;

    const rect = slider.getBoundingClientRect();
    const handleHeight = handle.offsetHeight;
    const maxPosition = Math.max(
      0,
      slider.clientHeight - handleHeight
    );

    let y = event.clientY - rect.top - handleHeight / 2;
    y = Math.max(0, Math.min(y, maxPosition));

    handle.style.top = `${y}px`;

    const maxScroll = getMaxScroll();
    const progress = maxPosition > 0 ? y / maxPosition : 0;

    window.scrollTo(0, progress * maxScroll);
  });

  window.addEventListener("scroll", updateHandle);
  window.addEventListener("scroll", updateSectionTwoVisibility);
  window.addEventListener("resize", updateHandle);
  window.addEventListener("resize", updateSectionTwoVisibility);
}

// Вращающиеся текстовые кольца
function createRingText(selector, text, radius, fontSize) {
  const svg = document.querySelector(selector);
  if (!svg) return;

  const group = svg.querySelector("g");
  if (!group) return;

  group.innerHTML = "";

  const characters = [...text];
  if (characters.length === 0) return;

  const center = svg.viewBox.baseVal.width / 2;
  const angleStep = 360 / characters.length;

  characters.forEach((character, index) => {
    const angle = index * angleStep - 90;
    const radians = angle * Math.PI / 180;

    const x = center + Math.cos(radians) * radius;
    const y = center + Math.sin(radians) * radius;

    const letter = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "text"
    );

    letter.textContent = character;
    letter.setAttribute("x", x);
    letter.setAttribute("y", y);
    letter.setAttribute("font-size", fontSize);
    letter.setAttribute("fill", "white");
    letter.setAttribute("text-anchor", "middle");
    letter.setAttribute("dominant-baseline", "middle");
    letter.setAttribute(
      "transform",
      `rotate(${angle + 90} ${x} ${y})`
    );

    group.appendChild(letter);
  });
}

function updateRings() {
  createRingText(".text-ring-1", "stay tuned for updates", 110, 20);
  createRingText(".text-ring-2", "heyyoall, zombiess", 135, 35);
}

updateRings();

// Высота бумажной полоски

function updateLeftPlaceholder() {
  const placeholders = document.querySelectorAll(
    ".decor-strip, .left-placeholder, .right-placeholder, .placeholder"
  );

  const pageHeight = getSectionOneHeight();

  placeholders.forEach((placeholder) => {
    placeholder.style.height = `${pageHeight}px`;
  });
}

function updateStars() {
  const stars = document.querySelectorAll(".curved-stars svg");
  const pageHeight = getSectionOneHeight();
  const positions = [1 / 6, 1 / 2, 5 / 6];

  stars.forEach((star, index) => {
    star.style.top = `${pageHeight * positions[index]}px`;
  });
}

function refreshPageLayout() {
  updateSectionOneHeight();
  updateLeftPlaceholder();
  updateStars();
  updateSectionTwoVisibility();
  updateHandle();
  void document.body.offsetHeight;
  updateHandle();
}

// ResizeObserver для body и .bottom-image
if (window.ResizeObserver) {
  const ro = new ResizeObserver(refreshPageLayout);
  ro.observe(document.body);

  const bottomImage = document.querySelector(".bottom-image");
  if (bottomImage) ro.observe(bottomImage);

  const plansBlock = document.querySelector(".plans-block");
  if (plansBlock) ro.observe(plansBlock);
}

// После загрузки шрифтов
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(refreshPageLayout);
}

// Разные события
window.addEventListener("load", refreshPageLayout);
window.addEventListener("resize", refreshPageLayout);
window.addEventListener("orientationchange", refreshPageLayout);

// Периодический пересчёт первые 2 секунды
let ticks = 0;
const interval = setInterval(() => {
  refreshPageLayout();
  if (++ticks > 20) clearInterval(interval);
}, 100);