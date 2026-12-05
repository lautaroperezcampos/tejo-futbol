// Safety copies of everything the game keeps in the browser (leagues, cups, the career,
// options...): every key starting with SAVE_PREFIX. Each time the game opens, if anything
// changed since the last copy, the copy before is kept as the older one and a new copy is
// made, so there are always the last two. restoreBackup() puts one back (from the console
// or, if ever needed, a screen), which is how a progress lost to a bug can be recovered.
// The game's own loaders never delete a save they can't read: they leave it there.
const SAVE_PREFIX = 'tejo-futbol-';
const BACKUPS = ['tejo-futbol-respaldo-1', 'tejo-futbol-respaldo-2'];

function snapshot() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith(SAVE_PREFIX) && !BACKUPS.includes(key)) data[key] = localStorage.getItem(key);
  }
  return data;
}

export function backupSaves() {
  try {
    const data = snapshot();
    if (!Object.keys(data).length) return;
    const last = JSON.parse(localStorage.getItem(BACKUPS[0]) ?? 'null');
    if (last && JSON.stringify(last.data) === JSON.stringify(data)) return;
    if (last) localStorage.setItem(BACKUPS[1], JSON.stringify(last));
    localStorage.setItem(BACKUPS[0], JSON.stringify({ date: new Date().toISOString(), data }));
  } catch {
    // Private mode or storage full: nothing to copy to.
  }
}

// which: 0 for the last copy, 1 for the one before. Overwrites the current saves with it.
export function restoreBackup(which = 0) {
  try {
    const copy = JSON.parse(localStorage.getItem(BACKUPS[which]) ?? 'null');
    if (!copy) return false;
    for (const [key, value] of Object.entries(copy.data)) localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
