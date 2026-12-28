# 0003: Keyword search (BM25) before embeddings

**Status:** accepted, 2026-12-08

## Context
Agents need to ground design choices in the knowledge corpus (about 240 Markdown entries). Retrieval options
are keyword search, embeddings, or a hybrid with reranking.

## Decision
Start with BM25 over weighted fields (name and id x3, summary and tags x2, body x1), built in memory at startup.
Measure it with a retrieval eval (recall@5 on a golden set) that runs on every pull request.

## Consequences
- No model calls, no vector database, no network, no cost. Search takes well under a millisecond.
- Misses synonyms ("cheerful" won't find "playful" unless the entry uses the word).
- The golden set grows from real queries. Embeddings or hybrid search get built only if recall@5 shows the need,
  and must beat this baseline on the same eval.
