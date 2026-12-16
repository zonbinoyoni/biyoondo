import { createHash, randomInt } from "node:crypto";
import { createReadStream, watch } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = dirname(fileURLToPath(import.meta.url));
const audioDirectory = join(projectDirectory, "audio");
const manifestPath = join(audioDirectory, "tracks.json");
const audioExtensions = new Set([".aac", ".flac", ".m4a", ".mp3", ".oga", ".ogg", ".opus", ".wav", ".webm"]);
const gibberishCharacters = [
  "Ð", "¼", "Ñ", "€", "!", "Ã", "©", "Â", "Ж", "Ф", "ђ", "Ѓ", "¤", "§",
  "¿", "®", "¬", "¸", "²", "µ", "‘", "š", "џ", "С", "Ђ", "Р", "ё", "‚"
];

function letterCount(value) {
  return Array.from(value).filter((character) => /\p{L}/u.test(character)).length;
}

function createLabel(length) {
  return Array.from(
    { length },
    () => gibberishCharacters[randomInt(gibberishCharacters.length)]
  ).join("");
}

async function hashFile(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

async function readExistingTracks() {
  let contents;
  try {
    contents = await readFile(manifestPath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  const manifest = JSON.parse(contents);
  if (!manifest || !Array.isArray(manifest.tracks)) {
    throw new Error("audio/tracks.json has an invalid format");
  }
  for (const track of manifest.tracks) {
    if (
      !track ||
      typeof track.file !== "string" ||
      typeof track.label !== "string" ||
      typeof track.sha256 !== "string" ||
      ("letters" in track && (!Number.isInteger(track.letters) || track.letters < 0))
    ) {
      throw new Error("audio/tracks.json contains an invalid track entry");
    }
  }
  return manifest.tracks;
}

async function syncManifest() {
  const previousTracks = await readExistingTracks();
  const previousByFile = new Map(previousTracks.map((track) => [track.file, track]));
  const usedPreviousTracks = new Set();
  const fileNames = (await readdir(audioDirectory, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && audioExtensions.has(extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));
  const tracks = [];

  for (const file of fileNames) {
    const sha256 = await hashFile(join(audioDirectory, file));
    const stem = basename(file, extname(file));
    const letters = letterCount(stem);
    let previous = previousByFile.get(file);
    const hasCurrentLabel = (track) =>
      track.letters === letters && Array.from(track.label).length === letters;

    if (!previous || usedPreviousTracks.has(previous) || !hasCurrentLabel(previous)) {
      previous = previousTracks.find((track) =>
        !usedPreviousTracks.has(track) &&
        track.sha256 === sha256 &&
        hasCurrentLabel(track)
      );
    }

    if (previous) usedPreviousTracks.add(previous);
    tracks.push({
      file,
      label: previous ? previous.label : createLabel(letters),
      letters,
      sha256
    });
  }

  const contents = `${JSON.stringify({ tracks }, null, 2)}\n`;
  let existingContents = "";
  try {
    existingContents = await readFile(manifestPath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  if (existingContents !== contents) {
    await writeFile(manifestPath, contents, "utf8");
    console.log(`Updated audio/tracks.json (${tracks.length} track(s)).`);
  }
}

await syncManifest();

if (process.argv.includes("--once")) {
  process.exit(0);
}

console.log("Watching audio/ for added, removed, or renamed tracks. Press Ctrl+C to stop.");

let syncTimer;
watch(audioDirectory, (_eventType, changedName) => {
  if (changedName?.toString() === "tracks.json") return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncManifest().catch((error) => console.error("Unable to sync audio playlist:", error));
  }, 500);
});
