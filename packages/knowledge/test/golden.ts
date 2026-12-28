/**
 * Retrieval eval (tier 3): each query names the entry a designer would expect in the top 5.
 * The suite fails if recall@5 drops below the recorded baseline. Grow this set from real queries.
 */
export const GOLDEN: [string, string][] = [
  ['art deco gold geometric glamour', 'art-deco'],
  ['about us company trust page', 'about-page-layout'],
  ['arcade crt retro games neon', 'arcade-crt'],
  ['alpine winter cold snow', 'alpine-winter'],
  // Component and flow queries, added 2026-12-11 before passages (knowledge-passages-with-sources).
  ['file tree with folders that open and close using the arrow keys', 'tree-view'],
  ['sortable table columns and pagination for a long list of records', 'data-display-polish'],
  ['select dropdown with typeahead in a form', 'form-input-craft-polish'],
  ['toast after saving with an undo button', 'feedback-and-loading-polish'],
  ['what to show when a list has no items yet', 'application-empty-states'],
  ['table on a phone screen without horizontal scrolling', 'responsive-table-to-cards'],
  ['group form fields into sections, one column', 'form-layout'],
  [
    'first run coach marks and asking for notification permission',
    'onboarding-permissions-notifications-polish',
  ],
  ['account preferences page with sections and save', 'settings-page'],
  ['keyboard shortcut to search every action in the app', 'command-palette'],
  // Aesthetic queries in a designer's words, added 2026-12-12 before the kit rewrite (original-aesthetic-kits).
  // Two missed on the old entries: fintech-trust and cyberpunk.
  ['hopeful eco future with plants, solar panels and community', 'solarpunk'],
  ['thick black borders and hard offset shadows, loud and playful', 'neobrutalism'],
  ['cyan and magenta with greek statues and 90s internet nostalgia', 'vaporwave'],
  ['calm trustworthy banking app', 'fintech-trust'],
  ['squiggles and confetti shapes, 80s italian design group', 'memphis'],
  ['cozy rural countryside, baking and wildflowers', 'cottagecore'],
  ['scholarly old library, tweed, candlelight', 'dark-academia'],
  ['frosted translucent panels over a blurred colourful background', 'glassmorphism'],
  ['neon rain-soaked night city, high tech low life', 'cyberpunk'],
  ['strict grid, one red accent, objective sans-serif poster', 'swiss-international'],
  ['calm scandinavian and japanese minimal, pale wood', 'japandi'],
  ['brass gears and victorian machines', 'steampunk'],
  // The 27 aesthetics added by new-aesthetics (2026-12-12), each queried without its name.
  [
    'European adventure comic with clean even outlines, flat colour and detailed streets',
    'ligne-claire',
  ],
  [
    'tilted 3D toy-model scene of servers and little people showing how a system works',
    'isometric-illustration',
  ],
  [
    '1930s black and white cartoon with bendy noodle arms, gloves and dancing objects',
    'rubber-hose-cartoon',
  ],
  ['hand-painted shopfront lettering with drop shadows, script and gold leaf', 'sign-painting'],
  ['medieval gothic letters used big and sharp for a fashion or metal logo', 'blackletter-revival'],
  [
    'angry political collage of cut-up newspaper photos and mismatched letters at angles',
    'dada-photomontage',
  ],
  [
    'dreamlike vintage engraving collage with hybrid creatures and impossible floating objects',
    'surrealist-collage',
  ],
  [
    'clear water-droplet interface controls that magnify content beneath with shiny moving highlights',
    'refractive-glass',
  ],
  [
    'early 2010s interface with huge thin type, flat coloured square tiles and no chrome',
    'typographic-tiles',
  ],
  [
    'Black futures in space, ancestors, gold adornment and woven pattern as technology',
    'afrofuturism',
  ],
  ['90s rave flyer with melting chrome type and neon green on black', 'acid-graphics'],
  ['surreal nostalgic dream, a door in a bright field, hazy pastel sky', 'dreamcore'],
  ['creepy old digital photo with white text asking if you are lost, eyes', 'weirdcore'],
  ['fine-line spiky symmetrical tattoo ornament, barbed and chrome, dark', 'cybersigilism'],
  ['late-2000s party photos with harsh camera flash, messy and cool', 'indie-sleaze'],
  ['soft pink and cream with ribbon bows, lace, pearls and romance', 'coquette'],
  ['hiking gear look with technical labels, topo maps and safety orange', 'gorpcore'],
  ['90s music magazine with layered, distorted, barely legible typography', 'grunge-type'],
  ['1950s roadside diner with swooping roof, neon script sign and starbursts', 'googie'],
  [
    '1930s sleek rounded corners, chrome, porthole windows and horizontal speed lines',
    'streamline-moderne',
  ],
  [
    'calm grey hardware ui with honest labelled controls and one orange power button',
    'functionalist-product',
  ],
  [
    'warm nordic interior design with light wood, pendant lamps and bold floral textile prints',
    'scandinavian-modern',
  ],
  ['abstract floating geometric shapes, black square and red bars on white', 'suprematism'],
  ['surreal painted film poster with a visual metaphor and hand-drawn title', 'polish-poster'],
  [
    '1960s cuban political screenprint poster with flat colours and multilingual text',
    'tricontinental-poster',
  ],
  [
    'late 60s brazilian album cover with psychedelic lettering and ironic tropical kitsch collage',
    'tropicalia',
  ],
  [
    'silent film set with crooked walls, painted shadows and rough woodcut lettering',
    'german-expressionism',
  ],
  // sector-entries (2026-12-12): each sector by a product in it, without the sector's name.
  ['app to check my bank balance and send money', 'finance'],
  ['book a doctor appointment and refill prescriptions', 'health'],
  ['online shop product page and checkout', 'commerce'],
  ['music festival lineup and tickets app', 'entertainment'],
  ['revision app for school pupils', 'education'],
  ['council website to apply for a parking permit', 'public-services'],
  ['internal admin dashboard for a B2B team', 'work-tools'],
  ['hotel booking and restaurant reservations', 'hospitality'],
  ['fashion and beauty personal brand site', 'lifestyle'],
  ['news site with long-form magazine articles', 'media'],
  // ... and an aesthetic by a sector and a mood, without the aesthetic's name.
  ['hopeful communal public services', 'solarpunk'],
  ['restorative gentle health', 'biophilic-design'],
  ['reassuring dependable finance', 'fintech-trust'],
  ['healing reflective health', 'kintsugi'],
  ['defiant urgent public services', 'tricontinental-poster'],
  ['friendly playful finance', 'claymorphism'],
  // media-bring-in-an-aesthetic (2026-12-12)
  ['signed-in browser tool with a sidebar, tables and an admin dashboard', 'web-app'],
  ['admin dashboard for my saas', 'web-app'],
];
/** 24 of 26 before the kit rewrite (2026-12-12); 26 of 26 after it, 53 of 53 with the new aesthetics; every query hits since. */
export const BASELINE_RECALL_AT_5 = 1;
