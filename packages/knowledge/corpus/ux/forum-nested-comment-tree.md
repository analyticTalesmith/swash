---
id: forum-nested-comment-tree
name: Forum Nested Comment Tree
summary: Reply trees with self-referencing nested comments, depth management, per-node collapse, and vote-based ranking.
scope: component
appliesTo:
  - forum
  - comment tree
  - nested comments
  - reply thread
  - threaded discussion
  - vote sort
  - upvote
  - downvote
  - discourse
  - lemmy
  - kbin
  - reddit comments
  - collapse thread
requirements:
  - id: threading-model-deliberate-tradeoff
    rule: Treat "flat, chronological replies vs. a deeply nested reply tree" as a real, consequential product decision to make deliberately, not a solved default. A flat model with a hard depth cap avoids the mental overhead of tracking tree position, unpredictable reply placement, rightward-indentation eating readable width, and the false-privacy illusion where a "reply" reads personal but broadcasts to everyone; a deep-nesting model preserves exact reply-to-reply context at the cost of those problems. Neither supersedes the other — both are real, live, deliberate choices made by different platform categories.
    when: Any forum/comment-tree surface that supports replying to a specific prior comment.
  - id: deep-thread-flattening-or-hard-cap
    rule: Past a practical nesting depth, either (a) cap indentation and flatten single-reply chains to the same indent level with a "reply to above" marker instead of pushing content further right, or (b) hard-cap the allowed reply depth outright. Do not indent without bound — unbounded rightward indentation is the specific failure this requirement exists to prevent.
    when: Any nested-comment-tree surface where reply chains can exceed a few levels deep.
  - id: vote-based-confidence-sort
    rule: Rank comments by the lower bound of a Wilson score confidence interval over their vote ratio, not by net score (upvotes minus downvotes) or by raw average rating. A comment with fewer votes but a cleaner ratio can rank below one with more votes and a worse ratio once the interval's lower bound is computed — a deliberate correction for statistical noise on low-vote-count comments.
    when: Any comment tree that offers a vote-based (as opposed to purely chronological) default sort order.
  - id: disclosure-not-tree-role-for-collapse
    rule: Implement per-comment collapse/expand as a toggle button with `aria-expanded` on the comment's own subtree container (the WAI-ARIA APG Disclosure pattern), not as `role="tree"`/`role="treeitem"` nodes. A comment's content is read, not selected, and each node needs its own independent rich content (text, votes, nested reply form) rather than a plain selectable item label, which the Tree pattern does not accommodate — using `role="tree"` here is a real, documented pattern misuse, not a defensible stylistic choice.
    when: Any nested-comment-tree surface that offers per-node collapse/expand of a subtree.
defining:
  - threading-model-deliberate-tradeoff
  - deep-thread-flattening-or-hard-cap
  - vote-based-confidence-sort
  - disclosure-not-tree-role-for-collapse
fitsPages:
  - app
---

## About

Comment tree nodes contain content to read and interact with, so a selection tree's keyboard and selection mechanics do not apply.
