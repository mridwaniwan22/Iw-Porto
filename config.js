/**
 * config.js
 * All copy, data, asset paths, and tunable constants for Moh Ridwan's portfolio.
 * Edit this file to update text, projects, experiences, timings, or asset paths.
 */

const MASCOT_NAME = "Yolk";

const HERO_TITLE = "PORTFOLIO";
const HERO_SUBLINE = "A designer who makes complicated things easier to finish.";
const HERO_SUBLINE_HIGHLIGHT = "easier";

const SELECTED_HEADING = "Selected works";
const SELECTED_TEXT =
  "A few of the projects I've done over the past 5 years. I picked the ones that show my craft as a designer and problem solver.";
const SELECT_PROMPT = "Pick a book to see what's inside.";

const EXPERIENCE_HEADING = "Works Experience";
const EXPERIENCE_TEXT =
  "[PLACEHOLDER] Five years of shipping digital products, design systems, and operational tools across fintech and public-sector teams.";

const ABOUT_HEADING = "About (coming soon)";

/* -------------------------------------------------------------------------- */
/* Asset Paths (using ONLY attached assets; missing ones marked with TODO)    */
/* -------------------------------------------------------------------------- */
const ASSETS = {
  books: {
    floorShadow: "Assets/Books/book_floor_shadow.svg",
    otherBooks: "Assets/Books/otherbooks.svg",
  },
  hero: {
    cassettePlayer: "Assets/Hero/cassette_player.svg",
    cassetteTape: "Assets/Hero/cassette_tape.svg",
    gba: "Assets/Hero/GBA.svg",
    paperSheets: "Assets/Hero/paper_sheets.svg",
    polaroidStack: "Assets/Hero/polaroid_stack.svg",
  },
  calendar: {
    base: "Assets/Calendar/calendar_base.svg",
    rings: "Assets/Calendar/calendar_rings.svg",
    foldIdle: "Assets/Calendar/calendar_fold_idle.svg",
    foldHover: "Assets/Calendar/calendar_fold_hover.svg",
    loosePapers: "Assets/Calendar/loose_papers.svg",
    // Optional flip sequence frames (flip_01.png .. flip_08.png) if provided later
    flipFrames: [], // TODO: Add Assets/Calendar/flip_01.png ... flip_08.png if available
  },
  cat: {
    idle: "Assets/Cat/cat_idle_sheet_transparent_1x.png",
    walk: "Assets/Cat/cat_walk_sheet_transparent_1x.png",
    run: "Assets/Cat/cat_run_sheet_transparent_1x.png",
    jump: "Assets/Cat/cat_jump_sheet_transparent_1x.png",
    jumpNoShadow: null, // TODO: Add Assets/Cat/cat_jump_noshadow_sheet_transparent_1x.png
    sit: "Assets/Cat/cat_sit_sheet_transparent_1x.png",
    groom: "Assets/Cat/cat_groom_sheet_transparent_1x.png",
    screenRun: "Assets/Cat/cat_screen_run_sheet_transparent_1x.png",
    pounce: "Assets/Cat/cat_pounce_sheet_transparent_1x.png",
    bubble: "Assets/Cat/bubble.svg",
  },
};

/* -------------------------------------------------------------------------- */
/* GBA Intro & Dialogue Constants                                             */
/* -------------------------------------------------------------------------- */
const GBA_SCREEN_POLYGON = "polygon(49.69% 14.31%, 82.68% 32.17%, 82.60% 57.49%, 49.61% 39.64%)";
const GBA_SCREEN_ON = "#0A27E1";
const GBA_SCREEN_OFF = "#0A0A0A";

const INTRO_POWER_ON_DELAY_MS = 800;
const INTRO_FLASH_MS = 60;
const INTRO_FADE_OUT_MS = 250;
const GBA_GREETING_TEXT = "Hello!";
const INTRO_HELLO_SHOW_MS = 1080;
const INTRO_HELLO_HIDE_MS = 2400;
const INTRO_PEEK_START_MS = 2350;
const INTRO_PEEK_BLINK_MS = 3000;
const INTRO_PEEK_END_MS = 3600;
const INTRO_WALK_IN_START_MS = 3900;
const INTRO_WALK_IN_DURATION_MS = 1750;
const INTRO_WALK_FRAME_MS = 140;
const INTRO_POUNCE_START_MS = 5650;
const INTRO_POUNCE_DURATION_MS = 780;
const INTRO_JUMP_START_MS = 6430;
const INTRO_JUMP_DURATION_MS = 640;
const INTRO_LAND_PAUSE_MS = 500;
const INTRO_SETTLE_WALK_MS = 520;

const DIALOGUE_FIRST_DELAY_MS = 8450;
const DIALOGUE_MIN_AFTER_LAND_MS = 1000;
const DIALOGUE_FIRST_VISIBLE_MS = 6000;
const DIALOGUE_STEP_GAP_MS = 10000;
const DIALOGUE_SIT_AFTER_BUBBLE1_MS = 4000;
const AUTO_SCROLL_DURATION_MS = 1800;

const INTRO_DIALOGUES = [
  "Hello there, my name is Yolk. I'm your assistant, here to help explain things.",
  "Well, let's go.",
  "Any minute now…",
  "I'll do it for you.",
];

/* -------------------------------------------------------------------------- */
/* Cat Sprite & Follow-Scroll Constants                                       */
/* -------------------------------------------------------------------------- */
// Actual attached PNGs in Assets/Cat/ are 2986x1280 (6 frames in 1 row).
const CAT_SHEET_COLS = 6;
const CAT_SHEET_ROWS = 1;
const CAT_GROUND_ANCHOR = { xPct: 50, yPct: 73 }; // Bottom-center of shadow

const SIT_CELL_W = 498;
const SIT_CELL_H = 1280;
const SIT_FRAMES = 6;
const CAT_SIT_AFTER_IDLE_MS = 5000;
const GROOM_FRAMES = 8;
const CAT_GROOM_DURATION_MS = 10000;
const CAT_GROOM_INTERVAL_MS = 10000;
const CAT_GROOM_FRAME_MS = 220;

const CAT_IDLE_FRAME_MS = 300;
const CAT_BLINK_MS = 130;
const CAT_BLINK_MIN_MS = 3000;
const CAT_BLINK_MAX_MS = 6000;
const CAT_TAIL_MIN_MS = 6000;
const CAT_TAIL_MAX_MS = 10000;
const CAT_TAIL_FRAME_MS = 220;

const CAT_WALK_FRAME_MS = 150;
const CAT_FAST_WALK_FRAME_MS = 100;
const CAT_SCROLL_FAST_PX_S = 1200;

const CAT_JUMP_FRAME_TIMINGS_MS = [110, 70, 80, 100, 100, 80, 90, 120];

const CAT_WALK_SPEED_PX_S = 340;
const CAT_WALK_MIN_MS = 700;
const CAT_WALK_MAX_MS = 2000;
const CAT_WALK_ACCEL_MS = 150;
const CAT_WALK_DECEL_MS = 250;
const CAT_OFFSCREEN_ENTRY_PX = 120;
const CAT_SCROLL_HYSTERESIS_PCT = 0.12; // 12% of viewport height
const CAT_FOLLOW_SCROLL_DELAY_MS = 120; // Delay after scroll before cat starts walking

const BUBBLE_TYPEWRITER_MS = 30;

/* -------------------------------------------------------------------------- */
/* Cat Anchors per Section (% of artboard)                                    */
/* -------------------------------------------------------------------------- */
const CAT_ANCHORS = {
  home: { leftPct: 22, topPct: 51, widthPct: 9.5, facingRight: true },
  works: { leftPct: 23, topPct: 43, widthPct: 9, facingRight: true },
  experience: { leftPct: 69, topPct: 45.5, widthPct: 9, facingRight: false },
  about: { leftPct: 69, topPct: 45, widthPct: 9, facingRight: false },
};

/* -------------------------------------------------------------------------- */
/* Selected Works / Books Constants & Data                                    */
/* -------------------------------------------------------------------------- */
const BOOK_HOVER_OFFSET_PCT = 4;
const BOOK_SELECTED_OFFSET_PCT = 24;
const BOOK_PULL_DIRECTION = [0.76, 0.48]; // Diagonal pull along stack plane
const BOOK_HOVER_MS = 320;
const BOOK_OPEN_PHASE1_MS = 500;
const BOOK_OPEN_PHASE2_MS = 900;
const BOOK_PAGE_TURN_MS = 650;
const BOOK_ALPHA_THRESHOLD = 20;

/**
 * BOOKS array: ordered front-to-back for display.
 * Draw order in DOM/canvas is back-to-front (reversed when rendering).
 * Stack layout positions are relative to the .books-stack container.
 */
const BOOKS = [
  {
    id: "simonter",
    title: "SIMONTER",
    selectable: true,
    iso: "Assets/Books/book_01_iso.svg",
    cover: null, // TODO: Add Assets/Books/book_01_cover.svg
    years: "2024",
    stackPos: { leftPct: 0, bottomPct: -3.12, widthPct: 36.3 },
    bubblePages: [
      "SIMONTER is an administrative control and reporting system built to simplify field monitoring.",
      "Designed dashboards, mobile-friendly forms, and clear status flows so teams finish reports faster.",
    ],
    pages: [
      {
        heading: "SIMONTER",
        text: "[PLACEHOLDER] Title Page — Administrative Control & Reporting Innovation (2024). Role: Lead Product Designer.",
      },
      {
        heading: "Overview",
        text: "[PLACEHOLDER] SIMONTER unifies scattered regional reporting into one guided workflow, cutting manual follow-ups and spreadsheet errors.",
        cat: true, // Yolk jumps in from the right on this page
      },
      {
        heading: "The Problem",
        text: "[PLACEHOLDER] Staff previously juggled fragmented chat threads and duplicate forms, making weekly verification slow and error-prone.",
      },
      {
        heading: "What I Did",
        text: "[PLACEHOLDER] Mapped end-to-end field bottlenecks, prototyped a step-by-step submission flow, and built a clean status-tracking UI.",
      },
      {
        heading: "The Result",
        text: "[PLACEHOLDER] Faster turnaround on routine reports, clearer accountability across units, and fewer incomplete submissions.",
      },
      {
        heading: "Reflection",
        text: "[PLACEHOLDER] Simplicity in operational tools comes from removing decisions, not adding more settings.",
      },
    ],
  },
  {
    id: "revamp",
    title: "REVAMP",
    selectable: true,
    iso: "Assets/Books/book_02_iso.png",
    cover: null, // TODO: Add Assets/Books/book_02_cover.svg
    years: "2023",
    stackPos: { leftPct: 12.5, bottomPct: -3.12, widthPct: 40.2 },
    bubblePages: [
      "REVAMP modernized a legacy workflow into a crisp, predictable interface for everyday users.",
      "Reduced cognitive load by grouping actions into clear, scannable stages.",
    ],
    pages: [
      {
        heading: "REVAMP",
        text: "[PLACEHOLDER] Title Page — Core Platform Redesign (2023). Role: Senior UI/UX Designer.",
      },
      {
        heading: "Overview",
        text: "[PLACEHOLDER] A full visual and structural overhaul of a multi-step service portal used daily by thousands of customers.",
      },
      {
        heading: "The Problem",
        text: "[PLACEHOLDER] Years of incremental features left key actions buried under inconsistent menus and dense forms.",
      },
      {
        heading: "What I Did",
        text: "[PLACEHOLDER] Audited every screen, established a modular component system, and rewrote microcopy for clarity.",
      },
      {
        heading: "The Result",
        text: "[PLACEHOLDER] Higher task completion rates and noticeably fewer support tickets around navigation.",
      },
      {
        heading: "Reflection",
        text: "[PLACEHOLDER] Good structure beats decoration—once hierarchy is right, the UI feels effortless.",
      },
    ],
  },
  {
    id: "kreditplus",
    title: "KREDITPLUS",
    selectable: true,
    iso: "Assets/Books/book_03_iso.svg",
    cover: null, // TODO: Add Assets/Books/book_03_cover.svg
    years: "2023–2025",
    stackPos: { leftPct: 29, bottomPct: -3.12, widthPct: 31.6 },
    bubblePages: [
      "Kreditplus is a mobile app—for 2+ years I researched problems, designed fixes, and tested them.",
      "Focused on making financing applications transparent, calm, and easy to finish.",
    ],
    pages: [
      {
        heading: "KREDITPLUS",
        text: "[PLACEHOLDER] Title Page — Mobile Financing Experience (2023–2025). Role: Product Designer.",
      },
      {
        heading: "Overview",
        text: "[PLACEHOLDER] Redesigned core onboarding, repayment visibility, and credit simulation flows for mobile users.",
      },
      {
        heading: "The Problem",
        text: "[PLACEHOLDER] Users dropped off mid-application due to unclear document requirements and dense financial jargon.",
      },
      {
        heading: "What I Did",
        text: "[PLACEHOLDER] Ran usability sessions, simplified KYC capture, and introduced plain-language progress indicators.",
      },
      {
        heading: "The Result",
        text: "[PLACEHOLDER] Smoother application completion and stronger trust at key decision moments.",
      },
      {
        heading: "Reflection",
        text: "[PLACEHOLDER] Financial products earn trust through clarity—every label and step matters.",
      },
    ],
  },
  {
    id: "placeholder-book",
    title: "[PLACEHOLDER] Case Study",
    selectable: true,
    iso: "Assets/Books/book_04_iso.png",
    cover: null, // TODO: Add Assets/Books/book_04_cover.svg
    years: "2022",
    stackPos: { leftPct: 37, bottomPct: -3.12, widthPct: 40.2 },
    bubblePages: [
      "[PLACEHOLDER] This fourth book holds another selected case study waiting to be filled in.",
      "[PLACEHOLDER] Click again to preview the 3D book reader layout.",
    ],
    pages: [
      {
        heading: "[PLACEHOLDER] Title",
        text: "[PLACEHOLDER] Title Page — Project subtitle, year, and role go here.",
      },
      {
        heading: "Overview",
        text: "[PLACEHOLDER] Brief summary of the project scope, team, and goals.",
      },
      {
        heading: "The Problem",
        text: "[PLACEHOLDER] Describe the user pain point or business bottleneck.",
      },
      {
        heading: "What I Did",
        text: "[PLACEHOLDER] Outline research, flows, iterations, and collaboration.",
      },
      {
        heading: "The Result",
        text: "[PLACEHOLDER] Share measurable outcomes or qualitative impact.",
      },
      {
        heading: "Reflection",
        text: "[PLACEHOLDER] Key takeaway from shipping this project.",
      },
    ],
  },
  {
    id: "filler-books",
    title: "Archive",
    selectable: false,
    iso: "Assets/Books/filler_books.svg",
    cover: null,
    years: "",
    stackPos: { leftPct: 44.1, bottomPct: -3.12, widthPct: 50 },
    bubblePages: [],
    pages: [],
  },
];

/* -------------------------------------------------------------------------- */
/* Works Experience / Flip Calendar Constants & Data                          */
/* -------------------------------------------------------------------------- */
const SHEET_LEFT_PCT = 15.48;
const SHEET_WIDTH_PCT = 84.52;
const SHEET_EDGE_ANGLE_DEG = -29.6;
const SHEET_PIVOT = { x: "44.3%", y: "19.2%" };
const FLIP_DIRECTION = -1;
const FLIP_LIFT_PCT = 2;
const FLIP_DURATION = 800;
const SHEET_FLIP_MS = FLIP_DURATION;
const FOLD_LEFT = 27.8;
const FOLD_TOP = 92.6;
const FOLD_WIDTH = 11.3;
const FOLD_BACK_LEFT = 94;
const FOLD_BACK_TOP = 59;
const FOLD_BACK_WIDTH = 10;
const FOLD_BACK_ENABLED = false;

const EXPERIENCES = [
  {
    id: "kreditplus",
    years: "2023–2025",
    company: "Kreditplus",
    sheet: "Assets/Calendar/calendar_sheet_1.svg",
    bubblePages: [
      "At Kreditplus (2023–2025), I designed mobile financing flows that helped users finish applications with confidence.",
      "I partnered closely with engineers and researchers to test prototypes and ship steady improvements.",
    ],
  },
  {
    id: "exp-2",
    years: "2021–2023",
    company: "[PLACEHOLDER] Studio Two",
    sheet: null, // TODO: Add Assets/Calendar/calendar_sheet_2.svg
    bubblePages: [
      "[PLACEHOLDER] From 2021–2023, I worked on design systems and web applications for growing product teams.",
      "[PLACEHOLDER] Focused on reusable UI patterns and accessible component libraries.",
    ],
  },
  {
    id: "exp-3",
    years: "2019–2021",
    company: "[PLACEHOLDER] Agency Three",
    sheet: null, // TODO: Add Assets/Calendar/calendar_sheet_3.svg
    bubblePages: [
      "[PLACEHOLDER] Between 2019–2021, I crafted digital experiences, brand interfaces, and interactive prototypes.",
    ],
  },
  {
    id: "exp-4",
    years: "2018–2019",
    company: "[PLACEHOLDER] Early Works",
    sheet: null, // TODO: Add Assets/Calendar/calendar_sheet_4.svg
    bubblePages: [
      "[PLACEHOLDER] In 2018–2019, I started out building visual layouts, icons, and front-end prototypes.",
    ],
  },
];


window.PORTFOLIO_CONFIG = {
  MASCOT_NAME,
  HERO_TITLE,
  HERO_SUBLINE,
  HERO_SUBLINE_HIGHLIGHT,
  SELECTED_HEADING,
  SELECTED_TEXT,
  SELECT_PROMPT,
  EXPERIENCE_HEADING,
  EXPERIENCE_TEXT,
  ABOUT_HEADING,
  ASSETS,
  GBA_SCREEN_POLYGON,
  GBA_SCREEN_ON,
  GBA_SCREEN_OFF,
  INTRO_POWER_ON_DELAY_MS,
  INTRO_FLASH_MS,
  INTRO_FADE_OUT_MS,
  GBA_GREETING_TEXT,
  INTRO_HELLO_SHOW_MS,
  INTRO_HELLO_HIDE_MS,
  INTRO_PEEK_START_MS,
  INTRO_PEEK_BLINK_MS,
  INTRO_PEEK_END_MS,
  INTRO_WALK_IN_START_MS,
  INTRO_WALK_IN_DURATION_MS,
  INTRO_WALK_FRAME_MS,
  INTRO_POUNCE_START_MS,
  INTRO_POUNCE_DURATION_MS,
  INTRO_JUMP_START_MS,
  INTRO_JUMP_DURATION_MS,
  INTRO_LAND_PAUSE_MS,
  INTRO_SETTLE_WALK_MS,
  DIALOGUE_FIRST_DELAY_MS,
  DIALOGUE_MIN_AFTER_LAND_MS,
  DIALOGUE_FIRST_VISIBLE_MS,
  DIALOGUE_STEP_GAP_MS,
  DIALOGUE_SIT_AFTER_BUBBLE1_MS,
  AUTO_SCROLL_DURATION_MS,
  INTRO_DIALOGUES,
  CAT_SHEET_COLS,
  CAT_SHEET_ROWS,
  CAT_GROUND_ANCHOR,
  SIT_CELL_W,
  SIT_CELL_H,
  SIT_FRAMES,
  CAT_IDLE_FRAME_MS,
  CAT_SIT_AFTER_IDLE_MS,
  GROOM_FRAMES,
  CAT_GROOM_DURATION_MS,
  CAT_GROOM_INTERVAL_MS,
  CAT_GROOM_FRAME_MS,
  CAT_BLINK_MS,
  CAT_BLINK_MIN_MS,
  CAT_BLINK_MAX_MS,
  CAT_TAIL_MIN_MS,
  CAT_TAIL_MAX_MS,
  CAT_TAIL_FRAME_MS,
  CAT_WALK_FRAME_MS,
  CAT_FAST_WALK_FRAME_MS,
  CAT_SCROLL_FAST_PX_S,
  CAT_JUMP_FRAME_TIMINGS_MS,
  CAT_WALK_SPEED_PX_S,
  CAT_WALK_MIN_MS,
  CAT_WALK_MAX_MS,
  CAT_WALK_ACCEL_MS,
  CAT_WALK_DECEL_MS,
  CAT_OFFSCREEN_ENTRY_PX,
  CAT_SCROLL_HYSTERESIS_PCT,
  CAT_FOLLOW_SCROLL_DELAY_MS,
  BUBBLE_TYPEWRITER_MS,
  CAT_ANCHORS,
  BOOK_HOVER_OFFSET_PCT,
  BOOK_SELECTED_OFFSET_PCT,
  BOOK_PULL_DIRECTION,
  BOOK_HOVER_MS,
  BOOK_OPEN_PHASE1_MS,
  BOOK_OPEN_PHASE2_MS,
  BOOK_PAGE_TURN_MS,
  BOOK_ALPHA_THRESHOLD,
  BOOKS,
  SHEET_LEFT_PCT,
  SHEET_WIDTH_PCT,
  SHEET_EDGE_ANGLE_DEG,
  SHEET_PIVOT,
  FLIP_DIRECTION,
  FLIP_LIFT_PCT,
  FLIP_DURATION,
  SHEET_FLIP_MS,
  FOLD_LEFT,
  FOLD_TOP,
  FOLD_WIDTH,
  FOLD_BACK_LEFT,
  FOLD_BACK_TOP,
  FOLD_BACK_WIDTH,
  FOLD_BACK_ENABLED,
  EXPERIENCES,
};
