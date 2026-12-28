---
id: file-upload-dropzone
name: File Upload / Dropzone
summary: Drag-and-drop plus click-to-browse file intake, single or batch.
scope: component
appliesTo:
  - upload
  - dropzone
  - drag and drop
  - file picker
  - batch upload
  - attachment
requirements:
  - id: keyboard-path-required
    rule: Drag-and-drop must always be paired with a real keyboard path — a tabbable trigger that opens the native file picker. Drag-only excludes keyboard users entirely.
    when: Any dropzone implementation.
  - id: accepted-rejected-split
    rule: A drop handler must report accepted and rejected files as two separate arrays, not a single batch verdict — a partially-valid drop should still admit the valid files.
    when: Any multi-file drop where some files can fail validation (type/size) independently of others.
  - id: duplicate-file-handling
    rule: Define an explicit duplicate-file policy (reject, rename, or prompt) rather than leaving it undefined — this is a real gap even in the ecosystem's default tooling.
    when: A batch drop or successive drops where a file with the same name already exists in the pending/uploaded set.
  - id: per-item-progress
    rule: Each file in a batch gets its own progress/state (pending/uploading/success/failed), plus one aggregate summary state for the whole batch — a two-tier shape, not one combined bar.
    when: Any batch (more than one file) upload.
  - id: concurrency-cap
    rule: "Cap concurrent in-flight uploads (a real example: limit 10) rather than firing every file in a large batch at once, to avoid overwhelming network/memory."
    when: A batch large enough that firing all uploads simultaneously would be plausible (roughly a dozen+ files, or any file-size-uncapped batch).
  - id: failed-item-surfacing
    rule: In a long batch, failed items must surface themselves (a filter-to-failed view, or auto-scroll to the first failure) rather than sitting buried in a long list — per-item retry alone is not sufficient if the user cannot locate what failed.
    when: Any batch long enough to require scrolling (roughly 8+ items).
  - id: atomic-vs-independent-batch-semantics
    rule: "Decide atomic-vs-independent per batch by what the batch actually represents: simple passthrough database-transaction-shaped operations should be atomic (all-or-nothing); operations managing complex/independent resources should support partial success. Retrying an entire large batch over one bad item is a poor default for most cases."
    when: Any batch operation, at design time — this must be decided explicitly, not left to fall out of implementation accident.
  - id: atomic-batch-ui-has-no-partial-state
    rule: If a batch is atomic, show one combined progress bar, not per-item state — failure at item N invalidates items 1 through N-1 too, so there is no meaningful partial state to display.
    when: A batch explicitly chosen to be atomic per the atomic-vs-independent decision above.
  - id: drag-hover-state-required
    rule: The dropzone must show a distinct visual state for the entire time a compatible external file is dragged over it, not only on the first frame it enters — the state persists for the whole hover, not a flash.
    when: An external OS file is dragged over the dropzone, before drop.
  - id: dragenter-dragleave-counter-required
    rule: Track dragenter/dragleave with a nesting counter (increment on every dragenter, decrement on every dragleave, clear the hover state only when the counter reaches zero) rather than a single boolean — a boolean clears the hover state the moment the pointer crosses onto any child element inside the drop target, flickering the highlight.
    when: Any dropzone whose drop-target element contains child elements (an icon, label text, or nested container) — i.e. any real dropzone markup, not a single bare element with no children.
  - id: rejected-during-drag-signal
    rule: Where the browser exposes enough information before drop (DataTransferItem.type, read during dragenter/dragover), show a distinct rejected/blocked visual cue for a file that will fail type/extension validation — do not wait until drop to tell the user their file won't be accepted. This is separate from accepted-rejected-split above, which reports the outcome after drop completes, not during the drag.
    when: A dropzone with type/extension restrictions, while a file that will fail those restrictions is being dragged over it, before drop.
  - id: dragged-folder-handling
    rule: A dropped folder must be handled explicitly — either read recursively (via getAsEntry()/webkitGetAsEntry(), distinguishing a FileSystemDirectoryEntry from a FileSystemFileEntry) or rejected with a clear message — never silently ignored as a no-op drop that gives the user no feedback at all.
    when: A folder (not a single file) is dragged and dropped onto the dropzone.
defining:
  - keyboard-path-required
  - accepted-rejected-split
  - per-item-progress
  - concurrency-cap
---

## About

Define duplicate-file handling and batch behaviour explicitly.
