const slider = document.getElementById("mySlider");
const handle = slider ? slider.querySelector(".slider-handle") : null;

const bloodDropFrames = Array.from({ length: 12 }, (_, index) => {
  const frame = new Image();
  frame.src = `images/blood_drop/0%20(${index + 1}).png`;
  return frame.src;
});
const bloodDrop = document.querySelector(".blood-drog");

function setRandomBloodDropPosition(drop) {
  const halfDropWidth = drop.getBoundingClientRect().width / 2;
  const minLeft = Math.min(halfDropWidth, window.innerWidth / 2);
  const maxLeft = Math.max(window.innerWidth - halfDropWidth, window.innerWidth / 2);
  const left = minLeft + Math.random() * (maxLeft - minLeft);
  drop.style.left = `${left}px`;
}

function playBloodDropCycle(drop) {
  let frameIndex = 0;
  drop.src = bloodDropFrames[frameIndex];
  drop.classList.add("is-active");

  const frameTimer = window.setInterval(() => {
    frameIndex += 1;
    if (frameIndex >= bloodDropFrames.length) {
      window.clearInterval(frameTimer);
      drop.classList.remove("is-active");
      setRandomBloodDropPosition(drop);
      scheduleBloodDropCycle(drop);
      return;
    }

    drop.src = bloodDropFrames[frameIndex];
  }, 100);
}

function scheduleBloodDropCycle(drop) {
  const delay = 2000 + Math.random() * 3000;
  window.setTimeout(() => playBloodDropCycle(drop), delay);
}

if (bloodDrop) {
  setRandomBloodDropPosition(bloodDrop);
  scheduleBloodDropCycle(bloodDrop);
}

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

const clickSound = new Audio("klick_sound.wav");
clickSound.preload = "auto";
clickSound.volume = 0.7;

function playClickSound() {
  const sound = clickSound.cloneNode();
  sound.volume = clickSound.volume;
  sound.play().catch(() => {});
}

document.addEventListener("click", (event) => {
  const clickable = event.target.closest(
    "a, button, input, [role='button'], .custom-slider .slider-handle"
  );
  if (clickable) playClickSound();
});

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
    } else {
      playCurrentTrack();
    }
  });

  nextButton.addEventListener("click", () => {
    playNextTrack();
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
    updatePlayButton();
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

  window.setInterval(() => {
    if (audioPlayer.paused || (introAudio && !introAudio.paused)) return;

    introAudio.volume = audioPlayer.volume;
    introAudio.currentTime = 0;
    introAudio.play().catch(() => {});
  }, 30000);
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
  const content = document.querySelector(".section-one-window");
  if (!section || !content) return;

  const sectionTop = section.getBoundingClientRect().top + window.scrollY;
  const contentBottom = content.getBoundingClientRect().bottom + window.scrollY;
  const sectionHeight = Math.ceil(contentBottom - sectionTop + 32);
  section.style.minHeight = `${sectionHeight}px`;
}

function updateMobileRingPosition() {
  const section = document.querySelector(".section-one");
  const title = document.querySelector(".intro-about-title-container");
  const screen = document.querySelector(".screen-1");
  if (!section || !title || !screen) return;

  if (!window.matchMedia("(max-width: 768px)").matches) {
    screen.style.removeProperty("top");
    return;
  }

  const sectionTop = section.getBoundingClientRect().top;
  const titleTop = title.getBoundingClientRect().top;
  screen.style.top = `${titleTop - sectionTop}px`;
}

function updateSectionTwoVisibility() {
  const section = document.querySelector(".section-two");
  if (!section) return;

  document.documentElement.classList.toggle(
    "section-two-visible",
    section.getBoundingClientRect().top < window.innerHeight
  );
}

// maxScroll через нижнюю границу .bottom-image
function getMaxScroll() {
  const contentBottom = getContentBottom();
  const viewport = window.innerHeight;

  const byElement = Math.max(0, contentBottom - viewport);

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

function initializeTextBackdrop() {
  const backdrop = document.querySelector(".text-backdrop");
  const decorStrip = backdrop?.parentElement;
  if (!backdrop || !decorStrip) return;

  const spriteAspectRatio = 159 / 1024;
  const updateTiles = () => {
    const tileHeight = decorStrip.clientWidth * spriteAspectRatio;
    if (tileHeight <= 0) return;

    const tileCount = Math.ceil(decorStrip.clientHeight / tileHeight);
    if (backdrop.childElementCount === tileCount) return;

    const tiles = document.createDocumentFragment();
    for (let index = 0; index < tileCount; index += 1) {
      const tile = document.createElement("img");
      tile.src = "images/text_back.png";
      tile.alt = "";
      if (index % 2 === 1) tile.classList.add("is-flipped");
      tiles.appendChild(tile);
    }

    backdrop.replaceChildren(tiles);
  };

  updateTiles();
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(updateTiles);
    observer.observe(decorStrip);
  }
}

function updateStars() {
  const stars = document.querySelectorAll(".curved-stars svg");
  const pageHeight = getSectionOneHeight();
  const positions = [1 / 6, 1 / 2, 5 / 6];

  stars.forEach((star, index) => {
    star.style.top = `${pageHeight * positions[index]}px`;
  });
}

initializeTextBackdrop();

function refreshPageLayout() {
  updateSectionOneHeight();
  updateMobileRingPosition();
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

  const sectionOneWindow = document.querySelector(".section-one-window");
  if (sectionOneWindow) ro.observe(sectionOneWindow);
}

// После загрузки шрифтов
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(refreshPageLayout);
}

// Разные события
window.addEventListener("load", refreshPageLayout);
window.addEventListener("resize", refreshPageLayout);
window.addEventListener("orientationchange", refreshPageLayout);

function initializeSwimmies() {
  const layer = document.querySelector(".swimmies");
  if (!layer) return;

  const isMobile = window.matchMedia("(max-width: 768px)").matches;
  const swimmieSettings = isMobile
    ? [
        { src: "images/swimmie_1.png", size: 34 },
        { src: "images/swimmie_2.png", size: 42 }
      ]
    : [
        { src: "images/swimmie_1.png", size: 50 },
        { src: "images/swimmie_2.png", size: 64 }
      ];
  const swimmies = swimmieSettings.map(({ src, size }) => {
    const element = document.createElement("img");
    const speed = isMobile
      ? 14 + Math.random() * 16
      : 20 + Math.random() * 30;
    const angle = Math.random() * Math.PI * 2;

    element.className = "swimmie";
    element.src = src;
    element.alt = "";
    element.style.setProperty("--swimmie-size", `${size}px`);
    layer.appendChild(element);

    return {
      element,
      size,
      x: Math.random() * Math.max(0, window.innerWidth - size),
      y: Math.random() * Math.max(0, window.innerHeight - size),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed
    };
  });

  let previousTime = 0;

  function animateSwimmies(time) {
    const delta = previousTime
      ? Math.min((time - previousTime) / 1000, 0.05)
      : 0;
    previousTime = time;

    swimmies.forEach((swimmie) => {
      swimmie.x += swimmie.vx * delta;
      swimmie.y += swimmie.vy * delta;
      bounceSwimmieOffScreen(swimmie);
    });

    resolveSwimmieCollisions(swimmies);

    swimmies.forEach((swimmie) => {
      bounceSwimmieOffScreen(swimmie);
      swimmie.element.style.transform =
        `translate3d(${swimmie.x}px, ${swimmie.y}px, 0)`;
    });

    requestAnimationFrame(animateSwimmies);
  }

  requestAnimationFrame(animateSwimmies);
}

function bounceSwimmieOffScreen(swimmie) {
  const maxX = Math.max(0, window.innerWidth - swimmie.size);
  const maxY = Math.max(0, window.innerHeight - swimmie.size);

  if (swimmie.x < 0 || swimmie.x > maxX) {
    swimmie.x = Math.min(Math.max(swimmie.x, 0), maxX);
    swimmie.vx *= -1;
  }

  if (swimmie.y < 0 || swimmie.y > maxY) {
    swimmie.y = Math.min(Math.max(swimmie.y, 0), maxY);
    swimmie.vy *= -1;
  }
}

function resolveSwimmieCollisions(swimmies) {
  for (let firstIndex = 0; firstIndex < swimmies.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < swimmies.length; secondIndex += 1) {
      const first = swimmies[firstIndex];
      const second = swimmies[secondIndex];
      const dx = second.x + second.size / 2 - (first.x + first.size / 2);
      const dy = second.y + second.size / 2 - (first.y + first.size / 2);
      const minDistance = (first.size + second.size) / 2;
      const distance = Math.hypot(dx, dy);

      if (distance >= minDistance) continue;

      const normalX = distance > 0 ? dx / distance : 1;
      const normalY = distance > 0 ? dy / distance : 0;
      const overlap = minDistance - distance;
      const firstInverseMass = 1 / (first.size * first.size);
      const secondInverseMass = 1 / (second.size * second.size);
      const inverseMassSum = firstInverseMass + secondInverseMass;

      first.x -= normalX * overlap * firstInverseMass / inverseMassSum;
      first.y -= normalY * overlap * firstInverseMass / inverseMassSum;
      second.x += normalX * overlap * secondInverseMass / inverseMassSum;
      second.y += normalY * overlap * secondInverseMass / inverseMassSum;

      const relativeVelocity =
        (second.vx - first.vx) * normalX +
        (second.vy - first.vy) * normalY;
      if (relativeVelocity >= 0) continue;

      const impulse = -2 * relativeVelocity / inverseMassSum;
      first.vx -= impulse * firstInverseMass * normalX;
      first.vy -= impulse * firstInverseMass * normalY;
      second.vx += impulse * secondInverseMass * normalX;
      second.vy += impulse * secondInverseMass * normalY;
    }
  }
}

function initializeCursorTrail() {
  const supportsFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!supportsFinePointer) return;

  const cursorTrail = [];
  const trailOpacities = [0.9, 0.68, 0.45];
  const responseTimes = [55, 115, 190];

  trailOpacities.forEach((opacity) => {
    const cursor = document.createElement("img");
    cursor.className = "cursor-trail";
    cursor.src = "images/cursor-red.svg";
    cursor.alt = "";
    cursor.setAttribute("aria-hidden", "true");
    cursor.draggable = false;
    cursor.style.setProperty("--trail-opacity", String(opacity));
    document.body.appendChild(cursor);
    cursorTrail.push({ element: cursor, x: 0, y: 0 });
  });

  let targetX = 0;
  let targetY = 0;
  let previousTime = 0;
  let animationFrame = null;
  let initialized = false;

  function animateCursorTrail(time) {
    animationFrame = null;
    if (document.hidden) return;

    const delta = previousTime ? Math.min(time - previousTime, 50) : 16;
    previousTime = time;
    let isMoving = false;

    cursorTrail.forEach((cursor, index) => {
      const factor = 1 - Math.exp(-delta / responseTimes[index]);
      cursor.x += (targetX - cursor.x) * factor;
      cursor.y += (targetY - cursor.y) * factor;

      if (Math.abs(targetX - cursor.x) + Math.abs(targetY - cursor.y) < 0.2) {
        cursor.x = targetX;
        cursor.y = targetY;
      } else {
        isMoving = true;
      }

      cursor.element.style.transform =
        `translate3d(${cursor.x - 2}px, ${cursor.y - 1}px, 0)`;
    });

    if (isMoving) {
      animationFrame = requestAnimationFrame(animateCursorTrail);
    } else {
      previousTime = 0;
    }
  }

  function hideCursorTrail() {
    cursorTrail.forEach((cursor) => cursor.element.classList.remove("is-visible"));
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    animationFrame = null;
    previousTime = 0;
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;

    targetX = event.clientX;
    targetY = event.clientY;

    if (!initialized) {
      cursorTrail.forEach((cursor) => {
        cursor.x = targetX;
        cursor.y = targetY;
      });
      initialized = true;
    }
    cursorTrail.forEach((cursor) => cursor.element.classList.add("is-visible"));

    if (animationFrame === null && !document.hidden) {
      animationFrame = requestAnimationFrame(animateCursorTrail);
    }
  }, { passive: true });

  window.addEventListener("pointerleave", hideCursorTrail);
  window.addEventListener("blur", hideCursorTrail);
}

initializeCursorTrail();
initializeSwimmies();

function initializeGameTransition() {
  const demoButton = document.querySelector(".section-one-window");
  if (!demoButton) return;
  const transitionSound = new Audio("game_transition.mp3");
  transitionSound.preload = "auto";
  transitionSound.volume = 1;

  demoButton.addEventListener("click", async () => {
    demoButton.disabled = true;
    transitionSound.currentTime = 0;
    transitionSound.play().catch(() => {});
    if (!audioPlayer.paused) {
      audioPlayer.pause();
    } else if (introAudio && !introAudio.paused) {
      introAudio.pause();
    }

    const rect = demoButton.getBoundingClientRect();
    const frame = document.createElement("div");
    frame.className = "game-transition-frame";
    frame.style.left = `${rect.left}px`;
    frame.style.top = `${rect.top}px`;
    frame.style.width = `${rect.width}px`;
    frame.style.height = `${rect.height}px`;
    document.body.appendChild(frame);
    void frame.offsetWidth;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const positions = [
      {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      },
      {
        left: rect.left / 2,
        top: rect.top / 2,
        width: (rect.width + viewportWidth) / 2,
        height: (rect.height + viewportHeight) / 2
      },
      {
        left: 0,
        top: 0,
        width: viewportWidth,
        height: viewportHeight
      }
    ];

    for (const position of positions) {
      frame.style.left = `${position.left}px`;
      frame.style.top = `${position.top}px`;
      frame.style.width = `${position.width}px`;
      frame.style.height = `${position.height}px`;
      await new Promise((resolve) => setTimeout(resolve, 180));
    }

    window.location.href = "game.html";
  });
}

initializeGameTransition();

window.addEventListener("pageshow", () => {
  const frame = document.querySelector(".game-transition-frame");
  if (frame) frame.remove();

  const demoButton = document.querySelector(".section-one-window");
  if (demoButton) demoButton.disabled = false;
});

// Периодический пересчёт первые 2 секунды
let ticks = 0;
const interval = setInterval(() => {
  refreshPageLayout();
  if (++ticks > 20) clearInterval(interval);
}, 100);