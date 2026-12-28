// Saving notes into the project's design folder, for the review panel and the review page.
// `depth` is how many steps of the page's own address lie inside the design folder; 0, for a page that isn't read from
// the project's folder, always downloads.
function swashStore(value) {
  const key = location.href.slice(0, location.href.lastIndexOf('/') + 1);
  const database = new Promise((resolve, reject) => {
    const request = indexedDB.open('swash-review', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('folders');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database.then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction('folders', value ? 'readwrite' : 'readonly');
        const request = value
          ? tx.objectStore('folders').put(value, key)
          : tx.objectStore('folders').get(key);
        tx.oncomplete = () => resolve(request.result);
        tx.onerror = () => reject(tx.error);
      }),
  );
}
/** Saves `content` as design/feedback/inbox/<filename>, or downloads it. True when the notes have left the page. */
async function swashSave({ filename, content, what, depth, button, say }) {
  const nothing = 'Nothing saved. Press ' + button + ' to pick the folder again.';
  const download = () => {
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    // Inside the panel's toolbar where there is one, so the panel doesn't take the click for a pick.
    (document.getElementById('swash-review') || document.body).append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    say(
      'Downloaded ' +
        filename +
        '. Move it to design/feedback/inbox/ in this project, or tell the agent where it is.',
    );
  };
  try {
    if (!window.showDirectoryPicker || !depth) {
      download();
      return true;
    }
    let folder;
    try {
      folder = await swashStore();
    } catch {
      /* Storage may be unavailable. */
    }
    if (folder) {
      let permission = await folder.queryPermission({ mode: 'readwrite' });
      if (permission !== 'granted')
        permission = await folder.requestPermission({ mode: 'readwrite' });
      if (permission !== 'granted') {
        say(nothing);
        return false;
      }
    } else {
      const parts = decodeURIComponent(location.pathname).split('/');
      const inside = parts.splice(-depth);
      const design = /^[A-Za-z]:$/.test(parts[1] || '')
        ? parts.slice(1).join('\\')
        : parts.join('/');
      say('Pick the folder ' + design + ', so notes can be saved into it.');
      try {
        folder = await window.showDirectoryPicker({ id: 'swash-design', mode: 'readwrite' });
      } catch (error) {
        if (error.name === 'AbortError') {
          say(nothing);
          return false;
        }
        throw error;
      }
      try {
        // The folder is this project's design folder when it holds this very page.
        const file = inside.pop();
        let at = folder;
        for (const name of inside) at = await at.getDirectoryHandle(name);
        await at.getFileHandle(file);
      } catch {
        say("That is not this project's design folder.");
        return false;
      }
      try {
        await swashStore(folder);
      } catch {
        /* Saving still works without storage. */
      }
    }
    const feedback = await folder.getDirectoryHandle('feedback', { create: true });
    const inbox = await feedback.getDirectoryHandle('inbox', { create: true });
    const file = await inbox.getFileHandle(filename, { create: true });
    const writable = await file.createWritable();
    await writable.write(content);
    await writable.close();
    say(
      'Saved ' +
        what +
        ' to design/feedback/inbox/' +
        filename +
        '. If Claude doesn’t start on it by itself, tell it “I’ve saved”.',
    );
    return true;
  } catch {
    say(nothing);
    return false;
  }
}
/** The local date and time, as a saved file says it and as its name carries it. */
function swashNow() {
  const now = new Date(),
    pad = (n) => String(n).padStart(2, '0');
  const saved = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  return { saved, stamp: saved.replace(/[-:]/g, '').replace('T', '-') };
}
