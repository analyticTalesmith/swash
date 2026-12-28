---
id: document-pdf-annotation-markup
name: Document/PDF Annotation & Markup Overlay
summary: Sticky notes, highlights, freehand markup, and threaded comments layered on top of an existing document (PDF or otherwise), synced with a comment-list panel.
scope: component
appliesTo:
  - annotation
  - markup
  - pdf
  - comment
  - comment panel
  - sticky note
  - highlight
  - reviewer
  - review
  - reply thread
  - resolved
  - anchoring
  - acrobat
  - hypothesis
requirements:
  - id: text-quote-anchoring-with-fuzzy-fallback
    rule: Do not anchor an annotation purely by fixed pixel coordinates or a raw DOM/page-offset position — paginated re-flow, edited source content, or a re-rendered document invalidates a raw-position anchor and silently detaches the annotation from the passage it was meant to mark. Anchor by the exact quoted text plus a short prefix/suffix of surrounding context instead, and fall back to fuzzy/approximate text matching when the exact quote can no longer be found verbatim.
    when: Any annotation whose target document can reflow, be edited, or be re-rendered after the annotation was created.
  - id: bidirectional-markup-comment-panel-sync
    rule: Creating or editing an annotation directly on the document and creating or editing the same annotation's text via a side comment-list panel must produce the identical result — the two are one surface, not two independently-maintained ones. Selecting either representation (the in-document markup or the comment-panel entry) should surface/highlight its counterpart.
    when: Any document annotation surface that pairs in-document markup with a separate comment-list panel.
  - id: threaded-replies-on-annotations
    rule: An annotation must support one or more replies attached to it (a reply references its parent annotation), with the full thread — original annotation plus all replies — rendered together in the comment-list panel. Document review is frequently a multi-party conversation about a single marked passage, not a series of unrelated flat notes.
    when: Any document annotation surface used for multi-party review, not single-author private markup.
  - id: resolved-status-separate-from-delete
    rule: An annotation/comment needs an explicit resolved-vs-unresolved status that a reviewer or document owner can set without deleting the underlying markup, and the comment-list panel must support filtering by that status (at minimum unresolved vs. resolved). A large review pass needs to distinguish "still needs action" from "addressed" without losing the annotation history.
    when: Any document annotation surface used for a review workflow with more than a handful of comments.
defining:
  - text-quote-anchoring-with-fuzzy-fallback
  - bidirectional-markup-comment-panel-sync
  - threaded-replies-on-annotations
  - resolved-status-separate-from-delete
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---

## About

Annotations overlay markup on a document that already exists.
