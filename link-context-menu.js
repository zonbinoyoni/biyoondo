const linkContextMenu = document.createElement("div");
linkContextMenu.className = "link-context-menu";
linkContextMenu.setAttribute("role", "menu");
linkContextMenu.hidden = true;

const openLinkInNewTab = document.createElement("a");
openLinkInNewTab.setAttribute("role", "menuitem");
openLinkInNewTab.textContent = "open in new tab";
openLinkInNewTab.target = "_blank";
openLinkInNewTab.rel = "noopener noreferrer";
linkContextMenu.appendChild(openLinkInNewTab);
document.body.appendChild(linkContextMenu);

const rightClickBloodDropFrames = [10, 11, 12].map((frameNumber) => {
  const frame = new Image();
  frame.src = `images/blood_drop/0%20(${frameNumber}).png`;
  return frame.src;
});
const rightClickBloodDrop = document.createElement("img");
rightClickBloodDrop.className = "right-click-blood-drop";
rightClickBloodDrop.alt = "";
rightClickBloodDrop.setAttribute("aria-hidden", "true");
rightClickBloodDrop.hidden = true;
document.body.appendChild(rightClickBloodDrop);
let rightClickBloodDropTimer = 0;

openLinkInNewTab.addEventListener("click", () => {
  linkContextMenu.hidden = true;
});

function playRightClickBloodDrop(x, y) {
  window.clearTimeout(rightClickBloodDropTimer);
  rightClickBloodDrop.src = rightClickBloodDropFrames[0];
  rightClickBloodDrop.style.left = `${x - window.innerHeight * 96 / 1080 / 2}px`;
  rightClickBloodDrop.style.top = `${y - window.innerHeight}px`;
  rightClickBloodDrop.hidden = false;

  let frameIndex = 0;
  function showNextFrame() {
    frameIndex += 1;
    if (frameIndex >= rightClickBloodDropFrames.length) {
      rightClickBloodDrop.hidden = true;
      rightClickBloodDropTimer = 0;
      return;
    }

    rightClickBloodDrop.src = rightClickBloodDropFrames[frameIndex];
    rightClickBloodDropTimer = window.setTimeout(showNextFrame, 100);
  }

  rightClickBloodDropTimer = window.setTimeout(showNextFrame, 100);
}

function hideLinkContextMenu() {
  linkContextMenu.hidden = true;
  openLinkInNewTab.removeAttribute("href");
}

document.addEventListener("contextmenu", (event) => {
  const hitElements = [
    ...(event.target instanceof Element ? [event.target] : []),
    ...document.elementsFromPoint(event.clientX, event.clientY)
  ];
  const link = hitElements
    .map((element) => element.closest("a[href]"))
    .find(Boolean);

  if (!link) {
    event.preventDefault();
    hideLinkContextMenu();
    playRightClickBloodDrop(event.clientX, event.clientY);
    return;
  }

  event.preventDefault();
  openLinkInNewTab.href = link.href;
  linkContextMenu.hidden = false;

  const bounds = linkContextMenu.getBoundingClientRect();
  const linkBounds = link.getBoundingClientRect();
  const x = event.clientX || linkBounds.left;
  const y = event.clientY || linkBounds.bottom;
  linkContextMenu.style.left = `${Math.max(0, Math.min(x, window.innerWidth - bounds.width))}px`;
  linkContextMenu.style.top = `${Math.max(0, Math.min(y, window.innerHeight - bounds.height))}px`;
  openLinkInNewTab.focus();
});

document.addEventListener("click", (event) => {
  if (!linkContextMenu.contains(event.target)) hideLinkContextMenu();

  if (
    !window.matchMedia("(max-width: 768px)").matches ||
    !(event.target instanceof Element)
  ) {
    return;
  }

  const interactiveTarget = event.target.closest(
    "a[href], button, input, select, textarea, label, summary, " +
    "[role='button'], [role='link'], [contenteditable]:not([contenteditable='false']), " +
    ".custom-slider .slider-handle, .mini-player, .link-context-menu"
  );
  if (interactiveTarget) return;

  playRightClickBloodDrop(event.clientX, event.clientY);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") hideLinkContextMenu();
});

window.addEventListener("blur", hideLinkContextMenu);
window.addEventListener("resize", hideLinkContextMenu);
window.addEventListener("scroll", hideLinkContextMenu, true);
