// design-check: a quick check of a rendered page, run in Claude's browser, never in Node and never on the server
// (a design is the user's content, ADR 0009). Paste the whole file into the browser's JavaScript tool on the open
// page at each width, after culori's browser build (scripts/design-check.mjs writes the two as one script); its
// value is the report: { width, findings, unverified, omitted }. Each finding names the
// rule, the element (a CSS selector), what was observed, and a fix. Any finding means the page is not done, except
// corner-fit, which is advice.
// `unverified` lists elements the check could not judge (text on an image, gradient or translucent layer): look at
// those by eye.
//
// Built from packages/checks (src/browser/designCheck.ts and the render detectors) by
// packages/checks/scripts/browser.mjs; do not edit it by hand. Rebuild with npm run build:local.

"use strict";
var __swashDesignCheck = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target2, all) => {
    for (var name in all)
      __defProp(target2, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target2) => (target2 = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target2, "default", { value: mod, enumerable: true }) : target2,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // <define:SWASH_QUICK_RULES>
  var define_SWASH_QUICK_RULES_default;
  var init_define_SWASH_QUICK_RULES = __esm({
    "<define:SWASH_QUICK_RULES>"() {
      define_SWASH_QUICK_RULES_default = { "text-size-relative": { params: { allowedUnits: ["rem", "em", "%"], minimumRem: 0.75 }, detectors: [{ id: "computed-font-size", kind: "rendered", formats: [] }] }, "text-contrast-minimum": { params: { normalRatio: 4.5, largeRatio: 3, largeTextPx: 24, largeBoldTextPx: 18.66 }, detectors: [{ id: "computed-text-contrast", kind: "rendered", formats: [] }] }, "non-text-contrast-minimum": { params: { minimumRatio: 3 }, detectors: [{ id: "computed-non-text-contrast", kind: "rendered", formats: [] }] }, "touch-target-minimum": { params: { minimumPx: 24 }, detectors: [{ id: "computed-target-size", kind: "rendered", formats: [] }] }, "line-length-maximum": { params: { maximumCharacters: 80 }, detectors: [{ id: "rendered-line-length", kind: "rendered", formats: [] }] }, "content-fits": { params: { longFactor: 2, longWordCharacters: 24, translationFactor: 1.4 }, detectors: [{ id: "rendered-content-overflow", kind: "rendered", formats: [] }] }, "fits-the-canvas": { params: { canvases: [{ width: 1920, height: 1080 }, { width: 600, height: 200 }, { width: 600, height: 300 }, { width: 600, height: 400 }, { width: 1600, height: 900 }, { width: 1200, height: 1200 }, { width: 720, height: 1280 }, { width: 1752, height: 2328 }, { width: 552, height: 840 }, { width: 1920, height: 560 }, { width: 300, height: 250 }, { width: 360, height: 216 }, { width: 840, height: 1080 }, { width: 312, height: 408 }, { width: 912, height: 768 }, { width: 576, height: 864 }, { width: 559, height: 794 }, { width: 1200, height: 630 }, { width: 1080, height: 1080 }, { width: 1080, height: 1350 }, { width: 1080, height: 1920 }, { width: 1200, height: 630 }, { width: 1920, height: 1080 }, { width: 1080, height: 1080 }, { width: 1080, height: 1920 }] }, detectors: [{ id: "rendered-fits-canvas", kind: "rendered", formats: [] }] }, "talk-text-minimum": { params: { minimumPx: 40 }, detectors: [{ id: "rendered-talk-text-minimum", kind: "rendered", formats: [] }] }, "thumbnail-text-minimum": { params: { thumbnailWidthPx: 240, minimumPx: 12 }, detectors: [{ id: "rendered-thumbnail-text-minimum", kind: "rendered", formats: [] }] }, "words-hold-on-paper": { params: { cutClearanceIn: 0.125, foldClearanceIn: 0.0625, minimumPt: 6 }, detectors: [{ id: "rendered-words-on-paper", kind: "rendered", formats: [] }] }, "folds-stay-whole": { params: { apartIn: 0.02, alongIn: 0.25 }, detectors: [{ id: "rendered-folds-stay-whole", kind: "rendered", formats: [] }] }, "figure-key-matches-marks": { params: {}, detectors: [{ id: "rendered-figure-key", kind: "rendered", formats: [] }] }, "figure-labels-clear": { params: { overlapPx: 2, paddingPx: 6 }, detectors: [{ id: "rendered-figure-labels", kind: "rendered", formats: [] }] }, "figure-connectors-clear": { params: { insetPx: 2 }, detectors: [{ id: "rendered-figure-connectors", kind: "rendered", formats: [] }] }, "figure-values-match-data": { params: { scaleTolerance: 0.02 }, detectors: [{ id: "rendered-figure-values", kind: "rendered", formats: [] }] } };
    }
  });

  // page:culori/fn
  var require_fn = __commonJS({
    "page:culori/fn"(exports, module) {
      init_define_SWASH_QUICK_RULES();
      module.exports = globalThis.culori;
    }
  });

  // packages/checks/src/browser/designCheck.ts
  var designCheck_exports = {};
  __export(designCheck_exports, {
    designCheck: () => designCheck
  });
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/render/detectors/run.ts
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/render/cap.ts
  init_define_SWASH_QUICK_RULES();
  var RENDER_CAP = 20;

  // packages/checks/src/render/detectors/contentOverflow.ts
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/render/detectors/shared.ts
  init_define_SWASH_QUICK_RULES();
  function empty() {
    return { findings: [], unverified: [] };
  }
  function ancestors(snapshot, element) {
    const result = [element];
    let parent = element.parent;
    while (parent !== null) {
      const next = snapshot[parent];
      if (!next) break;
      result.push(next);
      parent = next.parent;
    }
    return result;
  }
  function disabled(element) {
    return "disabled" in element.attributes || element.attributes["aria-disabled"] === "true";
  }
  function add(result, ruleId, detector, element, observed, message, fix) {
    result.findings.push({ ruleId, detector, selector: element.selector, observed, message, fix });
  }

  // packages/checks/src/render/detectors/contentOverflow.ts
  function contentOverflow(snapshot, width) {
    const out = empty();
    const root = snapshot.find((element) => element.tag === "html");
    if (root?.scroll && root.client && root.scroll.width > root.client.width) {
      const message = `the page is wider than the screen at ${width}px`;
      add(
        out,
        "content-fits",
        "rendered-content-overflow",
        { ...root, selector: "html" },
        message,
        message,
        "Find what is wider than the screen and let it wrap, shrink or scroll inside its own box."
      );
    }
    const reported = /* @__PURE__ */ new Set();
    for (const element of snapshot) {
      if (!element.text || element.textOverflow === "ellipsis") continue;
      for (const clip of ancestors(snapshot, element)) {
        if (!clip.scroll || !clip.client || clip.box.width <= 1 || clip.box.height <= 1) continue;
        const clipsX = clip.overflowX === "hidden" || clip.overflowX === "clip";
        const clipsY = clip.overflowY === "hidden" || clip.overflowY === "clip";
        const crosses = (box) => ({
          x: box.x < clip.box.x || box.x + box.width > clip.box.x + clip.box.width,
          y: box.y < clip.box.y || box.y + box.height > clip.box.y + clip.box.height
        });
        const boxCrosses = crosses(element.box);
        const textCrosses = element.textBounds ? crosses(element.textBounds) : boxCrosses;
        const crossesX = clip === element || boxCrosses.x || textCrosses.x;
        const crossesY = clip === element || boxCrosses.y || textCrosses.y;
        if ((clipsX && clip.scroll.width > clip.client.width && crossesX || clipsY && clip.scroll.height > clip.client.height && crossesY) && !reported.has(clip.selector)) {
          reported.add(clip.selector);
          add(
            out,
            "content-fits",
            "rendered-content-overflow",
            clip,
            "cuts off its content",
            "cuts off its content",
            "Let the box grow with its content or wrap the text; truncate only on purpose, with an ellipsis."
          );
        }
      }
    }
    return out;
  }

  // packages/checks/src/render/detectors/pillBadge.ts
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/render/detectors/tells.ts
  init_define_SWASH_QUICK_RULES();
  var import_fn = __toESM(require_fn(), 1);

  // packages/checks/src/checks/budget.ts
  init_define_SWASH_QUICK_RULES();
  function budgetFindings(rule, detector, noun, occurrences) {
    const maximum = rule.record.params.maximum;
    const unit = (occurrence) => rule.record.budgetPer === "section" ? occurrence.section ?? "" : "";
    const totals = /* @__PURE__ */ new Map();
    const seen = /* @__PURE__ */ new Map();
    for (const occurrence of occurrences) {
      const key = unit(occurrence);
      totals.set(key, (totals.get(key) ?? 0) + 1);
    }
    return occurrences.flatMap((occurrence) => {
      const key = unit(occurrence);
      const count = (seen.get(key) ?? 0) + 1;
      seen.set(key, count);
      if (count <= maximum) return [];
      return [
        {
          ruleId: rule.record.id,
          tier: rule.record.tier,
          layer: rule.layer,
          detector,
          location: occurrence.location,
          observed: occurrence.observed,
          // Every budgeted rule is a named default: the finding names it as one and asks for a reason or another
          // choice, never says "don't" (ADR 0016).
          message: `${totals.get(key)} ${totals.get(key) === 1 ? noun[0] : noun[1]} ${rule.record.budgetPer === "section" ? "in this section" : "on this page"}, a common default of generated design (the budget is ${maximum}); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice`
        }
      ];
    });
  }

  // packages/checks/src/render/detectors/tells.ts
  (0, import_fn.useMode)(import_fn.modeRgb);
  (0, import_fn.useMode)(import_fn.modeLrgb);
  (0, import_fn.useMode)(import_fn.modeOklab);
  var oklch = (0, import_fn.useMode)(import_fn.modeOklch);
  var snapshotOklch = (colour) => oklch({ mode: "rgb", r: colour.r / 255, g: colour.g / 255, b: colour.b / 255 });
  var painted = (e) => e.backgroundColor.a > 0;
  var border = (e) => Object.values(e.border).filter(
    (b) => b.width > 0 && b.colour.a > 0 && !["none", "hidden"].includes(b.style)
  );
  var sameColour = (a, b) => a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
  var notCards = /* @__PURE__ */ new Set(["html", "body", "main", "nav", "header", "footer", "aside"]);
  var blockContent = /* @__PURE__ */ new Set([
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "div",
    "ul",
    "ol",
    "dl",
    "figure",
    "table",
    "form",
    "section",
    "article",
    "blockquote",
    "img",
    "picture"
  ]);
  function card(snapshot, e) {
    const parent = e.parent === null ? void 0 : snapshot[e.parent];
    const index = snapshot.indexOf(e);
    if (!parent || notCards.has(e.tag) || !snapshot.some((child) => child.parent === index && blockContent.has(child.tag)) || e.box.width >= parent.box.width || !Object.values(e.padding).some((n) => n > 0))
      return false;
    const ancestor = ancestors(snapshot, parent).find(painted);
    return border(e).length === Object.keys(e.border).length || e.boxShadow !== "none" || painted(e) && (!ancestor || !sameColour(e.backgroundColor, ancestor.backgroundColor));
  }
  function hue(colour, range, chroma = 0) {
    if (colour.a === 0) return false;
    const c = snapshotOklch(colour);
    return c.h !== void 0 && c.h >= (range[0] ?? 0) && c.h <= (range[1] ?? 0) && c.c >= chroma;
  }
  function dominantColour(snapshot) {
    const area = /* @__PURE__ */ new Map();
    const add2 = (colour, amount) => {
      const key = `${colour.r},${colour.g},${colour.b}`;
      area.set(key, { colour, area: (area.get(key)?.area ?? 0) + amount });
    };
    for (const e of snapshot.filter(painted)) {
      const amount = e.box.width * e.box.height;
      add2(e.backgroundColor, amount);
      const beneath = ancestors(snapshot, e).slice(1).find(painted);
      if (beneath) add2(beneath.backgroundColor, -amount);
    }
    return [...area.values()].reduce(
      (best, item) => !best || item.area > best.area ? item : best,
      void 0
    )?.colour;
  }
  function creamWithGreenOrMarigold(snapshot, params) {
    const body = snapshot.find((e) => e.tag === "body" && painted(e));
    const dominant = dominantColour(snapshot);
    const isCream = (c) => c !== void 0 && snapshotOklch(c).l >= params.creamMinimumLightness && hue(c, params.creamHues, params.creamMinimumChroma);
    if (!isCream(body?.backgroundColor) && !isCream(dominant)) return void 0;
    const deepGreen = (c) => hue(c, params.deepGreenHues, params.deepGreenMinimumChroma) && snapshotOklch(c).l < params.deepGreenMaximumLightness;
    const marigold = (c) => hue(c, params.marigoldHues, params.marigoldMinimumChroma);
    return snapshot.find(
      (e) => painted(e) && (deepGreen(e.backgroundColor) || marigold(e.backgroundColor)) || e.text.trim() !== "" && (deepGreen(e.color) || marigold(e.color))
    );
  }
  function namedDefault(matches, noun, params, ruleId, detector) {
    const rule = {
      record: { id: ruleId, tier: "style", budgetPer: "page", params },
      layer: "shipped"
    };
    const findings = budgetFindings(
      rule,
      detector,
      noun,
      matches.map((e) => ({ location: { page: "", selector: e.selector }, observed: e.selector }))
    );
    return {
      ...empty(),
      findings: findings.map((f) => ({
        ruleId,
        detector,
        selector: "selector" in f.location ? f.location.selector : "",
        observed: f.observed,
        message: f.message,
        // A named default is a habit, not a fault: the fix is a reason or another choice, never a ban (ADR 0016).
        fix: "Keep it only where the brand, the aesthetic, the sector or the brief calls for it, and record that reason in design/reasons.md; otherwise make another choice."
      }))
    };
  }
  function tells(snapshot, params, ruleId, detector) {
    const cards = snapshot.filter((e) => card(snapshot, e));
    let matches = [];
    let noun;
    if (ruleId === "card-row-three") {
      noun = ["row of three equal cards", "rows of three equal cards"];
      matches = snapshot.filter((parent) => {
        const index = snapshot.indexOf(parent);
        const children = snapshot.filter((e) => e.parent === index);
        const first = children[0];
        return first !== void 0 && children.length === params.rowSize && children.every((e) => cards.includes(e)) && children.every(
          (e) => e.box.y === first.box.y && Math.round(e.box.width) === Math.round(first.box.width)
        );
      });
    } else if (ruleId === "card-in-card") {
      noun = ["card inside a card", "cards inside cards"];
      matches = cards.filter(
        (e) => ancestors(snapshot, e).slice(1).some((a) => cards.includes(a))
      );
    } else if (ruleId === "card-side-bar") {
      noun = ["card with a coloured side bar", "cards with a coloured side bar"];
      matches = cards.filter((e) => border(e).length === 1);
    } else if (ruleId === "card-shadow-most") {
      noun = ["page with shadows on most cards", "pages with shadows on most cards"];
      const shadowed = cards.filter((e) => e.boxShadow !== "none");
      if (cards.length >= params.minimumCards && shadowed.length / cards.length > params.maximumShare && shadowed[0])
        matches = [shadowed[0]];
    } else {
      noun = [
        "cream or orange wash with green or marigold accents",
        "cream or orange washes with green or marigold accents"
      ];
      const body = snapshot.find((e) => e.tag === "body" && painted(e));
      const ground = body ?? snapshot.filter(painted).reduce(
        (best, e) => !best || e.box.width * e.box.height > best.box.width * best.box.height ? e : best,
        void 0
      );
      const accent = snapshot.find(
        (e) => (e.tag === "a" || e.tag === "button" || e.attributes.role === "button") && (hue(e.color, params.accentHues) || hue(e.backgroundColor, params.accentHues))
      );
      const measured = creamWithGreenOrMarigold(snapshot, params);
      if (ground && accent && hue(ground.backgroundColor, params.washHues, params.washMinimumChroma))
        matches = [accent];
      else if (measured) matches = [measured];
    }
    return namedDefault(matches, noun, params, ruleId, detector);
  }

  // packages/checks/src/render/detectors/pillBadge.ts
  var operated = /* @__PURE__ */ new Set([
    "a",
    "button",
    "summary",
    "label",
    "input",
    "select",
    "option",
    "textarea"
  ]);
  var operatedRoles = /* @__PURE__ */ new Set([
    "button",
    "tab",
    "option",
    "menuitem",
    "checkbox",
    "radio",
    "switch",
    "link",
    "status"
  ]);
  var stateAttributes = [
    "aria-selected",
    "aria-pressed",
    "aria-checked",
    "aria-current",
    "aria-live"
  ];
  var COUNT = /^[+-]?\d[\d,.]*\s?[kKmM]?\+?$/;
  var NOT_LABELS = /* @__PURE__ */ new Set(["html", "body", "h1", "h2", "h3", "h4", "h5", "h6", ...operated]);
  var wordsIn = (text) => text.split(" ").filter(Boolean).length;
  var fewWords = (text, maximum) => wordsIn(text) >= 1 && wordsIn(text) <= maximum;
  var painted2 = (e) => e.backgroundColor.a > 0;
  var outlined = (e) => Object.values(e.border).every(
    (b) => b.width > 0 && b.colour.a > 0 && !["none", "hidden"].includes(b.style)
  );
  function textOf(snapshot, children, index) {
    const own = snapshot[index]?.text ?? "";
    const inner = (children.get(index) ?? []).map((i) => textOf(snapshot, children, i));
    return [own, ...inner].join(" ").replace(/\s+/g, " ").trim();
  }
  var carriesState = (snapshot, e) => ancestors(snapshot, e).some(
    (a) => operated.has(a.tag) || operatedRoles.has(a.attributes.role ?? "") || stateAttributes.some((name) => name in a.attributes)
  );
  var shape = (e) => [
    Math.round(e.fontSize),
    e.fontWeight,
    Math.round(e.box.height),
    Math.round(e.borderRadius ?? 0)
  ].join("|");
  function pillBadge(snapshot, params, ruleId, detector) {
    const children = /* @__PURE__ */ new Map();
    for (const [i, e] of snapshot.entries())
      if (e.parent !== null) children.set(e.parent, [...children.get(e.parent) ?? [], i]);
    const looksLikeOne = (e, index) => {
      const radius = e.borderRadius ?? 0;
      return !NOT_LABELS.has(e.tag) && (painted2(e) || outlined(e)) && e.box.height <= params.maximumHeight && (radius >= e.box.height * params.pillRadiusShare || // A small rounded label hugs its text; a callout or a card with a short line does not.
      radius > 0 && e.fontSize <= params.maximumBadgeFontSize && e.box.height <= params.maximumBadgeHeightPerFontSize * e.fontSize) && // Last: the text of a box is the dearest thing to read.
      fewWords(textOf(snapshot, children, index), params.maximumWords);
    };
    const candidates = snapshot.filter(looksLikeOne);
    const pills = candidates.filter(
      (e) => !ancestors(snapshot, e).slice(1).some((a) => candidates.includes(a))
    );
    const matches = pills.filter(
      (e) => !carriesState(snapshot, e) && !COUNT.test(textOf(snapshot, children, snapshot.indexOf(e))) && !pills.some((other) => other !== e && shape(other) === shape(e))
    );
    return namedDefault(matches, ["pill or badge", "pills or badges"], params, ruleId, detector);
  }

  // packages/checks/src/render/detectors/cornerFit.ts
  init_define_SWASH_QUICK_RULES();
  var MEDIA = /* @__PURE__ */ new Set(["img", "video", "canvas"]);
  var WHITE = { r: 255, g: 255, b: 255, a: 1 };
  var whole = (n) => Math.round(n);
  function shadows(boxShadow) {
    if (boxShadow === "none") return false;
    return boxShadow.split(/,(?![^(]*\))/).some(
      (layer) => !/rgba\([^)]*,\s*0\)|\/\s*0\)/.test(layer) && /(^|\s)-?(?!0px)[\d.]+px/.test(layer.replace(/\([^)]*\)/g, ""))
    );
  }
  function drawn(snapshot, e) {
    if (MEDIA.has(e.tag) || e.backgroundImage !== "none" || shadows(e.boxShadow)) return true;
    const outlined2 = Object.values(e.border).every(
      (b2) => b2.width > 0 && b2.colour.a > 0 && !["none", "hidden"].includes(b2.style)
    );
    if (outlined2) return true;
    if (e.backgroundColor.a === 0) return false;
    const behind = ancestors(snapshot, e).slice(1).find((a2) => a2.backgroundColor.a > 0)?.backgroundColor ?? WHITE;
    const { r, g, b, a } = e.backgroundColor;
    return a < 1 || r !== behind.r || g !== behind.g || b !== behind.b;
  }
  function inset(outer, inner, corner) {
    const left = inner.box.x - outer.box.x;
    const top = inner.box.y - outer.box.y;
    const right = outer.box.x + outer.box.width - (inner.box.x + inner.box.width);
    const bottom = outer.box.y + outer.box.height - (inner.box.y + inner.box.height);
    return [corner === 0 || corner === 3 ? left : right, corner < 2 ? top : bottom];
  }
  function rounded(e, radius) {
    return radius >= 1 && 2 * radius <= Math.min(e.box.width, e.box.height) - 1;
  }
  function runsAlongASide(outer, inner, near) {
    const [left, top] = inset(outer, inner, 0);
    const [right, bottom] = inset(outer, inner, 2);
    const across = left <= near && right <= near;
    const down = top <= near && bottom <= near;
    return across || down;
  }
  function largestCorner(snapshot, params) {
    if (params.largestPx !== void 0) return params.largestPx;
    const shown = snapshot.flatMap(
      (e) => drawn(snapshot, e) ? (e.corners ?? []).filter((radius) => rounded(e, radius)) : []
    );
    return shown.reduce((a, b) => Math.max(a, b), params.unstatedLargestPx);
  }
  function nearestAtCorners(snapshot, params) {
    const shown = snapshot.map((e) => e.tag !== "html" && e.tag !== "body" && drawn(snapshot, e));
    const found = /* @__PURE__ */ new Map();
    snapshot.forEach((e, inner) => {
      if (!shown[inner] || Math.min(e.box.width, e.box.height) < params.minSidePx) return;
      for (let at = e.parent; at !== null; at = snapshot[at]?.parent ?? null) {
        const outer = snapshot[at];
        if (!shown[at]) continue;
        const corners = found.get(at) ?? [];
        for (let corner = 0; corner < 4; corner++) {
          const [dx, dy] = inset(outer, e, corner);
          if (dx < -1 || dy < -1) continue;
          const far = Math.max(dx, dy);
          if (!corners[corner] || far < corners[corner].far)
            corners[corner] = { inner, near: Math.min(dx, dy), far };
        }
        found.set(at, corners);
      }
    });
    return found;
  }
  function cornerFit(snapshot, params) {
    const out = empty();
    const largest = largestCorner(snapshot, params);
    const against = nearestAtCorners(snapshot, params);
    const suggested = /* @__PURE__ */ new Map();
    for (const at of [...against.keys()].sort((a, b) => b - a)) {
      const outer = snapshot[at];
      if (MEDIA.has(outer.tag)) continue;
      const compared = (against.get(at) ?? []).flatMap((found, corner) => {
        const radius = outer.corners?.[corner] ?? 0;
        if (!found || !rounded(outer, radius)) return [];
        if (found.near < params.minGapPx || found.far > params.nearPx) return [];
        const inner = snapshot[found.inner];
        if (!runsAlongASide(outer, inner, params.nearPx)) return [];
        const drawnCorner = inner.corners?.[corner] ?? 0;
        if (drawnCorner >= 1 && !rounded(inner, drawnCorner)) return [];
        const inside2 = suggested.get(found.inner) ?? drawnCorner;
        if (inside2 < 1 || found.near > params.nearRadii * inside2) return [];
        const low = Math.min(inside2 + found.near, largest);
        const high = Math.min(inside2 + found.far, largest);
        const fits = radius >= low - params.tolerancePx && radius <= high + params.tolerancePx || // At or past the largest, where the layers want at least that much.
        radius >= largest - params.tolerancePx && inside2 + found.far >= largest - params.tolerancePx;
        return [{ fits, radius, inside: inside2, low, gap: found.near, selector: inner.selector }];
      });
      if (!compared.length || compared.some((c) => c.fits)) continue;
      const worst = compared.reduce(
        (a, b) => Math.abs(b.radius - b.low) > Math.abs(a.radius - a.low) ? b : a
      );
      suggested.set(at, worst.low);
      const [now, fit, inside, gap] = [worst.radius, worst.low, worst.inside, worst.gap].map(whole);
      const capped = worst.inside + worst.gap > largest ? `, held at the largest, ${largest}px` : "";
      add(
        out,
        "corner-fit",
        "rendered-corner-fit",
        outer,
        `${now}px corners; ${worst.selector} sits ${gap}px inside`,
        `Its ${now}px corners don't fit ${worst.selector}, ${gap}px inside it with ${inside}px corners: the two curves don't run together.`,
        `Advice: give it ${fit}px corners (the inner corner plus the space between${capped}), written as that sum in the project's styling; keep ${now}px if the design chooses it.`
      );
    }
    out.findings.reverse();
    return out;
  }

  // packages/checks/src/render/detectors/lineLength.ts
  init_define_SWASH_QUICK_RULES();
  function lineLength(snapshot, params) {
    const out = empty();
    for (const e of snapshot) {
      if (!e.text || !e.wraps || e.averageCharacterWidth <= 0) continue;
      const count = Math.round(
        (e.box.width - e.padding.left - e.padding.right - e.border.left.width - e.border.right.width) / e.averageCharacterWidth
      );
      if (count > params.maximumCharacters)
        add(
          out,
          "line-length-maximum",
          "rendered-line-length",
          e,
          `about ${count} characters a line`,
          `Line length is about ${count} characters, above the maximum of ${params.maximumCharacters}.`,
          `Narrow the text's measure (a max-width of about 65ch) so lines stay under ${params.maximumCharacters} characters.`
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/nonTextContrast.ts
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/render/detectors/background.ts
  init_define_SWASH_QUICK_RULES();
  var WHITE2 = { r: 255, g: 255, b: 255, a: 1 };
  function over(top, bottom) {
    return {
      r: top.r * top.a + bottom.r * (1 - top.a),
      g: top.g * top.a + bottom.g * (1 - top.a),
      b: top.b * top.a + bottom.b * (1 - top.a),
      a: 1
    };
  }
  function background(snapshot, element) {
    const chain = ancestors(snapshot, element);
    if (chain.some((e) => "data-swash-placeholder" in e.attributes))
      return { reason: "background is a placeholder for a picture still to come" };
    if (chain.some((e) => e.opacity < 1)) return { reason: "element or an ancestor is translucent" };
    const layers2 = [];
    for (const e of chain) {
      if (e.backgroundImage !== "none") return { reason: "background is an image or gradient" };
      layers2.push(e.backgroundColor);
      if (e.backgroundColor.a >= 1) break;
    }
    return { colour: layers2.reverse().reduce((base, layer) => over(layer, base), WHITE2) };
  }

  // packages/checks/src/render/detectors/contrast.ts
  init_define_SWASH_QUICK_RULES();
  var ROUNDING = 100;
  function luminance(c) {
    const linear = (v) => {
      const n = v / 255;
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
  }
  function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * ROUNDING) / ROUNDING;
  }
  function hex(c) {
    return "#" + [c.r, c.g, c.b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
  }

  // packages/checks/src/render/detectors/nonTextContrast.ts
  function nonTextContrast(snapshot, params) {
    const out = empty(), rule = "non-text-contrast-minimum";
    for (const e of snapshot) {
      if (disabled(e) || !(["textarea", "select"].includes(e.tag) || e.tag === "input" && ![
        "hidden",
        "button",
        "submit",
        "reset",
        "checkbox",
        "radio",
        "range",
        "color",
        "file",
        "image"
      ].includes(e.attributes.type ?? "text")))
        continue;
      const own = background(snapshot, e);
      if ("reason" in own) {
        out.unverified.push({ ruleId: rule, selector: e.selector, reason: own.reason });
        continue;
      }
      const parent = e.parent === null ? void 0 : snapshot[e.parent];
      const bg = background(snapshot, parent ?? e);
      if ("reason" in bg) {
        out.unverified.push({ ruleId: rule, selector: e.selector, reason: bg.reason });
        continue;
      }
      const borders = Object.values(e.border).filter(
        (b) => b.width > 0 && !["none", "hidden"].includes(b.style)
      );
      const edge = borders.map((border2) => over(border2.colour, bg.colour)).reduce(
        (best, colour) => contrast(colour, bg.colour) > contrast(best, bg.colour) ? colour : best,
        bg.colour
      );
      const fill = over(e.backgroundColor, bg.colour);
      const edgeRatio = contrast(edge, bg.colour), fillRatio = contrast(fill, bg.colour);
      if (Math.max(edgeRatio, fillRatio) < params.minimumRatio)
        add(
          out,
          rule,
          "computed-non-text-contrast",
          e,
          `${edgeRatio.toFixed(2)} (border ${hex(edge)} on ${hex(bg.colour)})`,
          `Control contrast is ${Math.max(edgeRatio, fillRatio).toFixed(2)}, below the minimum of ${params.minimumRatio}.`,
          `Give the control a border or fill that reaches ${params.minimumRatio}:1 against what is around it.`
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/targetSize.ts
  init_define_SWASH_QUICK_RULES();
  var ROLES = /* @__PURE__ */ new Set([
    "button",
    "link",
    "checkbox",
    "radio",
    "switch",
    "menuitem",
    "option",
    "tab",
    "slider",
    "spinbutton",
    "combobox",
    "textbox"
  ]);
  function target(e) {
    return !disabled(e) && (e.tag === "a" && "href" in e.attributes || ["button", "select", "textarea", "summary"].includes(e.tag) || e.tag === "input" && e.attributes.type !== "hidden" || ROLES.has(e.attributes.role ?? "") || "tabindex" in e.attributes && Number(e.attributes.tabindex) >= 0);
  }
  function targetSize(snapshot, params) {
    const out = empty();
    const targets = snapshot.filter(target);
    const small = (e) => e.box.width < params.minimumPx || e.box.height < params.minimumPx;
    for (const e of targets) {
      const parent = e.parent === null ? void 0 : snapshot[e.parent];
      if (!small(e) || e.tag === "a" && !!parent?.text) continue;
      const x = e.box.x + e.box.width / 2, y = e.box.y + e.box.height / 2, radius = params.minimumPx / 2;
      const crowded = targets.some((other) => {
        if (other === e) return false;
        const b = other.box;
        const dx = Math.max(b.x - x, 0, x - (b.x + b.width)), dy = Math.max(b.y - y, 0, y - (b.y + b.height));
        if (Math.hypot(dx, dy) <= radius) return true;
        return small(other) && Math.hypot(x - (b.x + b.width / 2), y - (b.y + b.height / 2)) <= params.minimumPx;
      });
      const size = `${Math.round(e.box.width)} x ${Math.round(e.box.height)}`;
      if (crowded)
        add(
          out,
          "touch-target-minimum",
          "computed-target-size",
          e,
          size,
          `Target is ${size}, below the minimum of ${params.minimumPx}px without enough clear space.`,
          `Make the target at least ${params.minimumPx} x ${params.minimumPx}px, or give it that much clear space.`
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/textContrast.ts
  init_define_SWASH_QUICK_RULES();
  var BOLD_WEIGHT = 700;
  function textContrast(snapshot, params) {
    const out = empty(), rule = "text-contrast-minimum";
    for (const e of snapshot) {
      if (!e.text || disabled(e)) continue;
      const words = e.svgWords;
      if (words && "unknown" in words) {
        out.unverified.push({ ruleId: rule, selector: e.selector, reason: words.unknown });
        continue;
      }
      const behind = words?.svg === void 0 || words.svg === null ? e : snapshot[words.svg] ?? e;
      const bg = words?.beneath ? { colour: words.beneath } : background(snapshot, behind);
      if ("reason" in bg) {
        out.unverified.push({ ruleId: rule, selector: e.selector, reason: bg.reason });
        continue;
      }
      const fg = over(words?.fill ?? e.color, bg.colour), ratio = contrast(fg, bg.colour);
      const large = e.fontSize >= params.largeTextPx || e.fontSize >= params.largeBoldTextPx && e.fontWeight >= BOLD_WEIGHT;
      const minimum = large ? params.largeRatio : params.normalRatio;
      if (ratio < minimum)
        add(
          out,
          rule,
          "computed-text-contrast",
          e,
          `${ratio.toFixed(2)} (${hex(fg)} on ${hex(bg.colour)})`,
          `Text contrast is ${ratio.toFixed(2)}, below the minimum of ${minimum} for ${large ? "large" : "body"} text.`,
          `Change the text or its background colour until the pair reaches ${minimum}:1; the contrast tool gives the nearest passing colour.`
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/textSize.ts
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/rootSize.ts
  init_define_SWASH_QUICK_RULES();
  var DEFAULT_ROOT_PX = 16;

  // packages/checks/src/render/detectors/textSize.ts
  var printed = (e) => "data-flat" in e.attributes;
  function textSize(snapshot, params) {
    const out = empty();
    for (const e of snapshot) {
      if (!e.text || ancestors(snapshot, e).some((a) => ["sup", "sub", "svg"].includes(a.tag) || printed(a)))
        continue;
      if (e.fontSize < params.minimumRem * DEFAULT_ROOT_PX)
        add(
          out,
          "text-size-relative",
          "computed-font-size",
          e,
          `${e.fontSize}px (${e.fontSize / DEFAULT_ROOT_PX}rem)`,
          `Text size is ${e.fontSize}px, below the minimum of ${params.minimumRem}rem.`,
          `Set this text to at least ${params.minimumRem}rem (${params.minimumRem * DEFAULT_ROOT_PX}px), from the type scale.`
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/headingHasContent.ts
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/render/detectors/textOverlap.ts
  init_define_SWASH_QUICK_RULES();
  var IMAGE_TAGS = ["img", "svg", "video", "canvas", "picture"];
  var isAncestor = (snapshot, a, b) => a !== b && ancestors(snapshot, b).includes(a);
  function intersection(a, b) {
    const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
    return width > 0 && height > 0 ? { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), width, height } : null;
  }
  var emBoxes = (e) => (e.textLines ?? []).map((line) => {
    const trim = Math.max(0, (line.height - e.fontSize) / 2);
    return { x: line.x, y: line.y + trim, width: line.width, height: line.height - 2 * trim };
  });
  function covered(snapshot, page, lower, upper, point) {
    const stack = page.stackAt(point.x, point.y).map((index) => snapshot[index]);
    const at = (element) => {
      const node = ancestors(snapshot, element).find((candidate) => stack.includes(candidate));
      return node ? { index: stack.indexOf(node), self: node === element } : null;
    };
    const lowerAt = at(lower);
    const upperAt = at(upper);
    if (!lowerAt || !upperAt) return false;
    const [top, bottom] = lowerAt.index > upperAt.index ? [upperAt, lowerAt] : [lowerAt, upperAt];
    const bottomElement = bottom === lowerAt ? lower : upper;
    return stack.slice(top.self ? top.index + 1 : top.index, bottom.index).some(
      (layer) => layer !== void 0 && !isAncestor(snapshot, layer, bottomElement) && (layer.backgroundColor.a >= 1 || layer.backgroundImage !== "none")
    );
  }
  function textOverlap(snapshot, page, { overlapShare, minimumOverlapPx }) {
    const out = empty();
    const rule = "text-overlap";
    const detector = "rendered-text-overlap";
    const texts = snapshot.filter((e) => e.textLines?.length && e.textBounds);
    const lines = new Map(texts.map((e) => [e, emBoxes(e)]));
    const images = snapshot.filter((e) => IMAGE_TAGS.includes(e.tag) && !texts.includes(e));
    const reported = /* @__PURE__ */ new Set();
    const collides = (line, rect) => {
      const hit = intersection(line, rect);
      if (!hit || hit.width < minimumOverlapPx) return null;
      return hit.height >= overlapShare * Math.min(line.height, rect.height) ? hit : null;
    };
    const centre = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    for (const [i, a] of texts.entries()) {
      for (const b of texts.slice(i + 1)) {
        if (!a.textBounds || !b.textBounds || !intersection(a.textBounds, b.textBounds)) continue;
        const hit = (lines.get(a) ?? []).flatMap((line) => (lines.get(b) ?? []).map((other) => collides(line, other))).find((found) => found !== null);
        if (!hit || covered(snapshot, page, a, b, centre(hit))) continue;
        reported.add(a.selector);
        add(
          out,
          rule,
          detector,
          a,
          `overlaps the text of ${b.selector}`,
          `Text runs into the text of ${b.selector}.`,
          "Give each its own space: remove the negative margin, offset or absolute position that stacks them."
        );
      }
      if (reported.has(a.selector)) continue;
      for (const image of images) {
        const across = (lines.get(a) ?? []).filter((line) => intersection(line, image.box));
        const inside = (line) => line.x >= image.box.x && line.y >= image.box.y && line.x + line.width <= image.box.x + image.box.width && line.y + line.height <= image.box.y + image.box.height;
        const hit = across.map((line) => collides(line, image.box)).find((found) => found !== null);
        if (!hit || across.every(inside) || covered(snapshot, page, a, image, centre(hit))) continue;
        reported.add(a.selector);
        add(
          out,
          rule,
          detector,
          a,
          `runs into the image ${image.selector}`,
          `Text runs across the edge of the image ${image.selector}.`,
          "Give the text and the image their own space, or set the text wholly on the image with a scrim behind it."
        );
        break;
      }
    }
    return out;
  }

  // packages/checks/src/render/detectors/headingHasContent.ts
  var SECTIONING = ["section", "article", "aside", "nav", "main", "body", "dialog"];
  var DEFAULT_ARIA_LEVEL = 2;
  function headingLevel(e) {
    const tag = /^h([1-6])$/.exec(e.tag);
    if (tag) return Number(tag[1]);
    return e.attributes.role === "heading" ? Number(e.attributes["aria-level"] ?? DEFAULT_ARIA_LEVEL) : 0;
  }
  var isAncestor2 = (snapshot, a, b) => a !== b && ancestors(snapshot, b).includes(a);
  var isContent = (e) => !!e.text || IMAGE_TAGS.includes(e.tag) || ["input", "button", "select", "textarea", "table", "iframe"].includes(e.tag) || /url\(/.test(e.backgroundImage);
  function closesTile(snapshot, heading, index) {
    const tile = ancestors(snapshot, heading).find(
      (a) => a !== heading && ["article", "li"].includes(a.tag)
    );
    return !!tile && snapshot.slice(0, index).some(
      (e) => isAncestor2(snapshot, tile, e) && !isAncestor2(snapshot, e, heading) && isContent(e)
    );
  }
  function headingHasContent(snapshot, page) {
    const out = empty();
    for (const [i, heading] of snapshot.entries()) {
      const level = headingLevel(heading);
      if (!level) continue;
      const section = ancestors(snapshot, heading).find(
        (a) => a !== heading && SECTIONING.includes(a.tag)
      );
      let found = false;
      for (const next of snapshot.slice(i + 1)) {
        if (isAncestor2(snapshot, heading, next)) continue;
        if (section && !isAncestor2(snapshot, section, next)) break;
        const nextLevel = headingLevel(next);
        if (nextLevel && nextLevel <= level) break;
        if (nextLevel || isContent(next)) {
          found = true;
          break;
        }
      }
      if (!found && !closesTile(snapshot, heading, i))
        add(
          out,
          "heading-has-content",
          "rendered-heading-content",
          heading,
          "nothing follows it in its section",
          `The heading "${page.textOf(i)}" has nothing under it.`,
          "Put the section's content under this heading, or remove the heading until there is content."
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/fitsTheCanvas.ts
  init_define_SWASH_QUICK_RULES();
  var SLACK = 1;
  var isSlide = (e, canvas) => !["html", "body"].includes(e.tag) && Math.abs(e.box.width - canvas.width) <= SLACK && Math.abs(e.box.height - canvas.height) <= SLACK;
  function fitsTheCanvas(snapshot, params, width, height) {
    const out = empty();
    const canvas = params.canvases.find((c) => c.width === width && c.height === height);
    if (!canvas) return out;
    const slides = snapshot.filter((e) => isSlide(e, canvas));
    for (const slide of slides) {
      const spills = snapshot.some((e) => {
        if (e === slide || !e.text || !ancestors(snapshot, e).includes(slide)) return false;
        const box = e.textBounds ?? e.box;
        return box.x < slide.box.x - SLACK || box.y < slide.box.y - SLACK || box.x + box.width > slide.box.x + slide.box.width + SLACK || box.y + box.height > slide.box.y + slide.box.height + SLACK;
      });
      if (spills)
        add(
          out,
          "fits-the-canvas",
          "rendered-fits-canvas",
          slide,
          "content runs past the canvas",
          "This slide's content runs past the edge of its canvas.",
          "Cut the content, shrink it or split it over another slide so it all sits inside the canvas."
        );
    }
    const root = snapshot.find((e) => e.tag === "html");
    if (!slides.length && root?.scroll && (root.scroll.height > canvas.height + SLACK || root.scroll.width > width + SLACK))
      add(
        out,
        "fits-the-canvas",
        "rendered-fits-canvas",
        { ...root, selector: "html" },
        "the page scrolls past its canvas",
        "The page is larger than its canvas, so it scrolls.",
        "Size the artifact to the canvas and cut or shrink what does not fit; a fixed canvas never scrolls."
      );
    return out;
  }

  // packages/checks/src/render/detectors/talkTextMinimum.ts
  init_define_SWASH_QUICK_RULES();
  function talkTextMinimum(snapshot, params) {
    const out = empty();
    if (snapshot.find((e) => e.tag === "html")?.attributes["data-reading"] !== "talk") return out;
    for (const e of snapshot) {
      if (!e.text) continue;
      if (ancestors(snapshot, e).some((a) => a.tag === "svg")) {
        out.unverified.push({
          ruleId: "talk-text-minimum",
          selector: e.selector,
          reason: "Text in a drawing is scaled by its viewBox: look at its size on the slide."
        });
        continue;
      }
      if (e.fontSize < params.minimumPx)
        add(
          out,
          "talk-text-minimum",
          "rendered-talk-text-minimum",
          e,
          `${e.fontSize}px`,
          `Text on a talk slide is ${e.fontSize}px, below the minimum of ${params.minimumPx}px.`,
          `Make this text at least ${params.minimumPx}px, or move it to the speaker's notes, or cut it.`
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/thumbnailTextMinimum.ts
  init_define_SWASH_QUICK_RULES();
  function thumbnailTextMinimum(snapshot, params) {
    const out = empty();
    const root = snapshot.find((e) => e.tag === "html");
    if (root?.attributes["data-reading"] !== "glance") return out;
    const width = root.box.width;
    const scale = params.thumbnailWidthPx / width;
    const headlines = snapshot.filter(
      (e) => e.text && [e, ...ancestors(snapshot, e)].some((a) => "data-headline" in a.attributes)
    );
    if (!headlines.length)
      out.unverified.push({
        ruleId: "thumbnail-text-minimum",
        selector: "html",
        reason: "No visible element is marked data-headline, so no headline was judged."
      });
    for (const e of headlines) {
      if (ancestors(snapshot, e).some((a) => a.tag === "svg")) {
        out.unverified.push({
          ruleId: "thumbnail-text-minimum",
          selector: e.selector,
          reason: "Text in a drawing is scaled by its viewBox: look at the image at thumbnail size."
        });
        continue;
      }
      const shown = e.fontSize * scale;
      if (shown < params.minimumPx)
        add(
          out,
          "thumbnail-text-minimum",
          "rendered-thumbnail-text-minimum",
          e,
          `${e.fontSize}px, ${shown.toFixed(1)}px at a ${params.thumbnailWidthPx}px thumbnail`,
          `The headline is ${shown.toFixed(1)}px once the image is shrunk to ${params.thumbnailWidthPx}px wide, below the minimum of ${params.minimumPx}px.`,
          `Make the headline at least ${Math.ceil(params.minimumPx / scale)}px on this ${width}px canvas, or cut words until it fits that large.`
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/figures.ts
  init_define_SWASH_QUICK_RULES();
  var SHAPES = ["rect", "circle", "ellipse"];
  var attr = (e, name) => e.attributes[name];
  var has = (e, name) => name in e.attributes;
  function figures(snapshot) {
    return snapshot.filter((e) => has(e, "data-figure")).map((root) => ({
      root,
      members: snapshot.filter((e) => e !== root && ancestors(snapshot, e).includes(root))
    }));
  }
  var paint = (e) => `${e.fill ?? ""} | ${e.stroke ?? ""}`;
  function figureKey(snapshot) {
    const out = empty();
    const rule = "figure-key-matches-marks";
    const detector = "rendered-figure-key";
    for (const { members } of figures(snapshot)) {
      const keys = members.filter((e) => has(e, "data-key"));
      if (!keys.length) continue;
      const marks = members.filter((e) => has(e, "data-series"));
      for (const key of keys) {
        const id = attr(key, "data-key");
        const own = marks.filter((m) => attr(m, "data-series") === id);
        if (!own.length)
          add(
            out,
            rule,
            detector,
            key,
            `key entry ${id} has no mark`,
            `The key lists "${id}", but no mark in the figure belongs to that series.`,
            "Draw the series, or take the entry out of the key."
          );
        else if (!own.some((m) => paint(m) === paint(key)))
          add(
            out,
            rule,
            detector,
            key,
            `key entry ${id} does not look like its marks`,
            `The key's swatch for "${id}" is not painted as the marks of that series are.`,
            "Paint the swatch exactly as its marks (fill, stroke and pattern)."
          );
      }
      for (const series of new Set(marks.map((m) => attr(m, "data-series")))) {
        if (keys.some((k) => attr(k, "data-key") === series)) continue;
        const first = marks.find((m) => attr(m, "data-series") === series);
        if (first)
          add(
            out,
            rule,
            detector,
            first,
            `series ${series} has no key entry`,
            `The marks of "${series}" have no entry in the key.`,
            "Add a key entry for the series, or label its marks directly and drop the key."
          );
      }
      for (const [i, key] of keys.entries()) {
        const twin = keys.slice(0, i).find((k) => paint(k) === paint(key));
        if (twin)
          add(
            out,
            rule,
            detector,
            key,
            `key entries ${attr(twin, "data-key")} and ${attr(key, "data-key")} look alike`,
            "Two key entries are painted the same, so a reader cannot tell the series apart.",
            "Give each series its own fill, shape or pattern."
          );
      }
    }
    return out;
  }
  function figureLabels(snapshot, { overlapPx, paddingPx }) {
    const out = empty();
    const rule = "figure-labels-clear";
    const detector = "rendered-figure-labels";
    for (const { root, members } of figures(snapshot)) {
      const labels = members.filter((e) => e.text && e.textLines?.length);
      const shapes = members.filter(
        (e) => SHAPES.includes(e.tag) && (has(e, "data-datum") || has(e, "data-node"))
      );
      const boxes = new Map(labels.map((l) => [l, emBoxes(l)]));
      const clash = (a, b) => a.some(
        (x) => b.some((y) => {
          const hit = intersection(x, y);
          return hit && hit.width > overlapPx && hit.height > overlapPx;
        })
      );
      for (const [i, label] of labels.entries()) {
        const mine = boxes.get(label) ?? [];
        const outside = mine.some(
          (b) => b.x < root.box.x - 1 || b.y < root.box.y - 1 || b.x + b.width > root.box.x + root.box.width + 1 || b.y + b.height > root.box.y + root.box.height + 1
        );
        if (outside) {
          add(
            out,
            rule,
            detector,
            label,
            "runs past the edge of the figure",
            `The label "${label.text}" is cut off by the edge of its figure.`,
            "Shorten the label, make it smaller or move it inside the figure."
          );
          continue;
        }
        const home = shapes.find(
          (n) => has(n, "data-node") && attr(n, "data-node") === attr(label, "data-label-for")
        );
        if (home && mine.some(
          (b) => b.x < home.box.x + paddingPx || b.y < home.box.y + paddingPx || b.x + b.width > home.box.x + home.box.width - paddingPx || b.y + b.height > home.box.y + home.box.height - paddingPx
        )) {
          add(
            out,
            rule,
            detector,
            label,
            `runs past its box ${attr(home, "data-node")}`,
            `The label "${label.text}" does not sit inside the box it belongs to with clear space around it.`,
            "Shorten the label, set it smaller or make the box larger, leaving a margin inside it."
          );
          continue;
        }
        const other = labels.slice(0, i).find((o) => clash(mine, boxes.get(o) ?? []));
        if (other) {
          add(
            out,
            rule,
            detector,
            label,
            `overlaps the label ${other.selector}`,
            `The label "${label.text}" runs into the label "${other.text}".`,
            "Move one label, shorten it or set it smaller so each has its own space."
          );
          continue;
        }
        const target2 = attr(label, "data-label-for");
        const mark = shapes.find((s) => {
          const id = attr(s, "data-datum") ?? attr(s, "data-node");
          return id !== target2 && clash(mine, [s.box]);
        });
        const edge = mark ? void 0 : members.find(
          (r) => r.tag === "rect" && !has(r, "data-datum") && !has(r, "data-node") && clash(mine, [r.box]) && !mine.every(
            (b) => b.x >= r.box.x && b.y >= r.box.y && b.x + b.width <= r.box.x + r.box.width && b.y + b.height <= r.box.y + r.box.height
          )
        );
        if (edge)
          add(
            out,
            rule,
            detector,
            label,
            "crosses the edge of a box",
            `The label "${label.text}" runs across the border of the box ${edge.selector}.`,
            "Move the label wholly inside the box or wholly outside it, or make the box larger."
          );
        if (mark)
          add(
            out,
            rule,
            detector,
            label,
            `sits on mark ${attr(mark, "data-datum") ?? attr(mark, "data-node")}`,
            `The label "${label.text}" lies over a mark it does not name.`,
            "Move the label beside its own mark, or tag it with data-label-for if it belongs to that mark."
          );
      }
    }
    return out;
  }
  function figureConnectors(snapshot, { insetPx }) {
    const out = empty();
    const rule = "figure-connectors-clear";
    const detector = "rendered-figure-connectors";
    for (const { members } of figures(snapshot)) {
      const nodes = members.filter((e) => has(e, "data-node"));
      for (const connector of members.filter((e) => has(e, "data-connector"))) {
        const joined = [attr(connector, "data-from"), attr(connector, "data-to")];
        for (const id of joined)
          if (!nodes.some((n) => attr(n, "data-node") === id))
            add(
              out,
              rule,
              detector,
              connector,
              `joins ${id ? `box ${id}, which is not drawn` : "no box at one end"}`,
              "A connector must name, with data-from and data-to, the two boxes it joins.",
              "Tag each box with data-node and name both ends on the connector."
            );
        for (const node of nodes) {
          const id = attr(node, "data-node") ?? "";
          if (joined.includes(id)) continue;
          const { x, y, width, height } = node.box;
          const crosses = (connector.points ?? []).some(
            (p) => p.x > x + insetPx && p.x < x + width - insetPx && p.y > y + insetPx && p.y < y + height - insetPx
          );
          if (crosses)
            add(
              out,
              rule,
              detector,
              connector,
              `crosses the box ${id}`,
              `This connector runs through the box "${id}", which it is not joined to.`,
              "Route the connector around the box, at right angles, or move the box."
            );
        }
      }
    }
    return out;
  }
  function readData(raw) {
    try {
      const data = JSON.parse(raw);
      const ok = Array.isArray(data.rows) && data.rows.every((r) => typeof r?.id === "string" && typeof r.value === "number") && [void 0, "width", "height", "count"].includes(data.encodes) && (data.encodes !== "count" || typeof data.each === "number");
      return ok ? data : void 0;
    } catch {
      return void 0;
    }
  }
  var MULTIPLIER = { k: "1e3", m: "1e6", b: "1e9", bn: "1e9" };
  function textShowsValue(text, value) {
    return [...text.matchAll(/([-\u2212]?\d[\d,]*(?:\.\d+)?)(\s?(?:bn|[kmb])\b)?/gi)].some((m) => {
      const written = (m[1] ?? "").replace("\u2212", "-");
      const scale = Number(MULTIPLIER[(m[2] ?? "").trim().toLowerCase()] ?? "1");
      const digits = written.split(".")[1]?.length ?? 0;
      return Math.abs(parseFloat(written.replace(/,/g, "")) * scale - value) <= 0.5 * 10 ** -digits * scale + 1e-9;
    });
  }
  var isValueText = (text) => /^[^a-z]*\d[^a-z]*(?:\s?(?:bn|[kmb]))?[^a-z]*$/i.test(text);
  function figureValues(snapshot, { scaleTolerance }) {
    const out = empty();
    const rule = "figure-values-match-data";
    const detector = "rendered-figure-values";
    for (const { root, members } of figures(snapshot)) {
      const marks = members.filter((e) => has(e, "data-datum"));
      const raw = attr(root, "data-figure-data");
      const data = raw === void 0 ? void 0 : readData(raw);
      if (!data) {
        if (raw !== void 0 || marks.length)
          add(
            out,
            rule,
            detector,
            root,
            raw === void 0 ? "has marks but no data block" : "has a data block that cannot be read",
            "A figure carries the data it was given, as JSON in <metadata data-figure-data>, so its marks can be checked.",
            'Add the data block: {"rows":[{"id":"a","value":10}],"encodes":"width"}.'
          );
        continue;
      }
      for (const mark of marks)
        if (!data.rows.some((r) => r.id === attr(mark, "data-datum")))
          add(
            out,
            rule,
            detector,
            mark,
            `draws row ${attr(mark, "data-datum")}, which the data does not have`,
            "This mark stands for a row that is not in the figure's data.",
            "Remove the mark, or add the row to the data."
          );
      const own = (id) => marks.filter((m) => attr(m, "data-datum") === id);
      for (const row of data.rows)
        if (!own(row.id).length)
          add(
            out,
            rule,
            detector,
            root,
            `row ${row.id} has no mark`,
            `The data has a row "${row.id}", but nothing is drawn for it.`,
            "Draw the row, or take it out of the data."
          );
      if (data.encodes === "count") {
        for (const row of data.rows) {
          const drawn2 = own(row.id);
          if (drawn2[0] && drawn2.length * (data.each ?? 0) !== row.value)
            add(
              out,
              rule,
              detector,
              drawn2[0],
              `row ${row.id} is drawn with ${drawn2.length} marks of ${data.each}, not ${row.value}`,
              `Row "${row.id}" has ${row.value}, but its marks stand for ${drawn2.length * (data.each ?? 0)}.`,
              "Draw as many marks as the value needs."
            );
        }
      } else if (data.encodes) {
        const length = (id) => own(id).reduce((sum, m) => sum + m.box[data.encodes], 0);
        const drawn2 = data.rows.filter((r) => own(r.id).length);
        const reference = drawn2.reduce(
          (best, r) => !best || r.value > best.value ? r : best,
          void 0
        );
        if (reference && reference.value > 0) {
          const perUnit = length(reference.id) / reference.value;
          for (const row of drawn2) {
            const expected = row.value * perUnit;
            if (Math.abs(length(row.id) - expected) > Math.max(1, scaleTolerance * expected))
              add(
                out,
                rule,
                detector,
                own(row.id)[0],
                `row ${row.id} is drawn to a different scale from the longest bar`,
                `Row "${row.id}" is ${Math.round(length(row.id))}px for ${row.value}, but the longest bar gives ${Math.round(expected)}px.`,
                "Size every bar from zero at one scale: length equals value times pixels per unit."
              );
          }
        }
      }
      for (const label of members.filter((e) => has(e, "data-label-for") && isValueText(e.text))) {
        const row = data.rows.find((r) => r.id === attr(label, "data-label-for"));
        if (row && !textShowsValue(label.text, row.value))
          add(
            out,
            rule,
            detector,
            label,
            `says ${label.text} for ${row.value}`,
            `The label for row "${row.id}" gives a different number from the data.`,
            "Set the label from the data, in its shortest clear form."
          );
      }
    }
    return out;
  }

  // packages/checks/src/render/detectors/foldsStayWhole.ts
  init_define_SWASH_QUICK_RULES();

  // packages/checks/src/render/detectors/wordsOnPaper.ts
  init_define_SWASH_QUICK_RULES();
  var PX_PER_INCH = 96;
  var POINTS_PER_INCH = 72;
  var SLACK2 = 1;
  function gapToPoint(box, { x, y }) {
    return Math.hypot(
      Math.max(box.x - x, 0, x - box.x - box.width),
      Math.max(box.y - y, 0, y - box.y - box.height)
    );
  }
  function gapToEdges(box, edges) {
    const inside = Math.min(
      box.x - edges.x,
      box.y - edges.y,
      edges.x + edges.width - box.x - box.width,
      edges.y + edges.height - box.y - box.height
    );
    if (inside >= 0) return inside;
    return Math.hypot(
      Math.max(edges.x - box.x - box.width, 0, box.x - edges.x - edges.width),
      Math.max(edges.y - box.y - box.height, 0, box.y - edges.y - edges.height)
    );
  }
  function gapToLines(words, lines) {
    return Math.min(
      ...words.flatMap(
        (box) => lines.flatMap(
          (line) => line.points ? line.points.map((point) => gapToPoint(box, point)) : [gapToEdges(box, line.box)]
        )
      )
    );
  }
  function linesOn(snapshot, flat) {
    const inside = snapshot.filter((e) => e !== flat && ancestors(snapshot, e).includes(flat));
    const lines = (name) => (
      // A group holds lines and is not one: its own box is no cut.
      inside.filter((e) => name in e.attributes && e.tag !== "g")
    );
    return {
      inside,
      inch: flat.box.width / parseFloat(flat.attributes["data-flat"] ?? ""),
      cuts: lines("data-cut"),
      folds: lines("data-fold"),
      panels: [flat, ...inside].filter((e) => "data-panel" in e.attributes)
    };
  }
  function wordsOnPaper(snapshot, params) {
    const out = empty();
    for (const flat of snapshot.filter((e) => "data-flat" in e.attributes)) {
      const { inside, inch, cuts, folds, panels } = linesOn(snapshot, flat);
      const sized = inch > 0 && Number.isFinite(inch);
      if (!sized || !cuts.length && !folds.length) {
        out.unverified.push({
          ruleId: "words-hold-on-paper",
          selector: flat.selector,
          reason: !sized ? `data-flat does not say the layout's size in inches, such as data-flat="10x6".` : "No data-cut or data-fold line is showing in the layout, so no word was judged against one."
        });
        continue;
      }
      for (const e of inside) {
        const words = e.textLines ?? [];
        const above = ancestors(snapshot, e);
        if (!e.text || !words.length || above.some((a) => "data-dieline" in a.attributes)) continue;
        const bounds = e.textBounds ?? e.box;
        const middle = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
        const panel = above.find((a) => "data-panel" in a.attributes) ?? panels.find((p) => gapToPoint(p.box, middle) === 0);
        if (panels.length && !panel) continue;
        const named = `"${e.text}"${panel ? ` on ${panel.attributes["data-panel"]}` : ""}`;
        const report = (observed, message, fix) => add(
          out,
          "words-hold-on-paper",
          "rendered-words-on-paper",
          e,
          `${named} ${observed}`,
          message,
          fix
        );
        for (const [kind, drawn2, clearance] of [
          ["cut", cuts, params.cutClearanceIn],
          ["fold", folds, params.foldClearanceIn]
        ]) {
          const gap = gapToLines(words, drawn2);
          if (gap >= clearance * inch - SLACK2) continue;
          const observed = gap === 0 ? `crosses a ${kind}` : `is ${(gap / inch).toFixed(2)} in from a ${kind}`;
          report(
            observed,
            `The words ${named} ${gap === 0 ? "cross" : "sit too near"} a ${kind}, which can wander from its line.`,
            `Move the words at least ${clearance} in from the ${kind}, or cut or shorten them until they fit their panel.`
          );
        }
        if (above.some((a) => a.tag === "svg")) {
          out.unverified.push({
            ruleId: "words-hold-on-paper",
            selector: e.selector,
            reason: "Text in a drawing is scaled by its viewBox: measure its size on the printed page."
          });
          continue;
        }
        const points = e.fontSize * POINTS_PER_INCH / PX_PER_INCH;
        if (points < params.minimumPt)
          report(
            `is ${Number(points.toFixed(1))} pt`,
            `The words ${named} are smaller than the ${params.minimumPt} pt paper can hold.`,
            `Set them at ${params.minimumPt} pt or more, and larger on rough or corrugated stock or light on dark.`
          );
      }
    }
    return out;
  }

  // packages/checks/src/render/detectors/foldsStayWhole.ts
  function foldsStayWhole(snapshot, params) {
    const out = empty();
    for (const flat of snapshot.filter((e) => "data-flat" in e.attributes)) {
      const { inch, cuts, folds, panels } = linesOn(snapshot, flat);
      if (!(inch > 0) || !cuts.length) continue;
      const apart = params.apartIn * inch + SLACK2;
      for (const fold of folds) {
        if (!fold.points) {
          out.unverified.push({
            ruleId: "folds-stay-whole",
            selector: fold.selector,
            reason: "Only a fold drawn as an SVG line or path is measured against the cuts."
          });
          continue;
        }
        const onCut = fold.points.filter(
          (point) => gapToLines([{ ...point, width: 0, height: 0 }], cuts) <= apart
        );
        const step = distance(fold.points[0], fold.points[1]);
        const along = onCut.slice(1).map((point, i) => distance(onCut[i], point)).filter((length) => length <= step + SLACK2).reduce((sum, length) => sum + length, 0);
        if (along < params.alongIn * inch) continue;
        const middle = onCut[Math.floor(onCut.length / 2)];
        const beside = panels.filter((p) => middle && gapToPoint(p.box, middle) <= apart);
        const names = beside.map((p) => p.attributes["data-panel"]).join(" and ");
        add(
          out,
          "folds-stay-whole",
          "rendered-folds-stay-whole",
          fold,
          `a cut runs along a fold for ${Number((along / inch).toFixed(1))} in${names ? `, at ${names}` : ""}`,
          "A cut is drawn along a fold, so the cutter would take that flap off.",
          "End the cut where the fold starts: a flap is cut on its free sides only."
        );
      }
    }
    return out;
  }
  function distance(a, b) {
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  // packages/checks/src/render/detectors/pageErrors.ts
  init_define_SWASH_QUICK_RULES();
  var MARK_TAGS = [
    "rect",
    "path",
    "circle",
    "ellipse",
    "line",
    "polyline",
    "polygon",
    "text",
    "image",
    "use",
    "img",
    "canvas"
  ];
  var THROW_FIX = "Open the console, fix the error (a top-level const or let named like a window global, such as top, name, status or parent, is a common cause), then check the page again.";
  function pageErrors(snapshot, page) {
    const out = empty();
    const root = snapshot[0];
    if (root)
      for (const message of new Set(page.loadErrors()))
        add(
          out,
          "page-errors",
          "rendered-page-errors",
          root,
          `an error on load: ${message}`,
          `The page raised an error on load: ${message}`,
          THROW_FIX
        );
    const marked = /* @__PURE__ */ new Set();
    for (const element of snapshot)
      if (MARK_TAGS.includes(element.tag) || element.text !== "") {
        for (const a of ancestors(snapshot, element)) if (a !== element) marked.add(a);
      }
    for (const [i, element] of snapshot.entries()) {
      const chart = element.tag === "canvas" || element.attributes["data-chart"] !== void 0 || element.tag === "svg" && !ancestors(snapshot, element).some((a) => a !== element && a.tag === "svg");
      if (!chart) continue;
      const drawsNothing = element.tag === "canvas" ? page.canvasBlank(i) : !marked.has(element);
      if (drawsNothing)
        add(
          out,
          "page-errors",
          "rendered-page-errors",
          element,
          `${["svg", "canvas"].includes(element.tag) ? `an ${element.tag}` : "a"} chart with no marks`,
          "The chart draws no marks, so nothing of it shows.",
          "Check the script that draws it for an error (see the console), or give it the data it draws from."
        );
    }
    return out;
  }

  // packages/checks/src/render/detectors/nearAlignment.ts
  init_define_SWASH_QUICK_RULES();
  var EDGES = {
    left: (e) => e.box.x,
    right: (e) => e.box.x + e.box.width,
    top: (e) => e.box.y,
    bottom: (e) => e.box.y + e.box.height,
    centreX: (e) => e.box.x + e.box.width / 2,
    centreY: (e) => e.box.y + e.box.height / 2
  };
  var FAMILIES = [
    ["left", "right", "centreX"],
    ["top", "bottom", "centreY"]
  ];
  var SECTIONS = [
    "header",
    "nav",
    "main",
    "section",
    "article",
    "aside",
    "footer",
    "figure",
    "form",
    "table",
    "ul",
    "ol",
    "dl",
    "fieldset"
  ];
  var MEDIA_TAGS = ["img", "svg", "canvas", "video", "picture"];
  var tenth = (n) => Number(n.toFixed(1));
  function isContent2(e, params) {
    if (e.display === "inline") return false;
    const sides = [e.border.top, e.border.right, e.border.bottom, e.border.left];
    return e.text !== "" || MEDIA_TAGS.includes(e.tag) || e.backgroundColor.a > params.fillAlpha || e.boxShadow !== "none" || sides.filter((s) => s.width > 0 && s.style !== "none").length >= params.borderSides;
  }
  function nearAlignment(snapshot, params) {
    const out = empty();
    const pageWidth = snapshot[0]?.box.width ?? 0;
    const inSvg = (i) => {
      for (let p = snapshot[i]?.parent ?? null; p !== null; p = snapshot[p]?.parent ?? null)
        if (snapshot[p]?.tag === "svg") return true;
      return false;
    };
    const candidates = snapshot.flatMap(
      (e, i) => i > 0 && !["html", "body"].includes(e.tag) && e.box.width >= params.minSidePx && e.box.height >= params.minSidePx && e.box.width < pageWidth * params.wrapperShare && isContent2(e, params) && !inSvg(i) ? [i] : []
    );
    const parentChain = (i) => {
      const chain = /* @__PURE__ */ new Set();
      for (let p = snapshot[i]?.parent ?? null; p !== null; p = snapshot[p]?.parent ?? null)
        chain.add(p);
      return chain;
    };
    const containers = [];
    const containerOf = (i) => {
      const known = containers[i];
      if (known !== void 0) return known;
      let found = 0;
      for (let p = snapshot[i]?.parent ?? null; p !== null && !found; p = snapshot[p]?.parent ?? null) {
        const e = snapshot[p];
        if (p > 0 && (SECTIONS.includes(e.tag) || isContent2(e, params) && e.text === "" || /grid|flex/.test(e.display ?? "")))
          found = p;
      }
      return containers[i] = found;
    };
    const gap = (a, b) => Math.hypot(
      Math.max(0, a.box.x - (b.box.x + b.box.width), b.box.x - (a.box.x + a.box.width)),
      Math.max(0, a.box.y - (b.box.y + b.box.height), b.box.y - (a.box.y + a.box.height))
    );
    const near = (a, b) => {
      const distance2 = gap(snapshot[a], snapshot[b]);
      const ca = containerOf(a);
      const cb = containerOf(b);
      if (ca === cb)
        return distance2 <= (ca ? params.sameContainerGapPx : params.nearbyContainerGapPx);
      if (distance2 > params.nearbyContainerGapPx) return false;
      const pa = ca ? containerOf(ca) : 0;
      const pb = cb ? containerOf(cb) : 0;
      return pa === pb || pa === cb || ca === pb;
    };
    const placedByParent = (i, kind, v) => {
      const parent = snapshot[snapshot[i]?.parent ?? -1];
      if (!parent) return false;
      const side = kind === "left" || kind === "top" ? 1 : -1;
      const [start, border2, padding] = kind === "left" ? [parent.box.x, parent.border.left.width, parent.padding.left] : kind === "top" ? [parent.box.y, parent.border.top.width, parent.padding.top] : kind === "right" ? [parent.box.x + parent.box.width, parent.border.right.width, parent.padding.right] : [parent.box.y + parent.box.height, parent.border.bottom.width, parent.padding.bottom];
      return [start + side * border2, start + side * (border2 + padding)].some(
        (inner) => Math.abs(inner - v) <= params.lineTolerancePx
      );
    };
    function nearby(i, members, wanted) {
      const mine = parentChain(i);
      const found = [];
      for (const m of members) {
        if (m === i || mine.has(m) || parentChain(m).has(i) || !near(i, m)) continue;
        found.push(m);
        if (found.length === wanted) break;
      }
      return found;
    }
    const lines = {};
    const lineOf = {};
    for (const kind of Object.keys(EDGES)) {
      const edge = EDGES[kind];
      const sorted = candidates.map((i) => ({ i, v: edge(snapshot[i]) })).sort((a, b) => a.v - b.v);
      const clusters = [];
      for (const { i, v } of sorted) {
        const last = clusters[clusters.length - 1];
        if (last && v - last.anchor < params.lineTolerancePx) {
          last.members.push(i);
          last.values.push(v);
        } else clusters.push({ anchor: v, members: [i], values: [v] });
      }
      lineOf[kind] = /* @__PURE__ */ new Map();
      lines[kind] = clusters.map((c) => {
        const line = {
          at: c.values.reduce((a, b) => a + b, 0) / c.values.length,
          members: c.members
        };
        for (const m of c.members) lineOf[kind].set(m, line);
        return line;
      });
    }
    const flagged = [];
    for (const i of candidates) {
      const above = parentChain(i);
      if (flagged.some((f) => above.has(f))) continue;
      const element = snapshot[i];
      for (const family of FAMILIES) {
        if (family.some((k) => (lineOf[k].get(i)?.members.length ?? 0) > params.lineMembers - 1))
          continue;
        let best;
        for (const kind of family) {
          if (kind === "centreX" || kind === "centreY") continue;
          const v = EDGES[kind](element);
          if (placedByParent(i, kind, v)) continue;
          let lo = 0;
          let hi = lines[kind].length;
          while (lo < hi) {
            const mid = lo + hi >> 1;
            if (lines[kind][mid].at < v - params.nearMaxPx - 1) lo = mid + 1;
            else hi = mid;
          }
          for (let k = lo; k < lines[kind].length; k++) {
            const line = lines[kind][k];
            if (line.at > v + params.nearMaxPx + 1) break;
            const off = tenth(v - line.at);
            if (Math.abs(off) < params.nearMinPx || Math.abs(off) > params.nearMaxPx) continue;
            const others = nearby(i, line.members, params.lineMembers);
            if (others.length < params.lineMembers) continue;
            if (!best || line.members.length > best.line.members.length || line.members.length === best.line.members.length && Math.abs(off) < Math.abs(best.off))
              best = { kind, line, others, off };
          }
        }
        if (!best) continue;
        flagged.push(i);
        const at = tenth(best.line.at);
        const names = best.others.map((m) => snapshot[m]?.selector).join(", ");
        add(
          out,
          "near-alignment",
          "rendered-near-alignment",
          element,
          `${best.kind} edge at ${tenth(EDGES[best.kind](element))}px; ${best.line.members.length} elements share a line at ${at}px`,
          `Its ${best.kind} edge is ${Math.abs(best.off)}px ${best.off > 0 ? "past" : "short of"} the line at ${at}px that ${names} share.`,
          `Put its ${best.kind} edge on ${at}px, or move it clearly off that line.`
        );
        break;
      }
    }
    return out;
  }

  // packages/checks/src/render/detectors/run.ts
  var detectors = {
    "computed-font-size": (snapshot, params) => textSize(snapshot, params),
    "computed-text-contrast": (snapshot, params) => textContrast(snapshot, params),
    "computed-non-text-contrast": (snapshot, params) => nonTextContrast(snapshot, params),
    "computed-target-size": (snapshot, params) => targetSize(snapshot, params),
    "rendered-talk-text-minimum": (snapshot, params) => talkTextMinimum(snapshot, params),
    "rendered-thumbnail-text-minimum": (snapshot, params) => thumbnailTextMinimum(snapshot, params),
    "rendered-folds-stay-whole": (snapshot, params) => foldsStayWhole(snapshot, params),
    "rendered-words-on-paper": (snapshot, params) => wordsOnPaper(snapshot, params),
    "rendered-line-length": (snapshot, params) => lineLength(snapshot, params),
    "rendered-corner-fit": (snapshot, params) => cornerFit(snapshot, params),
    "rendered-figure-key": (snapshot) => figureKey(snapshot),
    "rendered-figure-labels": (snapshot, params) => figureLabels(snapshot, params),
    "rendered-figure-connectors": (snapshot, params) => figureConnectors(snapshot, params),
    "rendered-figure-values": (snapshot, params) => figureValues(snapshot, params)
  };
  function runDetectors(snapshot, rules, run, page, measured) {
    const results = Object.entries(rules).flatMap(
      ([ruleId, rule]) => rule.detectors.filter((d) => d.kind === "rendered").map((d) => {
        const detect = d.id.startsWith("rendered-slider-") || d.id === "rendered-film-flash" ? () => measured?.[d.id] ?? empty() : d.id === "rendered-content-overflow" ? (snapshot2) => contentOverflow(snapshot2, run.width) : d.id === "rendered-fits-canvas" ? (snapshot2, params) => fitsTheCanvas(snapshot2, params, run.width, run.height) : d.id.startsWith("rendered-card-") || d.id === "rendered-palette-orange-green" ? (snapshot2, params) => tells(snapshot2, params, ruleId, d.id) : d.id === "rendered-pill-badge" ? (snapshot2, params) => pillBadge(snapshot2, params, ruleId, d.id) : d.id === "rendered-text-overlap" && page ? (snapshot2, params) => textOverlap(snapshot2, page, params) : d.id === "rendered-heading-content" && page ? (snapshot2) => headingHasContent(snapshot2, page) : d.id === "rendered-page-errors" && page ? (snapshot2) => pageErrors(snapshot2, page) : d.id === "rendered-near-alignment" ? (snapshot2, params) => nearAlignment(snapshot2, params) : detectors[d.id];
        if (!detect) throw new Error(`Unknown rendered detector "${d.id}".`);
        const result = detect(snapshot, rule.params);
        return {
          findings: result.findings.map((f) => ({ ...f, ruleId })),
          unverified: result.unverified.map((u) => ({ ...u, ruleId }))
        };
      })
    );
    const order = (a, b) => (a.ruleId < b.ruleId ? -1 : a.ruleId > b.ruleId ? 1 : 0) || (a.selector < b.selector ? -1 : a.selector > b.selector ? 1 : 0);
    const findings = [], unverified = [], omitted = [];
    for (const item of results.flatMap((r) => r.findings).sort(order)) {
      if (findings.filter((f) => f.ruleId === item.ruleId).length < RENDER_CAP) findings.push(item);
      else {
        let count = omitted.find((o) => o.ruleId === item.ruleId);
        if (!count) {
          count = { ruleId: item.ruleId, count: 0 };
          omitted.push(count);
        }
        count.count++;
      }
    }
    for (const item of results.flatMap((r) => r.unverified).sort(order))
      if (unverified.filter((u) => u.ruleId === item.ruleId).length < RENDER_CAP)
        unverified.push(item);
    return {
      ...run,
      rulesRun: Object.keys(rules).sort(),
      findings,
      unverified,
      omitted
    };
  }

  // packages/checks/src/browser/collect.ts
  init_define_SWASH_QUICK_RULES();
  var STEPS = 4;
  var FIGURE_ATTRIBUTES = [
    "data-figure",
    "data-datum",
    "data-series",
    "data-key",
    "data-label-for",
    "data-node",
    "data-connector",
    "data-from",
    "data-to"
  ];
  var PRINT_ATTRIBUTES = ["data-flat", "data-panel", "data-dieline", "data-cut", "data-fold"];
  var LINES = "[data-connector], [data-cut], [data-fold]";
  var CONNECTOR_STEP = 2;
  function pathPoints(element) {
    if (!(element instanceof SVGGeometryElement) || !element.closest(LINES)) return;
    const matrix = element.getScreenCTM();
    if (!matrix) return;
    const length = element.getTotalLength();
    const points = [];
    for (let at = 0; at <= length + CONNECTOR_STEP; at += CONNECTOR_STEP) {
      const point = element.getPointAtLength(Math.min(at, length)).matrixTransform(matrix);
      points.push({ x: point.x + scrollX, y: point.y + scrollY });
    }
    return points;
  }
  function selector(element) {
    const nodes = [];
    for (let node2 = element; node2 && nodes.length < STEPS; node2 = node2.parentElement)
      nodes.push(node2);
    const marked = nodes.findIndex((node2) => node2.hasAttribute("data-swash-id"));
    const identified = nodes.findIndex((node2) => node2.id);
    const anchor = marked >= 0 ? marked : identified;
    const parts = nodes.slice(0, anchor >= 0 ? anchor : nodes.length).map((node2) => {
      let part = node2.tagName.toLowerCase();
      if (node2.classList[0]) part += `.${CSS.escape(node2.classList[0])}`;
      const siblings = node2.parentElement ? [...node2.parentElement.children].filter((sibling) => sibling.tagName === node2.tagName) : [];
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node2) + 1})`;
      return part;
    });
    const node = nodes[anchor];
    if (node) {
      parts.push(
        marked >= 0 ? `[data-swash-id="${CSS.escape(node.getAttribute("data-swash-id") ?? "")}"]` : `#${CSS.escape(node.id)}`
      );
    }
    return parts.reverse().join(" > ");
  }
  function clippedAway(style) {
    const inset2 = style.clipPath.match(/^inset\(([^)]*)\)$/);
    if (inset2?.[1]?.split(/\s+/).every((side) => side === "50%")) return true;
    return /^rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)$/.test(style.clip);
  }
  function radii(style, rect) {
    return [
      style.borderTopLeftRadius,
      style.borderTopRightRadius,
      style.borderBottomRightRadius,
      style.borderBottomLeftRadius
    ].map(
      (value) => value.endsWith("%") ? parseFloat(value) / 100 * Math.min(rect.width, rect.height) : parseFloat(value) || 0
    );
  }
  var ACROSS = [0.02, 0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86, 0.98];
  var DOWN = [0.3, 0.5, 0.7];
  var PAINTERS = "rect, circle, ellipse, line, polyline, polygon, path, image, use, foreignObject";
  var translucent = (element) => {
    for (let node = element; node; node = node.parentElement)
      if (Number(getComputedStyle(node).opacity) < 1) return true;
    return false;
  };
  var altered = (element) => {
    for (let node = element; node instanceof SVGElement; node = node.parentElement) {
      const { clipPath, maskImage, filter } = getComputedStyle(node);
      if (clipPath !== "none" || maskImage !== "none" || filter !== "none") return true;
    }
    return false;
  };
  function layers(shape2, points) {
    if (!(shape2 instanceof SVGGeometryElement)) {
      const box = shape2.getBoundingClientRect();
      const hits = points.filter(
        ({ x, y }) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
      );
      return [{ hits: hits.length, paint: void 0, opacity: "1" }];
    }
    const matrix = shape2.getScreenCTM()?.inverse();
    const local = matrix ? points.map((point) => point.matrixTransform(matrix)) : [];
    const style = getComputedStyle(shape2);
    return [
      {
        hits: parseFloat(style.strokeWidth) ? local.filter((point) => shape2.isPointInStroke(point)).length : 0,
        paint: style.stroke,
        opacity: style.strokeOpacity
      },
      {
        hits: local.filter((point) => shape2.isPointInFill(point)).length,
        paint: style.fill,
        opacity: style.fillOpacity
      }
    ].filter((layer) => layer.paint !== "none");
  }
  function svgWords(element, lines, colour) {
    const { fill, fillOpacity, stroke, strokeWidth, strokeOpacity } = getComputedStyle(element);
    if (fill === "none") return { unknown: "the words have no fill" };
    if (fill.startsWith("url("))
      return { unknown: "the words are filled with a gradient or pattern" };
    if (!CSS.supports("color", fill)) return { unknown: "the words take their fill from elsewhere" };
    if (stroke !== "none" && parseFloat(strokeWidth) && Number(strokeOpacity))
      return { unknown: "the words have an outline" };
    const own = colour(fill);
    if (own.a < 1 || Number(fillOpacity) < 1 || translucent(element))
      return { unknown: "element or an ancestor is translucent" };
    const points = lines.flatMap(
      (line) => DOWN.flatMap(
        (down) => ACROSS.map(
          (across) => new DOMPoint(line.left + across * line.width, line.top + down * line.height)
        )
      )
    );
    const words = element.closest("text");
    let root = element.ownerSVGElement;
    while (root?.ownerSVGElement) root = root.ownerSVGElement;
    const beneath = [...root?.querySelectorAll(PAINTERS) ?? []].filter(
      (shape2) => words && shape2.compareDocumentPosition(words) === Node.DOCUMENT_POSITION_FOLLOWING && !shape2.closest("defs, clipPath, mask, marker, pattern, symbol") && shape2.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );
    for (const shape2 of beneath.reverse())
      for (const { hits, paint: paint2, opacity } of layers(shape2, points)) {
        if (!hits || Number(opacity) === 0) continue;
        if (paint2 === void 0) return { unknown: "background is an image or copied content" };
        if (altered(shape2)) return { unknown: "background is clipped, masked or filtered" };
        if (paint2.startsWith("url(")) return { unknown: "background is a gradient or pattern" };
        if (!CSS.supports("color", paint2)) return { unknown: "background is painted from elsewhere" };
        const under = colour(paint2);
        if (under.a === 0) continue;
        if (under.a < 1 || Number(opacity) < 1 || translucent(shape2))
          return { unknown: "a shape beneath the words is translucent" };
        if (hits < points.length) return { unknown: "a shape covers only part of the words" };
        return { fill: own, beneath: under };
      }
    return { fill: own };
  }
  function collectElements(skip) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas is unavailable.");
    const colour = (value) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const data = context.getImageData(0, 0, 1, 1).data;
      return { r: data[0] ?? 0, g: data[1] ?? 0, b: data[2] ?? 0, a: (data[3] ?? 0) / 255 };
    };
    const result = [];
    const indices = /* @__PURE__ */ new Map();
    const elements = [];
    const collectedAncestor = (element) => {
      for (let node = element.parentElement; node; node = node.parentElement) {
        const index = indices.get(node);
        if (index !== void 0) return index;
      }
      return null;
    };
    for (const element of document.querySelectorAll("*")) {
      if (skip?.contains(element)) continue;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const drawnLine = (element.closest(LINES) || element.hasAttribute("data-key")) && (rect.width || rect.height);
      if (style.display === "none" || style.visibility === "hidden" || !drawnLine && (!rect.width || !rect.height))
        continue;
      let shown = true;
      for (let node = element; node; node = node.parentElement) {
        const ancestor = getComputedStyle(node);
        const box = node.getBoundingClientRect();
        const clips = ancestor.overflowX !== "visible" || ancestor.overflowY !== "visible";
        if (Number(ancestor.opacity) === 0 || clippedAway(ancestor) || // Screen-reader-only text: a box of at most one pixel that clips what it holds. A one-pixel box that
        // lets its content show still renders, and is still checked.
        clips && (node === element ? box.width <= 1 && box.height <= 1 : box.width <= 1 || box.height <= 1)) {
          shown = false;
          break;
        }
      }
      if (!shown) continue;
      const nodes = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
      const text = nodes.map((node) => node.textContent).join("").replace(/\s+/g, " ").trim();
      const lines = /* @__PURE__ */ new Set();
      const textRects = [];
      for (const node of nodes) {
        if (!node.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const line of range.getClientRects())
          if (line.width && line.height) {
            lines.add(line.top);
            textRects.push(line);
          }
      }
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const attributes = {};
      for (const name of [
        "type",
        "role",
        "href",
        "tabindex",
        "disabled",
        "aria-disabled",
        "aria-level",
        "aria-selected",
        "aria-pressed",
        "aria-checked",
        "aria-current",
        "aria-live",
        "data-reading",
        "data-headline",
        "data-chart",
        "data-swash-id",
        "data-swash-placeholder",
        ...FIGURE_ATTRIBUTES,
        ...PRINT_ATTRIBUTES
      ])
        if (element.hasAttribute(name)) attributes[name] = element.getAttribute(name) ?? "";
      if (element instanceof SVGGeometryElement) {
        for (const name of ["data-cut", "data-fold"])
          if (element.closest(`g[${name}]`)) attributes[name] ??= "";
      }
      if (element.hasAttribute("data-figure")) {
        const data = element.querySelector("metadata[data-figure-data]")?.textContent;
        if (data) attributes["data-figure-data"] = data;
      }
      const svg = element instanceof SVGElement;
      const corners = radii(style, rect);
      const points = pathPoints(element);
      let words;
      if (element instanceof SVGElement && text && element.closest("text")) {
        const painted3 = svgWords(element, textRects, colour);
        const outer = element.closest("svg:not(svg svg)");
        words = "unknown" in painted3 ? painted3 : { ...painted3, svg: (outer && indices.get(outer)) ?? collectedAncestor(element) };
      }
      const border2 = (side) => ({
        width: parseFloat(style[`border${side}Width`]) || 0,
        style: style[`border${side}Style`],
        colour: colour(style[`border${side}Color`])
      });
      indices.set(element, result.length);
      elements.push(element);
      result.push({
        selector: selector(element),
        tag: element.tagName.toLowerCase(),
        attributes,
        text,
        box: { x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height },
        textBounds: textRects.length ? {
          x: Math.min(...textRects.map((r) => r.left)) + scrollX,
          y: Math.min(...textRects.map((r) => r.top)) + scrollY,
          width: Math.max(...textRects.map((r) => r.right)) - Math.min(...textRects.map((r) => r.left)),
          height: Math.max(...textRects.map((r) => r.bottom)) - Math.min(...textRects.map((r) => r.top))
        } : null,
        textLines: textRects.map((r) => ({
          x: r.left + scrollX,
          y: r.top + scrollY,
          width: r.width,
          height: r.height
        })),
        scroll: { width: element.scrollWidth, height: element.scrollHeight },
        client: { width: element.clientWidth, height: element.clientHeight },
        overflowX: style.overflowX,
        overflowY: style.overflowY,
        textOverflow: style.textOverflow,
        parent: collectedAncestor(element),
        color: colour(style.color),
        backgroundColor: colour(style.backgroundColor),
        backgroundImage: style.backgroundImage,
        boxShadow: style.boxShadow,
        opacity: Number(style.opacity),
        fontSize: parseFloat(style.fontSize),
        fontWeight: parseFloat(style.fontWeight),
        fontFamily: style.fontFamily,
        appearance: style.appearance,
        padding: {
          top: parseFloat(style.paddingTop),
          right: parseFloat(style.paddingRight),
          bottom: parseFloat(style.paddingBottom),
          left: parseFloat(style.paddingLeft)
        },
        border: {
          top: border2("Top"),
          right: border2("Right"),
          bottom: border2("Bottom"),
          left: border2("Left")
        },
        display: style.display,
        borderRadius: Math.min(...corners),
        corners,
        averageCharacterWidth: text ? context.measureText(text).width / text.length : 0,
        wraps: lines.size > 1,
        ...svg ? {
          fill: style.fill,
          stroke: `${style.stroke} ${style.strokeWidth} ${style.strokeDasharray}`
        } : {},
        ...points ? { points } : {},
        ...words ? { svgWords: words } : {}
      });
    }
    return { snapshot: result, elements };
  }

  // packages/checks/src/browser/pageQuery.ts
  init_define_SWASH_QUICK_RULES();
  function pageQuery(elements) {
    const index = new Map(elements.map((element, i) => [element, i]));
    return {
      stackAt: (x, y) => document.elementsFromPoint(x - scrollX, y - scrollY).flatMap((element) => index.has(element) ? [index.get(element) ?? 0] : []),
      textOf: (i) => (elements[i]?.textContent ?? "").replace(/\s+/g, " ").trim(),
      loadErrors: () => window.__swashPageErrors ?? [],
      canvasBlank: (i) => {
        const canvas = elements[i];
        if (!(canvas instanceof HTMLCanvasElement)) return false;
        try {
          const context = canvas.getContext("2d");
          if (!context) return false;
          if (!canvas.width || !canvas.height) return true;
          const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
          return !data.some((value, at) => at % 4 === 3 && value > 0);
        } catch {
          return false;
        }
      }
    };
  }

  // packages/checks/src/browser/designCheck.ts
  var SWASH_RULES = {
    // Swash's own detectors have no shipped rule record yet, so their numbers are written here.
    "text-overlap": {
      params: { overlapShare: 1 / 3, minimumOverlapPx: 4 },
      detectors: [{ id: "rendered-text-overlap", kind: "rendered" }]
    },
    "heading-has-content": {
      params: {},
      detectors: [{ id: "rendered-heading-content", kind: "rendered" }]
    },
    "page-errors": {
      params: {},
      detectors: [{ id: "rendered-page-errors", kind: "rendered" }]
    },
    // 1 to 4px off a line that 3 other elements share (the alignment near-miss spike).
    "near-alignment": {
      params: {
        lineTolerancePx: 0.5,
        nearMinPx: 1,
        nearMaxPx: 4,
        lineMembers: 3,
        wrapperShare: 0.95,
        minSidePx: 8,
        fillAlpha: 0.3,
        borderSides: 3,
        sameContainerGapPx: 400,
        nearbyContainerGapPx: 120
      },
      detectors: [{ id: "rendered-near-alignment", kind: "rendered" }]
    },
    // `largestPx` comes from the page's own radius variables when it has any.
    "corner-fit": {
      params: {
        unstatedLargestPx: 16,
        nearPx: 16,
        nearRadii: 2,
        minGapPx: 3,
        tolerancePx: 2,
        minSidePx: 24
      },
      detectors: [{ id: "rendered-corner-fit", kind: "rendered" }]
    }
  };
  var PILL_PX = 500;
  function largestRadiusToken(alone) {
    const names = [...getComputedStyle(document.body)].filter(
      (name) => name.startsWith("--") && /radius|rounded/i.test(name) && !/shadow|blur/i.test(name)
    );
    const probe = document.body.appendChild(document.createElement("div"));
    const sizes = names.map((name) => {
      probe.style.borderTopLeftRadius = "";
      probe.style.borderTopLeftRadius = `var(${name})`;
      const value = getComputedStyle(probe).borderTopLeftRadius;
      return value.endsWith("%") ? 0 : parseFloat(value) || 0;
    });
    probe.remove();
    const scale = new Set(sizes.filter((size) => size > 0 && size < PILL_PX));
    const largest = Math.max(0, ...scale);
    return scale.size > 1 || largest >= alone ? largest : void 0;
  }
  function designCheck() {
    const { snapshot, elements } = collectElements();
    const corners = SWASH_RULES["corner-fit"];
    const largest = largestRadiusToken(corners.params.unstatedLargestPx);
    const report = runDetectors(
      snapshot,
      {
        ...define_SWASH_QUICK_RULES_default,
        ...SWASH_RULES,
        ...largest ? { "corner-fit": { ...corners, params: { ...corners.params, largestPx: largest } } } : {}
      },
      {
        version: 1,
        planId: "",
        page: location.href,
        width: window.innerWidth,
        height: window.innerHeight
      },
      pageQuery(elements)
    );
    return {
      width: report.width,
      height: report.height,
      findings: report.findings.map(({ ruleId, selector: selector2, observed, message, fix }) => ({
        ruleId,
        selector: selector2,
        observed,
        message,
        fix: fix ?? ""
      })),
      unverified: report.unverified,
      omitted: report.omitted
    };
  }
  return __toCommonJS(designCheck_exports);
})();
__swashDesignCheck.designCheck();
