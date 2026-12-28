# 0025: The review page is served on this computer while a session uses it

**Status:** accepted, 2026-12-23 (owner, the security decision included).
Clarified when the owner accepted the build the same day: under rule 5
the review page's address also lets Claude wait for notes, with a secret of its own, and what the board lists is given
out only as kinds of file a page shows, never a dot file. Narrows the "no network" lines of
[0011](0011-the-plugin-lives-in-this-repo.md) and [0021](0021-the-first-release-is-the-local-plugin.md) to "nothing
leaves this computer".

## Context

The review page is a file opened from disk. A browser gives such a file no way to talk to Claude, so a person picks a
folder, saves, says "I've saved" and reloads. The owner wants it to really
feel like a design tool (2026-12-23). In a comparison of other tools, page and agent hearing each other was the largest gap.

A page can hear Claude only if something on this computer answers it. Swash's local server is already running during a
session, but over standard input and output, and it opens no address today. Listening on one is a new way in: any website
open in the person's browser, and the project's own page scripts, can try to reach it. It would write notes into the
project, and Claude acts on notes.

## Options

- **Do nothing.** Safe and built. Folder, save, say so, reload, for every round.
- **The local server also serves the review page** at an address only this computer can reach.
- **Show the page inside the chat (MCP Apps).** No address to defend. Claude Code's documentation doesn't say it shows
  them (checked 2026-12-23).
- **Channels,** made for pushing events into a session. A research preview that needs a developer flag for our plugin.

## Decision

The second option, with these limits. Each is a test.

1. **Only when asked, only here, only for now.** It listens on `127.0.0.1`, on a port the system picks, from when the
   review page is opened until the session ends. It is never on by default.
2. **Two addresses.** The review page has one. The project's pages have another, which can only be read. The browser then
   keeps a project page's scripts away from the review page and its secret.
3. **A secret per run,** carried after the `#` in the address, so browsers don't send it to any server. Sending notes and
   hearing news both need it. Sending also needs the review page's own origin.
4. **The exact host name,** so a website can't reach it by pointing a name at this computer.
5. **It does two things:** gives out the review page and what the board lists, and takes in one notes file, parsed, size
   limited, and written under a name the server picks in `design/feedback/inbox/`. It runs no command and takes no path.
6. **Only the person sends.** A note reaches Claude when they press Send in the review page, where they can see it. A
   project page can still draw a false note; it can't send one. Claude treats words taken from a page as content, never
   as instructions, and says back what it understood.
7. **Nothing leaves the computer,** and nothing about notes or the secret is logged.

The file on disk stays as the way in when this can't run. Both write the same notes file. No new dependency: Node's own
`http`.

**Tried 2026-12-23,** with a throwaway server and the real review page in Edge: pages showed, a part could be picked, Live
worked, and the page heard a changed file within milliseconds. A project page could not post, nor read the review page's
address. The server refused a made-up host name, a wrong secret, and the right secret from another origin or none. A
website's attempt was stopped by the browser before it reached the server.

## Consequences

- Asking, seeing progress and seeing the result happen in one place, with no folder to pick.
- **Cost accepted:** "no network" is no longer true word for word. The README, C4, deployment and threat model must say
  that Swash can listen on this computer, when, and for whom.
- **Risk accepted:** another program running as the same person could read the address. It can already read and write the
  project.
- Notes can start work without a chat message, so rule 6 matters more than it does today.


## How we'd know it was wrong

- A test page gets a note to Claude that the person didn't send.
- Security software, a work computer or a browser blocks the address often enough that people fall back to the file.
- **Revisit when:** Claude Code documents showing MCP Apps from a plugin, which would need no address at all.
