---
id: social-image
name: Social image
summary: A fixed-size image glanced at in a fast feed; it has a moment to stop the thumb and one message to land.
reading: glanced
keywords: [social media, social, instagram, facebook, feed post]
canvases:
  - { name: square, width: 1080, height: 1080, fixed: true }
  - { name: portrait, width: 1080, height: 1350, fixed: true }
  - { name: story, width: 1080, height: 1920, fixed: true }
  - { name: link-preview, width: 1200, height: 630, fixed: true }
---

## How it is seen

People scroll past at speed on a phone, so the image is judged small and fast, among many others, often with the sound off and the caption unread. It is seen at three sizes: full width in the feed (a phone's width), much smaller in a profile grid or search results, and smaller again in a notification or a link card. Platforms crop it, add their own interface over the edges and shrink it in previews. A profile grid shows every post at 3:4, so a square loses a quarter of its width and a 4:5 portrait loses its sides; a story keeps roughly the top and bottom 14% of its 1920 (about 270px each) clear for the profile name, the reply bar and the call-to-action button; a link preview is cropped to about 1.91:1 and sits above a line of the page's own title. A carousel is judged on its first frame; only people who swipe see the rest.

## Unit and success

**Unit:** the image, and in a carousel the frame; each is one beat. A single image carries one message. A carousel frame carries one step of a sequence with one thing changing from frame to frame, and still makes sense when saved alone. This is the design-thinking core (the plugin's `design-start/thinking.md`) where most people see only the first frame, in a feed, small, with the caption unread.

**Success:** someone who sees only the image, or only frame one, at thumbnail size knows the offer and has a reason to look further; someone who swipes learns one new thing per frame and ends on the action. Example: frame one of a four-frame carousel announcing a subscription tracker reads "Find every subscription you forgot" with a picture of a calendar full of dates; frames two and three each show one step; frame four says where to start.

**Fails when:** the first frame needs the caption, two messages fight for the focal point, frames repeat each other with new words, or the ask is missing. Example: frame one is a title card with the app's name and a logo, so a person who never swipes learns nothing.

## What it needs

One message the reader can act on (what is offered, what they do, what happens next) and one focal point, readable at thumbnail size. A headline of a few words (about seven or fewer) that carries the message alone, set so large that it is still readable when the whole canvas is drawn as a small thumbnail; the rule thumbnail-text-minimum holds the floor, and a headline well above it is better than one at it. Everything else is support: a line of detail large enough to read at feed width, and fine print only where the law or the offer needs it. A graphic that carries the brand's meaning, not decoration. Words and the focal point kept inside the part every crop shows (the centre of the square and the portrait, the middle of the story between its interface bands, the middle of the link preview), strong contrast between subject and ground, the brand recognisable at a glance, and a version for each canvas rather than one image stretched to fit: the same message, the same words, rearranged for the shape.

## Forms

- **Announcement:** the news, when, and what to do about it. The news is the headline; the date or place is the second thing seen; the action is last and short. An offer, an opening, a launch and a closure are announcements.
- **Quote or claim:** one sentence set large, with its source, and nothing else.
- **Explainer or infographic:** one figure readable at feed size with its values labelled beside it; follow the figures skill, and the explainer-image medium when the image will also stand alone.
- **Carousel:** a set of frames swiped in order (see below).
- **Store listing panels:** a carousel too: the first panel carries the claim or a rating alone, then each panel gives one benefit as a short headline above the app, cropped by the bottom edge.

## Carousels

A carousel is a story told in frames at one canvas, usually the portrait or the square, since every frame must share one aspect ratio. Plan it as a sequence before drawing anything:

- **The first frame makes the promise.** It is the only frame most people see, and in the feed it is a single image: it carries the whole message and a reason to swipe (a number of steps, a question left open, a cut-off line), or it is wasted.
- **Each middle frame does one job** and says it in one headline: a step, a reason, a before and an after. A frame that only repeats or restates the one before is cut. A comparison goes in one frame so no one swipes back.
- **The last frame connects to the action:** what to do, where, by when. It is the one frame allowed to carry a small address or a button-shaped shape.
- **Three to seven frames** are enough for most messages; more is for a tutorial people want to finish. Each frame still has to make sense seen alone, because it may be saved or shown singly.
- **The set shares a frame and changes one thing per frame.** Fix the margins, the type, the logo corner and a position marker (frame 2 of 3) in the same places, and let one thing move: the ground colour, the shape, the figure. A shape that continues across the edge from one frame to the next gives the swipe a reason; it must still make sense where it is cut. Each frame passes the same thumbnail test as a single image, since frames are shown small in the saved view and in the grid.

## What fails

Paragraphs of text, small type, important content near the edges, several competing focal points, pieces that show choices without saying anything, a figure that can be read two ways or decoration that looks like data, texture that merges into one band when shrunk, text over busy art, carousel frames that only repeat, low contrast that disappears on a small screen, and a design that only works at full size. A headline that is large on the canvas and unreadable as a thumbnail. A story whose words sit under the reply bar. A square whose message sits at the sides, where the grid crops it. An image that looks like an app screen or a system notice to borrow trust.

## How to make it

At the layout stage:

1. Write the message before any frame: what the reader should understand, what they do next and what happens after. A piece that only shows options has no message yet. Cut the headline to its fewest words.
2. Let the image's use set the order, not the platform. An ad leads with the offer, an announcement with the news, an explainer with the task broken into steps. Platform presets are optional.
3. Choose a single image or a carousel, and the canvases: by default every canvas listed, because the image is shared in places the maker cannot choose; one, when the person says where it goes.
4. Plan each canvas's arrangement from its shape and keep the words the same: the square stacks the headline over the detail, the portrait gives the headline the most room, the story keeps clear of its top and bottom bands, the link preview sets the headline and the detail side by side and keeps clear of its crop.
5. For an infographic, make one figure readable at feed size, with its values labelled beside it, and follow the figures skill.
6. Make a figure say one thing without ambiguity, and use no marks that suggest a measure the data does not have.

At the direction stage:

7. Tie the artwork to the brand's meaning (an orbit around a coffee bean for monthly delivery), and say so in the placeholder's note.
8. Carry the aesthetic in the type, the figure and the action as well as the artwork.
9. Build each direction from its own markup and figure shapes, not one shared page restyled.
10. Render at feed size and at the smallest grid preview, and check every carousel frame alone and in order. Fix text over busy art, print effects or texture merging into one band, labels shrinking past reading, and content near the frame's edge.

## Bringing in an aesthetic and a sector

The image keeps its message and its order in any aesthetic: a thumb must still stop on the headline. The aesthetic shapes how it is drawn; it does not decide what is said or how large.

An aesthetic usually lands in:

- the ground: colour, paper, pattern or light under everything, as long as the headline's pair holds contrast at thumbnail size;
- the headline's letterforms and its treatment (a brushed word, a cut shape, a stamped line), kept to a few words and large enough that the treatment survives shrinking;
- one big graphic, the focal point, drawn in the aesthetic's vocabulary;
- the frame and the corners, one framing device repeated across a carousel;
- colour: the ground, the headline and one accent, chosen for what each must do at a glance.

Fine ornament, texture and thin lines disappear or merge when shrunk, so give them to the ground at low contrast or leave them out, and give the weight to a few big shapes. A weak aesthetic move at the size of a thumbnail is no move.

The sector's protected zones come in as words that make claims: prices, dates, times, eligibility, doses, rates and the terms of an offer. Set them plainly and high in contrast; the aesthetic stays off the glyphs and out from behind them. Then take the aesthetic to the level the sector allows: a touch where the claim carries weight, themed as the usual level, immersive where the image is itself the brand's story.
