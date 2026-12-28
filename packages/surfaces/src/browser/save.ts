// From ../prism src/browser/save.ts at e84c223.
/* The folder the person picks for this project's design folder, as the review panel's Save notes keeps it. */
type Folder = FileSystemDirectoryHandle & {
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
};
type Picker = (options: { id: string; mode: 'readwrite' }) => Promise<Folder>;

const folderKey = location.href.slice(0, location.href.lastIndexOf('/') + 1);
/** The page's path inside `design/`, from its own address: `board/kit.html`. */
const inside = (() => {
  const parts = decodeURIComponent(location.pathname).split('/');
  const board = parts.lastIndexOf('board');
  return { design: parts.slice(0, board), page: parts.slice(board) };
})();

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('swash-review', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('folders');
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('Storage is unavailable.'));
    };
  });
}
async function storedFolder(value?: Folder): Promise<Folder | undefined> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('folders', value ? 'readwrite' : 'readonly');
    const request = value
      ? tx.objectStore('folders').put(value, folderKey)
      : tx.objectStore('folders').get(folderKey);
    tx.oncomplete = () => {
      db.close();
      resolve(request.result as Folder | undefined);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Storage is unavailable.'));
    };
  });
}
async function holdsThisPage(folder: Folder): Promise<boolean> {
  try {
    let directory: FileSystemDirectoryHandle = folder;
    for (const part of inside.page.slice(0, -1))
      directory = await directory.getDirectoryHandle(part);
    await directory.getFileHandle(inside.page.at(-1) ?? '');
    return true;
  } catch {
    return false;
  }
}
async function designFolder(
  say: (text: string) => void,
  again: string,
): Promise<Folder | undefined> {
  let folder: Folder | undefined;
  try {
    folder = await storedFolder();
  } catch {
    /* Storage may be unavailable. */
  }
  if (folder) {
    let permission = await folder.queryPermission({ mode: 'readwrite' });
    if (permission !== 'granted')
      permission = await folder.requestPermission({ mode: 'readwrite' });
    if (permission === 'granted') return folder;
    say(`Nothing saved. ${again}`);
    return undefined;
  }
  const parts = inside.design;
  const shown = /^[A-Za-z]:$/.test(parts[1] ?? '') ? parts.slice(1).join('\\') : parts.join('/');
  say(`Pick the folder ${shown}, so your changes can be saved into it.`);
  try {
    folder = await (window as unknown as { showDirectoryPicker: Picker }).showDirectoryPicker({
      id: 'swash-design',
      mode: 'readwrite',
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      say(`Nothing saved. ${again}`);
      return undefined;
    }
    throw error;
  }
  if (!(await holdsThisPage(folder))) {
    say("That is not this project's design folder.");
    return undefined;
  }
  try {
    await storedFolder(folder);
  } catch {
    /* Saving still works without storage. */
  }
  return folder;
}

/**
 * Writes `files` (paths inside `design/`) into the design folder the person picks. A note folder
 * `work/<id>/` gets `-2`, `-3` when that folder exists. Where the browser cannot write to a folder,
 * downloads them as one JSON file. Returns the id written, or undefined when nothing was saved.
 */
export async function saveToDesign(
  id: string,
  files: Record<string, string>,
  say: (text: string) => void,
): Promise<string | undefined> {
  const again = 'Press Save to pick the folder again.';
  try {
    if (!('showDirectoryPicker' in window)) {
      const url = URL.createObjectURL(
        new Blob(
          [
            `${JSON.stringify({ proposal: id, files }, null, 2)}
`,
          ],
          {
            type: 'application/json',
          },
        ),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `${id}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      say(`Downloaded ${id}.json. Tell the agent where it is; it holds the files to write.`);
      return id;
    }
    const folder = await designFolder(say, again);
    if (!folder) return undefined;
    const work = await folder.getDirectoryHandle('work', { create: true });
    let name = id;
    for (let n = 2; ; n++) {
      try {
        await work.getDirectoryHandle(name);
        name = `${id}-${n}`;
      } catch {
        break;
      }
    }
    for (const [path, text] of Object.entries(files)) {
      const parts = path.replace(`work/${id}/`, `work/${name}/`).split('/');
      let directory: FileSystemDirectoryHandle = folder;
      for (const part of parts.slice(0, -1))
        directory = await directory.getDirectoryHandle(part, { create: true });
      const writable = await (
        await directory.getFileHandle(parts.at(-1) ?? '', { create: true })
      ).createWritable();
      await writable.write(text);
      await writable.close();
    }
    say(
      'Saved to design/tokens and design/css. Ask the agent to run the board tool to refresh the board.',
    );
    return name;
  } catch {
    say(`Nothing saved. ${again}`);
    return undefined;
  }
}

/**
 * Writes one notes file into `design/feedback/inbox/` in the design folder the person picks, or
 * downloads it where the browser cannot write to a folder. Returns whether it was saved.
 */
export async function saveInboxFile(
  file: string,
  text: string,
  count: number,
  say: (text: string) => void,
): Promise<boolean> {
  const again = 'Press Save notes to pick the folder again.';
  try {
    if (!('showDirectoryPicker' in window)) {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = file;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      say(
        `Downloaded ${file}. Move it to design/feedback/inbox/ in this project, or tell the agent where it is.`,
      );
      return true;
    }
    const folder = await designFolder(say, again);
    if (!folder) return false;
    const inbox = await (
      await folder.getDirectoryHandle('feedback', { create: true })
    ).getDirectoryHandle('inbox', { create: true });
    const writable = await (await inbox.getFileHandle(file, { create: true })).createWritable();
    await writable.write(text);
    await writable.close();
    say(
      `Saved ${count} note${count === 1 ? '' : 's'} to design/feedback/inbox/${file}. Tell the agent, or it finds them at its next check.`,
    );
    return true;
  } catch {
    say(`Nothing saved. ${again}`);
    return false;
  }
}
