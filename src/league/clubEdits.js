// The editor's changes (EditorScene): each club's code, name (city) and kit colours, plus
// the clubs the player creates. They're kept in the browser under EDITS_KEY and applied
// to the club objects when the game starts, so every screen (pickers, tables, matches)
// shows them. The original values stay in memory to put a club back as it was.
import { TEAM_BY_ID, CUSTOM_CLUBS } from './teams.js';
import { EDITOR } from '../config.js';

const EDITS_KEY = 'tejo-futbol-editor-v1';
const FIELDS = ['short', 'city', 'home', 'away'];
const originals = {};

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(EDITS_KEY) ?? 'null');
    return { clubs: data?.clubs ?? {}, custom: data?.custom ?? [] };
  } catch {
    return { clubs: {}, custom: [] };
  }
}

function save(edits) {
  try {
    localStorage.setItem(EDITS_KEY, JSON.stringify(edits));
  } catch {
    // Private mode or storage full: the changes last until the game is closed.
  }
}

const copy = (club) => JSON.parse(JSON.stringify(Object.fromEntries(FIELDS.map((f) => [f, club[f]]))));

function apply(club, fields) {
  Object.assign(club, copy({ ...club, ...fields }));
  club.name = club.short;
}

// When the game starts (src/main.js).
export function applyClubEdits() {
  const edits = load();
  for (const [id, fields] of Object.entries(edits.clubs)) {
    const club = TEAM_BY_ID[id];
    if (!club) continue;
    originals[id] ??= copy(club);
    apply(club, fields);
    // A kit saved untouched before the club got its drawing or its details takes them.
    for (const side of ['home', 'away']) {
      const kit = club[side];
      const original = originals[id][side];
      if (original && !kit.image && kit.pattern === original.pattern
        && kit.colors.join() === original.colors.join()) club[side] = copy(originals[id])[side];
    }
  }
  for (const club of edits.custom) addCustom(club);
}

function addCustom(club) {
  const c = { ...club, custom: true, name: club.short };
  CUSTOM_CLUBS.push(c);
  TEAM_BY_ID[c.id] = c;
  return c;
}

// Stores a club's current code, name and kits (after the editor changed them).
export function saveClub(club) {
  const edits = load();
  if (club.custom) {
    const i = edits.custom.findIndex((c) => c.id === club.id);
    if (i >= 0) edits.custom[i] = { ...edits.custom[i], ...copy(club) };
  } else {
    originals[club.id] ??= copy(club);
    edits.clubs[club.id] = copy(club);
  }
  club.name = club.short;
  save(edits);
}

// Remembers a club's values before the editor first touches it (to undo them later).
export function rememberOriginal(club) {
  if (!club.custom) originals[club.id] ??= copy(club);
}

export function isEdited(club) {
  return !club.custom && !!load().clubs[club.id];
}

// Puts a club back as it came with the game.
export function resetClub(club) {
  const edits = load();
  delete edits.clubs[club.id];
  save(edits);
  if (originals[club.id]) apply(club, originals[club.id]);
}

// A new club of the player's own, with a made-up code and plain colours. null if there are
// already EDITOR.maxCustom of them.
export function createCustomClub(defaults) {
  const edits = load();
  if (edits.custom.length >= EDITOR.maxCustom) return null;
  const club = {
    id: `propio-${Date.now().toString(36)}`, strength: EDITOR.customStrength,
    ...defaults,
  };
  edits.custom.push(club);
  save(edits);
  return addCustom(club);
}

export function deleteCustomClub(club) {
  const edits = load();
  edits.custom = edits.custom.filter((c) => c.id !== club.id);
  save(edits);
  const i = CUSTOM_CLUBS.findIndex((c) => c.id === club.id);
  if (i >= 0) CUSTOM_CLUBS.splice(i, 1);
  delete TEAM_BY_ID[club.id];
}
