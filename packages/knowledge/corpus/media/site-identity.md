---
id: site-identity
name: Site icons and link previews
summary: The icon a site is found by in a tab or on a home screen, and the picture a chat or feed shows beside its shared link.
reading: glanced
keywords: [favicon, site icon, browser icon, tab icon, app icon, home screen, touch icon, og image, open graph, link preview, link picture, shared link, share, unfurl]
canvases:
  - { name: link-preview, width: 1200, height: 630, fixed: true }
---

## How it is seen

**The icon** is met at 16 px in a row of other people's icons, on a light or a dark strip, by someone hunting for a tab they already opened. On a phone it is about the size of a fingertip, on a wallpaper nobody here chose, with its corners cut by the phone. Nobody studies it; it is found or it isn't.

**The link picture** is met about 300 px wide in a chat, under a message from someone they know, and the app prints the page's title, a line about it and its address beside it. The person decides from that much whether to open it.

## Unit and success

**Unit:** two, each one beat: the icon says "this one", the link picture says "this is what you'll get". This is the design-thinking core (the plugin's `design-start/thinking.md`) where the budget is a fingertip and a glance.

**Success:** someone picks the tab out of ten, on light and on dark; the link picture still reads at 300 px wide, says whose it is, and, read beside the title and description, adds something neither says; nothing that matters is lost when a place crops it; and every page shares with its own title, words and address. Example: a swimming pool's icon is one white wave on its blue, heavy enough for three rows of pixels. Its timetable page shares a picture of lane ropes with "Lanes free now" across it, beside the title "Timetable".

**Fails when:** the icon is a smudge, or a letter in a box for want of an idea; the picture is a screenshot nobody can read, or only the title, the description or the logo again; or every page shares the home page's. Example: a full logo with its tagline squeezed into 16 px, and a picture that says "Welcome to Tidewell" beside the title "Tidewell".

## Ways an icon can work

The logo's short form is the start when there is one. At 16 px an icon holds one shape and about two colors, whichever way it goes:

| Way | Good for | It worked when |
| --- | --- | --- |
| **The mark's simplest part** | a brand people already know | it is plainly the same mark, not a small copy of it |
| **A letter with something only this name has** (its cut, its weight, its ground) | a name people type | it isn't the letter any other site would show |
| **One thing from the site's world,** as a solid shape | a new or small site | a stranger can name it at 16 px |
| **Color and shape alone** | a site open all day among many | it is found from the corner of an eye |

Look at which icons will sit beside it: a blue square is lost where the neighbors are blue squares.

## Ways a link picture can work

- **The thing itself:** the product, place, dish or drawing, large and cropped close. When seeing it is the reason to click, this is the way: a starter kit's page shows what is in the kit.
- **A few words the title can't say:** the offer, the answer, a number, a line worth quoting. Four or five words, large.
- **The page's own title, set by the brand,** for articles and listings where one design must serve hundreds of pages. Then it repeats on purpose, so the design has to carry something else: the author, the date, the section, a picture.
- **One picture for the whole site** suits a site of a few pages. When pages offer different things, each needs its own.

Apple advises keeping words out of the picture, since it is shown at many sizes; words that are there have to earn it at 300 px. Keep what matters near the middle, because some places crop to a square.

## Sizes and tags

From the platforms' own pages, read 2026-12-25; check them again when this date is old.

| File | Size | Drawn from | Asked for by |
| --- | --- | --- | --- |
| `favicon.svg` | any | the small drawing | browsers that take an SVG icon |
| `favicon.ico` | 16, 32 and 48 in one file | the small drawing | every other browser |
| `apple-touch-icon.png` | 180 × 180 | the home-screen drawing | iPhone and iPad; also the icon in a Messages preview |
| `icon-192.png`, `icon-512.png` | 192 and 512 square | the home-screen drawing | Chrome and Android, through the web app manifest |
| the link picture | 1200 × 630 (1.91:1) | its own page | chats and feeds |

- **The home-screen drawing** is square, fills every edge with solid color, and keeps the mark inside a centered circle 80% as wide as the icon: Android may cut away everything outside it. Apple rounds the corners itself, so none are drawn.
- **Google Search** wants a square icon, larger than 48 px, that its crawler can reach.
- **The link picture's file** stays under 600 KB: WhatsApp allows no more (Facebook allows 8 MB, LinkedIn 5 MB).
- **Each page needs** `og:title` (the page's own, without the site's name), `og:description`, `og:url`, `og:image` with its full `https://` address, and `og:image:alt`; `og:site_name` once; `og:image:width` and `og:image:height`, so the first share shows it; and `twitter:card` set to `summary_large_image`.
- **They are in the HTML the server sends.** Apple's Messages runs no scripts, and WhatsApp reads only the first 300 KB.
- **Old pictures linger.** Facebook keeps a picture by its address, so a new picture needs a new file name. Facebook's Sharing Debugger and LinkedIn's Post Inspector fetch a page again; links already shared may keep the old one.
