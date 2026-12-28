# 0026: The public repo is a release copy of a private one

**Status:** accepted, 2026-12-28 (owner).

## Context

Swash's source should be public, without the planning files, trials, notes and working rules it is built with, and
without the history that holds them. Work goes on with all of those.

## Options

- **Make this repo public.** Every past commit goes with it, and deleting files now removes nothing.
- **Work in the public repo and keep the private files elsewhere.** Specs, board and code would no longer change in
  one commit.
- **Keep this repo private and publish a generated copy.**

## Decision

The third. The private repo is where work happens. The public repo gets one commit for each release: the private
repo's committed files, less its private folders and the tools that only serve them. A script makes the copy, and
refuses to write one that names or links to something left out or fails the private-data scan. It never commits or
pushes.

## Consequences

- The public history says what each release holds, not how it was built.
- **Cost accepted:** a change offered in public is brought back here by hand.
- Decision records, specs and docs have to stand on their own, with no pointer into what is left out.
- The script's checks match patterns, so a person still reads what is published.
