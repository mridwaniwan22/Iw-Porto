(() => {
/**
 * main.js
 * Modular portfolio controller:
 *  - initHeader()
 *  - initCatEngine()
 *  - initHome()
 *  - initWorks()
 *  - initExperience()
 *  - initAbout()
 *
 * NOTE: Run via a local HTTP server (e.g. `npx serve`), because canvas
 * pixel reads (getImageData) for book/calendar hit-testing are blocked on file://.
 */

const {
  ABOUT_HEADING,
  ASSETS,
  AUTO_SCROLL_DURATION_MS,
  BOOK_ALPHA_THRESHOLD,
  BOOK_HOVER_MS,
  BOOK_HOVER_OFFSET_PCT,
  BOOK_OPEN_PHASE1_MS,
  BOOK_OPEN_PHASE2_MS,
  BOOK_PAGE_TURN_MS,
  BOOK_PULL_DIRECTION,
  BOOK_SELECTED_OFFSET_PCT,
  BOOKS,
  BUBBLE_TYPEWRITER_MS,
  CAT_ANCHORS,
  CAT_BLINK_MAX_MS,
  CAT_BLINK_MIN_MS,
  CAT_BLINK_MS,
  CAT_FAST_WALK_FRAME_MS,
  CAT_FOLLOW_SCROLL_DELAY_MS,
  CAT_IDLE_FRAME_MS,
  CAT_JUMP_FRAME_TIMINGS_MS,
  CAT_OFFSCREEN_ENTRY_PX,
  CAT_SCROLL_FAST_PX_S,
  CAT_SCROLL_HYSTERESIS_PCT,
  CAT_SHEET_COLS,
  CAT_SHEET_ROWS,
  CAT_GROOM_DURATION_MS,
  CAT_GROOM_FRAME_MS,
  CAT_GROOM_INTERVAL_MS,
  GROOM_FRAMES,
  CAT_SIT_AFTER_IDLE_MS,
  CAT_TAIL_FRAME_MS,
  CAT_TAIL_MAX_MS,
  CAT_TAIL_MIN_MS,
  CAT_WALK_ACCEL_MS,
  CAT_WALK_DECEL_MS,
  CAT_WALK_FRAME_MS,
  CAT_WALK_MAX_MS,
  CAT_WALK_MIN_MS,
  CAT_WALK_SPEED_PX_S,
  DIALOGUE_FIRST_DELAY_MS,
  DIALOGUE_FIRST_VISIBLE_MS,
  DIALOGUE_MIN_AFTER_LAND_MS,
  DIALOGUE_SIT_AFTER_BUBBLE1_MS,
  DIALOGUE_STEP_GAP_MS,
  EXPERIENCE_HEADING,
  EXPERIENCE_TEXT,
  EXPERIENCES,
  GBA_GREETING_TEXT,
  GBA_SCREEN_POLYGON,
  INTRO_HELLO_HIDE_MS,
  INTRO_HELLO_SHOW_MS,
  INTRO_PEEK_BLINK_MS,
  INTRO_PEEK_END_MS,
  INTRO_PEEK_START_MS,
  INTRO_POUNCE_DURATION_MS,
  INTRO_POUNCE_START_MS,
  INTRO_WALK_FRAME_MS,
  INTRO_WALK_IN_DURATION_MS,
  INTRO_WALK_IN_START_MS,
  HERO_SUBLINE,
  HERO_SUBLINE_HIGHLIGHT,
  HERO_TITLE,
  INTRO_DIALOGUES,
  INTRO_FADE_OUT_MS,
  INTRO_FLASH_MS,
  INTRO_JUMP_DURATION_MS,
  INTRO_LAND_PAUSE_MS,
  INTRO_SETTLE_WALK_MS,
  INTRO_JUMP_START_MS,
  INTRO_POWER_ON_DELAY_MS,
  SELECT_PROMPT,
  SELECTED_HEADING,
  SELECTED_TEXT,
  FLIP_DIRECTION,
  FLIP_DURATION,
  FLIP_LIFT_PCT,
  FOLD_BACK_ENABLED,
  FOLD_BACK_LEFT,
  FOLD_BACK_TOP,
  FOLD_BACK_WIDTH,
  FOLD_LEFT,
  FOLD_TOP,
  FOLD_WIDTH,
  SHEET_EDGE_ANGLE_DEG,
  SHEET_FLIP_MS,
  SHEET_LEFT_PCT,
  SHEET_PIVOT,
  SHEET_WIDTH_PCT,
  SIT_FRAMES,
} = window.PORTFOLIO_CONFIG;

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* -------------------------------------------------------------------------- */
/* Utility Helpers                                                            */
/* -------------------------------------------------------------------------- */
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Collects page-space bounding boxes of all text blocks and desk illustrations
 * so the cat steers around them instead of walking through them.
 */
function getWalkObstacles() {
  const selectors = [
    ".home-copy",
    ".works-copy",
    ".experience-copy",
    ".about-placeholder",
    ".home-cassette-player",
    ".home-cassette-tape",
    ".home-gba",
    ".home-paper-sheets",
    ".home-polaroid-stack",
    ".works-other-books",
    ".books-stack",
    ".calendar-stage",
    ".calendar-controls",
    ".experience-loose-papers",
  ];
  const pad = 18;
  const rects = [];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    rects.push({
      left: r.left + window.scrollX - pad,
      right: r.right + window.scrollX + pad,
      top: r.top + window.scrollY - pad,
      bottom: r.bottom + window.scrollY + pad,
    });
  }
  return rects;
}

/**
 * 2D grid A* pathfinder that routes the cat around obstacles between (startX, startY)
 * and (endX, endY), returning simplified waypoints.
 */
function computeAvoidancePath(startX, startY, endX, endY) {
  const obstacles = getWalkObstacles();
  const cell = 44;
  const pageW = Math.max(document.documentElement.clientWidth, 400);
  const minX = 24;
  const maxX = pageW - 24;
  const minY = Math.max(20, Math.min(startY, endY) - 220);
  const maxY = Math.max(startY, endY) + 220;

  const cols = Math.max(4, Math.ceil((maxX - minX) / cell));
  const rows = Math.max(4, Math.ceil((maxY - minY) / cell));

  const toGrid = (x, y) => [
    clamp(Math.floor((x - minX) / cell), 0, cols - 1),
    clamp(Math.floor((y - minY) / cell), 0, rows - 1),
  ];
  const toWorld = (gx, gy) => ({
    x: minX + (gx + 0.5) * cell,
    y: minY + (gy + 0.5) * cell,
  });

  const [sx, sy] = toGrid(startX, startY);
  const [ex, ey] = toGrid(endX, endY);

  const isBlocked = (gx, gy) => {
    if ((gx === sx && gy === sy) || (gx === ex && gy === ey)) return false;
    const pt = toWorld(gx, gy);
    if (Math.hypot(pt.x - startX, pt.y - startY) < 48) return false;
    if (Math.hypot(pt.x - endX, pt.y - endY) < 48) return false;
    for (const o of obstacles) {
      if (pt.x >= o.left && pt.x <= o.right && pt.y >= o.top && pt.y <= o.bottom) {
        return true;
      }
    }
    return false;
  };

  const key = (gx, gy) => `${gx},${gy}`;
  const open = [{ gx: sx, gy: sy, g: 0, f: Math.hypot(ex - sx, ey - sy) }];
  const cameFrom = new Map();
  const gScore = new Map([[key(sx, sy), 0]]);
  const closed = new Set();

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414],
  ];

  let found = false;
  let steps = 0;
  while (open.length && steps < 2500) {
    steps++;
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    if (cur.gx === ex && cur.gy === ey) {
      found = true;
      break;
    }
    const cKey = key(cur.gx, cur.gy);
    if (closed.has(cKey)) continue;
    closed.add(cKey);

    for (const [dx, dy, cost] of dirs) {
      const nx = cur.gx + dx;
      const ny = cur.gy + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const nKey = key(nx, ny);
      if (closed.has(nKey) || isBlocked(nx, ny)) continue;

      const tentativeG = cur.g + cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, cKey);
        gScore.set(nKey, tentativeG);
        open.push({ gx: nx, gy: ny, g: tentativeG, f: tentativeG + Math.hypot(ex - nx, ey - ny) });
      }
    }
  }

  if (!found) {
    return [{ x: startX, y: startY }, { x: endX, y: endY }];
  }

  const raw = [];
  let ck = key(ex, ey);
  while (ck && ck !== key(sx, sy)) {
    const [gx, gy] = ck.split(",").map(Number);
    raw.unshift(toWorld(gx, gy));
    ck = cameFrom.get(ck);
  }
  const pts = [{ x: startX, y: startY }, ...raw.slice(0, -1), { x: endX, y: endY }];

  // String-pulling / line-of-sight smoothing to eliminate staircase turns
  const isSegmentClear = (a, b) => {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const samples = Math.max(2, Math.ceil(dist / 22));
    for (let s = 1; s < samples; s++) {
      const f = s / samples;
      const px = a.x + (b.x - a.x) * f;
      const py = a.y + (b.y - a.y) * f;
      if (Math.hypot(px - startX, py - startY) < 48) continue;
      if (Math.hypot(px - endX, py - endY) < 48) continue;
      for (const o of obstacles) {
        if (px >= o.left && px <= o.right && py >= o.top && py <= o.bottom) {
          return false;
        }
      }
    }
    return true;
  };

  if (isSegmentClear(pts[0], pts[pts.length - 1])) {
    return [pts[0], pts[pts.length - 1]];
  }

  const smoothed = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let furthest = i + 1;
    for (let j = pts.length - 1; j > i + 1; j--) {
      if (isSegmentClear(pts[i], pts[j])) {
        furthest = j;
        break;
      }
    }
    smoothed.push(pts[furthest]);
    i = furthest;
  }
  return smoothed;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

/* -------------------------------------------------------------------------- */
/* Module 1: Header & Navigation                                              */
/* -------------------------------------------------------------------------- */
function initHeader(onUserAction) {
  const toggleBtn = document.getElementById("navToggle");
  const nav = document.getElementById("siteNav");
  const pills = Array.from(document.querySelectorAll(".nav-pill"));

  if (toggleBtn && nav) {
    toggleBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(open));
    });
  }

  pills.forEach((pill) => {
    pill.addEventListener("click", (e) => {
      onUserAction?.();
      const targetId = pill.getAttribute("href");
      const targetEl = targetId ? document.querySelector(targetId) : null;
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({
          behavior: prefersReducedMotion.matches ? "auto" : "smooth",
        });
      }
      if (nav?.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggleBtn?.setAttribute("aria-expanded", "false");
      }
    });
  });

  // Update active nav pill based on visible section
  const sections = ["home", "works", "experience", "about"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateActiveNav() {
    const viewMid = window.scrollY + window.innerHeight * 0.45;
    let activeKey = "home";
    for (const sec of sections) {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      if (viewMid >= top && viewMid < bottom) {
        activeKey = sec.id === "experience" ? "works" : sec.id;
        break;
      }
    }
    pills.forEach((p) => {
      p.classList.toggle("is-active", p.dataset.nav === activeKey);
    });
  }

  window.addEventListener("scroll", updateActiveNav, { passive: true });
  updateActiveNav();
}

/* -------------------------------------------------------------------------- */
/* Module 2: Global Cat Engine & Speech Bubble                                */
/* -------------------------------------------------------------------------- */
function initCatEngine() {
  const catActor = document.getElementById("catActor");
  const catCanvas = document.getElementById("catCanvas");
  const catJumpShadow = document.getElementById("catJumpShadow");
  const bubbleEl = document.getElementById("catBubble");
  const bubbleTextEl = document.getElementById("catBubbleText");
  const bubblePagerEl = document.getElementById("catBubblePager");
  const bubblePrevBtn = document.getElementById("bubblePrevBtn");
  const bubbleNextBtn = document.getElementById("bubbleNextBtn");

  const ctx = catCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const sheets = {
    idle: null,
    walk: null,
    run: null,
    jump: null,
    sit: null,
    groom: null,
  };

  const state = {
    ready: false,
    visible: false,
    mode: "idle", // "idle" | "walk" | "jump" | "sit"
    frame: 0,
    facingRight: false,
    posX: 0, // page-space center-x of ground anchor
    posY: 0, // page-space bottom-y of ground anchor
    scale: 1,
    currentSection: "home",
    walking: false,
    walkRaf: null,
    lastScrollY: window.scrollY,
    lastScrollTs: performance.now(),
    fastScrollTimer: null,
    // Idle timers
    lastFrameTs: performance.now(),
    nextBlinkTs: performance.now() + 3800,
    blinkUntilTs: 0,
    nextTailTs: performance.now() + 7200,
    tailUntilTs: 0,
    // Bubble state
    bubblePages: [],
    bubblePageIndex: 0,
    typewriterTimer: null,
    bubbleAutoHideTimer: null,
    sectionBubbles: {
      home: [],
      works: [SELECT_PROMPT],
      experience: EXPERIENCES[0].bubblePages,
      about: ["[PLACEHOLDER] About section is coming soon!"],
    },
  };

  // Load attached cat sprite sheets independently so idle renders immediately
  loadImage(ASSETS.cat.idle).then((img) => {
    sheets.idle = img;
    state.ready = true;
    renderFrame();
  });
  loadImage(ASSETS.cat.walk).then((img) => {
    sheets.walk = img;
  });
  if (ASSETS.cat.run) {
    loadImage(ASSETS.cat.run).then((img) => {
      sheets.run = img;
    });
  }
  loadImage(ASSETS.cat.jump).then((img) => {
    sheets.jump = img;
  });
  if (ASSETS.cat.sit) {
    loadImage(ASSETS.cat.sit).then((img) => {
      sheets.sit = img;
    });
  }
  if (ASSETS.cat.groom) {
    loadImage(ASSETS.cat.groom).then((img) => {
      sheets.groom = img;
    });
  }

  function getAnchorPageCoords(sectionId) {
    const anchor = document.querySelector(`[data-cat-anchor="${sectionId}"]`);
    if (!anchor) return { x: 200, y: 300, width: 110 };
    const rect = anchor.getBoundingClientRect();
    return {
      x: rect.left + window.scrollX + rect.width / 2,
      y: rect.top + window.scrollY + rect.height,
      width: rect.width,
    };
  }

  function setPosition(pageX, pageY, scale = 1) {
    state.posX = pageX;
    state.posY = pageY;
    state.scale = scale;
    const anchor = getAnchorPageCoords(state.currentSection);
    const displayW = Math.max(64, Math.round(anchor.width * scale));
    const displayH = Math.round(displayW * (1280 / 497.67) * 0.52);

    if (catCanvas.width !== displayW || catCanvas.height !== displayH) {
      catCanvas.width = displayW;
      catCanvas.height = displayH;
      ctx.imageSmoothingEnabled = false;
    }

    catActor.style.transform = `translate3d(${Math.round(pageX - displayW / 2)}px, ${Math.round(
      pageY - displayH
    )}px, 0)`;
    catActor.style.opacity = state.visible ? "1" : "0";
    positionBubble();
  }

  function renderFrame() {
    if (!state.ready) return;
    const sheet = sheets[state.mode] || sheets.idle;
    if (!sheet) return;

    const cols =
      state.mode === "groom" && GROOM_FRAMES
        ? GROOM_FRAMES
        : state.mode === "sit" && SIT_FRAMES
        ? SIT_FRAMES
        : CAT_SHEET_COLS;
    const col = clamp(state.frame % cols, 0, cols - 1);
    const srcX = Math.round((col * sheet.width) / cols);
    const nextX = Math.round(((col + 1) * sheet.width) / cols);
    const cellW = nextX - srcX;
    // Crop vertically to the actual character band (y 260..960 of 1280) so sizing matches artboard anchor
    const srcY = Math.round(sheet.height * 0.2);
    const srcH = Math.round(sheet.height * 0.56);

    ctx.clearRect(0, 0, catCanvas.width, catCanvas.height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (state.facingRight) {
      ctx.translate(catCanvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      sheet,
      srcX,
      srcY,
      cellW,
      srcH,
      0,
      0,
      catCanvas.width,
      catCanvas.height
    );
    ctx.restore();
  }

  // Track inactivity (5s without scroll or hover -> sit; scroll/hover -> stand)
  let lastActivityTs = performance.now();
  let isCatHovered = false;

  function wakeCatToStand() {
    lastActivityTs = performance.now();
    if (state.mode === "sit" || state.mode === "groom") {
      state.mode = "idle";
      idleStep = 0;
      state.lastFrameTs = lastActivityTs;
    }
  }

  let nextGroomTs = 0;
  let groomUntilTs = 0;

  catActor.addEventListener("pointerenter", () => {
    isCatHovered = true;
    wakeCatToStand();
  });
  catActor.addEventListener("pointerleave", () => {
    isCatHovered = false;
    lastActivityTs = performance.now();
  });
  catActor.addEventListener("click", wakeCatToStand);
  window.addEventListener("scroll", wakeCatToStand, { passive: true });
  window.addEventListener("pointermove", wakeCatToStand, { passive: true });

  // Main animation tick for idle / sit / walk / blink / tail (only redraw when frame changes)
  // Smooth idle sway (frames 0, 4, 5 share nearly identical posture — no sudden upward snap)
  const idleCycle = [0, 4, 5, 4];
  const sitCycle = [0, 4, 5, 4];
  const tailCycle = [4, 1, 2, 1, 4];
  const tailDurationMs = tailCycle.length * CAT_TAIL_FRAME_MS;
  let idleStep = 0;
  let sitStep = 0;
  let lastRenderedKey = "";

  function tick(now) {
    if (state.ready && state.visible) {
      let nextFrame = state.frame;

      // After 5 seconds without scrolling or hovering, transition from standing idle to sitting
      if (
        state.mode === "idle" &&
        !state.walking &&
        !isCatHovered &&
        sheets.sit &&
        now - lastActivityTs >= CAT_SIT_AFTER_IDLE_MS
      ) {
        state.mode = "sit";
        sitStep = 0;
        nextGroomTs = now + CAT_GROOM_INTERVAL_MS;
        state.lastFrameTs = now;
      }

      // Repeat cycle while resting: 10s sit -> 10s lick -> 10s sit -> ...
      if (state.mode === "sit" && !state.walking && !isCatHovered && sheets.groom && now >= nextGroomTs) {
        state.mode = "groom";
        state.frame = 0;
        groomUntilTs = now + CAT_GROOM_DURATION_MS;
        state.lastFrameTs = now;
      } else if (state.mode === "groom" && now >= groomUntilTs) {
        state.mode = "sit";
        sitStep = 0;
        nextGroomTs = now + CAT_GROOM_INTERVAL_MS;
        state.lastFrameTs = now;
      }

      if (state.mode === "groom") {
        if (now - state.lastFrameTs >= CAT_GROOM_FRAME_MS) {
          state.lastFrameTs = now;
          nextFrame = (state.frame + 1) % GROOM_FRAMES;
        }
      } else if (state.mode === "sit") {
        if (now < state.blinkUntilTs) {
          nextFrame = 3; // Sitting blink frame
          state.lastFrameTs = now;
        } else if (now >= state.nextBlinkTs) {
          state.blinkUntilTs = now + CAT_BLINK_MS;
          state.nextBlinkTs =
            now + CAT_BLINK_MIN_MS + Math.random() * (CAT_BLINK_MAX_MS - CAT_BLINK_MIN_MS);
          state.lastFrameTs = now;
          nextFrame = 3;
        } else {
          if (now - state.lastFrameTs >= CAT_IDLE_FRAME_MS) {
            state.lastFrameTs = now;
            sitStep = (sitStep + 1) % sitCycle.length;
          }
          nextFrame = sitCycle[sitStep];
        }
      } else if (state.mode === "idle") {
        if (now < state.blinkUntilTs) {
          nextFrame = 3; // Blink frame
          state.lastFrameTs = now;
        } else if (now < state.tailUntilTs) {
          const elapsed = tailDurationMs - (state.tailUntilTs - now);
          const tailIdx = Math.min(
            tailCycle.length - 1,
            Math.max(0, Math.floor(elapsed / CAT_TAIL_FRAME_MS))
          );
          nextFrame = tailCycle[tailIdx];
          state.lastFrameTs = now;
        } else if (now >= state.nextBlinkTs) {
          state.blinkUntilTs = now + CAT_BLINK_MS;
          state.nextBlinkTs =
            now + CAT_BLINK_MIN_MS + Math.random() * (CAT_BLINK_MAX_MS - CAT_BLINK_MIN_MS);
          state.lastFrameTs = now;
          nextFrame = 3;
        } else if (now >= state.nextTailTs) {
          state.tailUntilTs = now + tailDurationMs;
          state.nextTailTs =
            now + CAT_TAIL_MIN_MS + Math.random() * (CAT_TAIL_MAX_MS - CAT_TAIL_MIN_MS);
          state.lastFrameTs = now;
          nextFrame = tailCycle[0];
        } else {
          if (now - state.lastFrameTs >= CAT_IDLE_FRAME_MS) {
            state.lastFrameTs = now;
            idleStep = (idleStep + 1) % idleCycle.length;
          }
          nextFrame = idleCycle[idleStep];
        }
      } else if (state.mode === "walk" || state.mode === "run") {
        const interval = state.mode === "run" || state.fastWalk ? CAT_FAST_WALK_FRAME_MS : CAT_WALK_FRAME_MS;
        if (now - state.lastFrameTs >= interval) {
          state.lastFrameTs = now;
          nextFrame = (state.frame + 1) % CAT_SHEET_COLS;
        }
      }

      const key = `${state.mode}:${nextFrame}:${state.facingRight}:${catCanvas.width}`;
      if (key !== lastRenderedKey) {
        state.frame = nextFrame;
        lastRenderedKey = key;
        renderFrame();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* Speech Bubble Controller (anchored in page space right above the cat) --- */
  function positionBubble() {
    if (!bubbleEl.classList.contains("is-visible")) return;
    const bw = bubbleEl.offsetWidth || 260;
    const bh = bubbleEl.offsetHeight || 248;
    const margin = 16;
    const pageW = Math.max(document.documentElement.clientWidth, 320);

    const catH = catCanvas.height || 120;
    const idealLeft = state.posX - bw * 0.72; // Align tail near bottom-right of bubble with cat
    const idealTop = state.posY - catH - bh - 10;

    const clampedLeft = clamp(idealLeft, margin, pageW - bw - margin);
    const clampedTop = Math.max(16, idealTop);

    bubbleEl.style.left = `${Math.round(clampedLeft)}px`;
    bubbleEl.style.top = `${Math.round(clampedTop)}px`;
  }

  function renderBubblePage() {
    clearInterval(state.typewriterTimer);
    const pageText = state.bubblePages[state.bubblePageIndex] || "";
    const total = state.bubblePages.length;

    const hideArrows = total <= 1 || state.currentSection === "home";
    bubblePagerEl.hidden = hideArrows;
    const svgArrows = document.getElementById("bubbleSvgArrows");
    const svgPrev = document.getElementById("bubbleSvgPrev");
    const svgNext = document.getElementById("bubbleSvgNext");
    if (svgArrows) svgArrows.style.display = hideArrows ? "none" : "inline";
    bubblePrevBtn.disabled = state.bubblePageIndex <= 0;
    bubbleNextBtn.disabled = state.bubblePageIndex >= total - 1;
    if (svgPrev) svgPrev.setAttribute("fill-opacity", bubblePrevBtn.disabled ? "0.25" : "1");
    if (svgNext) svgNext.setAttribute("fill-opacity", bubbleNextBtn.disabled ? "0.25" : "1");

    if (prefersReducedMotion.matches) {
      bubbleTextEl.textContent = pageText;
      positionBubble();
      return;
    }

    bubbleTextEl.textContent = "";
    let idx = 0;
    state.typewriterTimer = setInterval(() => {
      idx += 1;
      bubbleTextEl.textContent = pageText.slice(0, idx);
      positionBubble();
      if (idx >= pageText.length) {
        clearInterval(state.typewriterTimer);
      }
    }, BUBBLE_TYPEWRITER_MS);
  }

  function showBubble(pages, { autoHideMs = null } = {}) {
    clearTimeout(state.bubbleAutoHideTimer);
    const list = Array.isArray(pages) ? pages : [pages];
    if (!list.length || !list[0]) {
      hideBubble();
      return;
    }
    state.bubblePages = list;
    state.bubblePageIndex = 0;
    bubbleEl.classList.add("is-visible");
    renderBubblePage();
    positionBubble();

    if (autoHideMs) {
      state.bubbleAutoHideTimer = setTimeout(() => hideBubble(), autoHideMs);
    }
  }

  function hideBubble() {
    clearInterval(state.typewriterTimer);
    clearTimeout(state.bubbleAutoHideTimer);
    bubbleEl.classList.remove("is-visible");
  }

  bubblePrevBtn.addEventListener("click", () => {
    if (state.bubblePageIndex > 0) {
      state.bubblePageIndex -= 1;
      renderBubblePage();
    }
  });

  bubbleNextBtn.addEventListener("click", () => {
    if (state.bubblePageIndex < state.bubblePages.length - 1) {
      state.bubblePageIndex += 1;
      renderBubblePage();
    }
  });

  /* Walk Between Anchors on Scroll ----------------------------------------- */
  function walkToSection(sectionId, { instant = false } = {}) {
    state.currentSection = sectionId;
    const target = getAnchorPageCoords(sectionId);

    if (instant || prefersReducedMotion.matches) {
      if (state.walkRaf) cancelAnimationFrame(state.walkRaf);
      state.walking = false;
      state.mode = "idle";
      state.facingRight = CAT_ANCHORS[sectionId]?.facingRight ?? false;
      setPosition(target.x, target.y, 1);
      renderFrame();
      const pages = state.sectionBubbles[sectionId];
      if (pages?.length) showBubble(pages);
      return;
    }

    if (state.walkRaf) cancelAnimationFrame(state.walkRaf);
    hideBubble();

    let startX = state.posX;
    let startY = state.posY;
    const distFromTarget = Math.hypot(target.x - startX, target.y - startY);

    // If starting more than 1 viewport away, enter from 120px outside viewport edge
    if (distFromTarget > window.innerHeight) {
      const fromTop = startY < target.y;
      startY = fromTop
        ? window.scrollY - CAT_OFFSCREEN_ENTRY_PX
        : window.scrollY + window.innerHeight + CAT_OFFSCREEN_ENTRY_PX;
      startX = target.x + (startX < target.x ? -80 : 80);
    }

    // Build obstacle-avoidance path around all text and desk illustrations
    const path = computeAvoidancePath(startX, startY, target.x, target.y);
    const segLens = [];
    let totalDist = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const d = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);
      segLens.push(d);
      totalDist += d;
    }
    const duration = clamp(
      (totalDist / CAT_WALK_SPEED_PX_S) * 1000,
      CAT_WALK_MIN_MS,
      CAT_WALK_MAX_MS
    );

    state.walking = true;
    state.mode = sheets.run && totalDist > 160 ? "run" : "walk";
    const netDx = target.x - startX;
    state.facingRight = Math.abs(netDx) > 36 ? netDx > 0 : (CAT_ANCHORS[sectionId]?.facingRight ?? state.facingRight);

    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const t = clamp(elapsed / duration, 0, 1);
      const eased = easeInOutQuad(t);

      // Sample position along the obstacle-avoiding polyline
      let targetDist = eased * totalDist;
      let x = target.x;
      let y = target.y;
      let segLen = 0;
      let segDx = target.x - startX;
      for (let i = 0; i < segLens.length; i++) {
        if (targetDist <= segLens[i] || i === segLens.length - 1) {
          segLen = segLens[i];
          const segT = segLen > 0 ? clamp(targetDist / segLen, 0, 1) : 1;
          x = path[i].x + (path[i + 1].x - path[i].x) * segT;
          y = path[i].y + (path[i + 1].y - path[i].y) * segT;
          segDx = path[i + 1].x - path[i].x;
          break;
        }
        targetDist -= segLens[i];
      }
      // Always face forward along the current long smoothed segment (never walks backward, no jitter)
      if (segLen > 40 && Math.abs(segDx) > 12) {
        state.facingRight = segDx > 0;
      }
      // Switch from running to walking when almost arrived at the destination spot
      const remainingDist = (1 - eased) * totalDist;
      if (state.mode === "run" && (t >= 0.78 || remainingDist <= 140)) {
        state.mode = "walk";
      }
      setPosition(x, y, 1);

      if (t < 1) {
        state.walkRaf = requestAnimationFrame(step);
      } else {
        state.walking = false;
        state.mode = "idle";
        state.facingRight = CAT_ANCHORS[sectionId]?.facingRight ?? false;
        setPosition(target.x, target.y, 1);
        renderFrame();
        const pages = state.sectionBubbles[sectionId];
        if (pages?.length) showBubble(pages);
      }
    }
    state.walkRaf = requestAnimationFrame(step);
  }

  // Follow-scroll observer with 12% viewport height hysteresis
  function onScrollFollow() {
    const now = performance.now();
    const dy = Math.abs(window.scrollY - state.lastScrollY);
    const dt = Math.max(16, now - state.lastScrollTs);
    const speed = (dy / dt) * 1000;
    state.lastScrollY = window.scrollY;
    state.lastScrollTs = now;

    if (speed > CAT_SCROLL_FAST_PX_S && state.walking) {
      state.fastWalk = true;
      clearTimeout(state.fastScrollTimer);
      state.fastScrollTimer = setTimeout(() => {
        state.fastWalk = false;
      }, 180);
    }

    positionBubble();

    if (!state.visible) return;
    clearTimeout(state.scrollDelayTimer);
    state.scrollDelayTimer = setTimeout(() => {
      const viewCenterY = window.scrollY + window.innerHeight / 2;
      const ids = Object.keys(CAT_ANCHORS);

      let arrivedId = state.currentSection;
      for (const id of ids) {
        const sec = document.getElementById(id);
        if (!sec) continue;
        const top = sec.offsetTop;
        const bottom = top + sec.offsetHeight;
        // Only count as arrived when the viewport center is squarely inside that section
        const inset = Math.min(sec.offsetHeight * 0.15, window.innerHeight * CAT_SCROLL_HYSTERESIS_PCT);
        if (viewCenterY >= top + inset && viewCenterY <= bottom - inset) {
          arrivedId = id;
          break;
        }
      }

      if (arrivedId !== state.currentSection) {
        walkToSection(arrivedId);
      }
    }, CAT_FOLLOW_SCROLL_DELAY_MS);
  }

  window.addEventListener("scroll", onScrollFollow, { passive: true });
  window.addEventListener("resize", () => {
    if (!state.walking && state.visible) {
      const pos = getAnchorPageCoords(state.currentSection);
      setPosition(pos.x, pos.y, 1);
    }
    positionBubble();
  });

  return {
    state,
    sheets,
    sheets,
    wakeCatToStand,
    sitNow() {
      const now = performance.now();
      state.mode = "sit";
      sitStep = 0;
      nextGroomTs = now + CAT_GROOM_INTERVAL_MS;
      state.lastFrameTs = now;
      renderFrame();
    },
    getAnchorPageCoords,
    setPosition,
    renderFrame,
    showBubble,
    hideBubble,
    walkToSection,
    setSectionBubble(sectionId, pages, showNow = false) {
      state.sectionBubbles[sectionId] = pages;
      if (showNow && state.currentSection === sectionId && !state.walking) {
        showBubble(pages);
      }
    },
    setJumpShadow(x, y, scale, opacity) {
      catJumpShadow.style.left = `${Math.round(x)}px`;
      catJumpShadow.style.top = `${Math.round(y)}px`;
      catJumpShadow.style.width = "64px";
      catJumpShadow.style.height = "18px";
      catJumpShadow.style.opacity = String(opacity);
      catJumpShadow.style.transform = `translate(-50%, -50%) scale(${scale})`;
    },
    snapToHome() {
      lastActivityTs = performance.now();
      state.visible = true;
      state.mode = "idle";
      state.frame = 0;
      state.currentSection = "home";
      state.facingRight = CAT_ANCHORS.home.facingRight;
      const pos = getAnchorPageCoords("home");
      setPosition(pos.x, pos.y, 1);
      catJumpShadow.style.opacity = "0";
      renderFrame();
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Module 3: Home Section & GBA Intro Sequence                                */
/* -------------------------------------------------------------------------- */
function initHome(cat) {
  // Populate copy from config.js
  document.getElementById("heroTitle").textContent = HERO_TITLE;
  const subEl = document.getElementById("heroSubline");
  const parts = HERO_SUBLINE.split(HERO_SUBLINE_HIGHLIGHT);
  if (parts.length === 2) {
    subEl.innerHTML = `${parts[0]}<span class="hero-subline__accent">${HERO_SUBLINE_HIGHLIGHT}</span>${parts[1]}`;
  } else {
    subEl.textContent = HERO_SUBLINE;
  }

  const gbaOverlay = document.getElementById("gbaScreenOverlay");
  const gbaHelloText = document.getElementById("gbaHelloText");
  const gbaCatPeek = document.getElementById("gbaCatPeek");
  const gbaCatWalk = document.getElementById("gbaCatWalk");
  const gbaDebug = document.getElementById("gbaDebugSvg");
  const gbaStage = document.querySelector(".gba-stage");
  const catActor = document.getElementById("catActor");

  if (gbaHelloText && typeof GBA_GREETING_TEXT === "string") {
    gbaHelloText.textContent = GBA_GREETING_TEXT;
  }

  // Prepare head-only crop renderer for the GBA corner peek
  const peekCtx = gbaCatPeek ? gbaCatPeek.getContext("2d") : null;
  const peekImg = new Image();
  peekImg.src = ASSETS.cat.idle;
  function drawGbaCatHead(colIndex) {
    if (!peekCtx || !peekImg.complete || !peekImg.naturalWidth) return;
    const cellW = peekImg.naturalWidth / CAT_SHEET_COLS;
    const cellH = peekImg.naturalHeight;
    // Crop strictly around head + ears (no tail, no legs/body) using cell ratios
    const sx = colIndex * cellW + cellW * (20 / 497);
    const sy = cellH * (468 / 1280);
    const sw = cellW * (290 / 497);
    const sh = cellH * (267 / 1280);
    peekCtx.clearRect(0, 0, gbaCatPeek.width, gbaCatPeek.height);
    peekCtx.imageSmoothingEnabled = false;
    peekCtx.drawImage(peekImg, sx, sy, sw, sh, 0, 0, gbaCatPeek.width, gbaCatPeek.height);
  }
  peekImg.addEventListener("load", () => drawGbaCatHead(0));

  // Prepare walk-in renderer for approaching from the top of the screen
  const walkCtx = gbaCatWalk ? gbaCatWalk.getContext("2d") : null;
  const walkImg = new Image();
  walkImg.src = ASSETS.cat.screenRun;
  function drawGbaCatWalk(colIndex) {
    if (!walkCtx || !walkImg.complete || !walkImg.naturalWidth) return;
    const cellW = walkImg.naturalWidth / CAT_SHEET_COLS;
    const cellH = walkImg.naturalHeight;
    const sx = colIndex * cellW + cellW * (12 / 248.83);
    const sy = cellH * (236 / 640);
    const sw = cellW * (232 / 248.83);
    const sh = cellH * (208 / 640);
    walkCtx.clearRect(0, 0, gbaCatWalk.width, gbaCatWalk.height);
    walkCtx.imageSmoothingEnabled = false;
    walkCtx.drawImage(walkImg, sx, sy, sw, sh, 0, 0, gbaCatWalk.width, gbaCatWalk.height);
  }
  walkImg.addEventListener("load", () => drawGbaCatWalk(0));

  // Preload crouch/pounce prep sprite played right after running before leaping out
  const pounceImg = new Image();
  pounceImg.src = ASSETS.cat.pounce;
  function drawGbaCatPounce(colIndex) {
    if (!walkCtx || !pounceImg.complete || !pounceImg.naturalWidth) return;
    const cellW = pounceImg.naturalWidth / CAT_SHEET_COLS;
    const cellH = pounceImg.naturalHeight;
    const sx = colIndex * cellW + cellW * (20 / 248.83);
    const sy = cellH * (200 / 640);
    const sw = cellW * (208 / 248.83);
    const sh = cellH * (276 / 640);
    walkCtx.clearRect(0, 0, gbaCatWalk.width, gbaCatWalk.height);
    walkCtx.imageSmoothingEnabled = false;
    const dh = gbaCatWalk.height;
    const dw = Math.round(dh * (sw / sh));
    const dx = Math.round((gbaCatWalk.width - dw) / 2);
    walkCtx.drawImage(pounceImg, sx, sy, sw, sh, dx, 0, dw, dh);
  }

  function clearGbaScreenIntro() {
    if (gbaHelloText) gbaHelloText.classList.remove("is-visible");
    if (gbaCatPeek) gbaCatPeek.classList.remove("is-peeking");
    if (gbaCatWalk) gbaCatWalk.classList.remove("is-visible");
  }

  // Press "D" to toggle red debug outline of GBA screen polygon
  window.addEventListener("keydown", (e) => {
    if (e.key === "d" || e.key === "D") {
      gbaDebug.classList.toggle("is-visible");
    }
  });

  let introSkipped = false;
  let dialogueCancelled = false;
  let autoScrollRaf = null;
  const timers = [];

  function clearAllTimers() {
    while (timers.length) clearTimeout(timers.pop());
    if (autoScrollRaf) cancelAnimationFrame(autoScrollRaf);
  }

  function completeIntroInstantly() {
    if (introSkipped) return;
    introSkipped = true;
    clearAllTimers();
    gbaOverlay.classList.remove("is-flash");
    gbaOverlay.classList.add("is-on");
    clearGbaScreenIntro();
    catActor.style.clipPath = "none";
    cat.snapToHome();
  }

  function cancelDialogueSequence() {
    if (dialogueCancelled) return;
    dialogueCancelled = true;
    clearAllTimers();
    if (!introSkipped) completeIntroInstantly();
  }

  // If reduced motion is enabled, skip intro and auto-scroll completely
  if (prefersReducedMotion.matches) {
    gbaOverlay.classList.add("is-on");
    clearGbaScreenIntro();
    cat.snapToHome();
    return { cancelDialogueSequence };
  }

  // Listen for any user action to skip intro / cancel dialogue sequence
  const skipEvents = ["wheel", "touchstart", "pointerdown", "keydown"];
  const onInteract = () => {
    cancelDialogueSequence();
    skipEvents.forEach((ev) => window.removeEventListener(ev, onInteract));
  };
  skipEvents.forEach((ev) => window.addEventListener(ev, onInteract, { passive: true }));

  // Power-on sequence: t=800ms flash -> fade out
  timers.push(
    setTimeout(() => {
      if (introSkipped) return;
      gbaOverlay.classList.add("is-flash");
      timers.push(
        setTimeout(() => {
          if (introSkipped) return;
          gbaOverlay.classList.remove("is-flash");
          timers.push(
            setTimeout(() => {
              if (!introSkipped) gbaOverlay.classList.add("is-on");
            }, INTRO_FLASH_MS)
          );
        }, INTRO_FLASH_MS)
      );
    }, INTRO_POWER_ON_DELAY_MS)
  );

  // Greeting "Hello!" on the isometric blue screen
  timers.push(
    setTimeout(() => {
      if (introSkipped || !gbaHelloText) return;
      gbaHelloText.classList.add("is-visible");
    }, INTRO_HELLO_SHOW_MS)
  );
  timers.push(
    setTimeout(() => {
      if (introSkipped || !gbaHelloText) return;
      gbaHelloText.classList.remove("is-visible");
    }, INTRO_HELLO_HIDE_MS)
  );

  // Cat head peeks in the bottom-right corner, blinks, then disappears
  timers.push(
    setTimeout(() => {
      if (introSkipped || !gbaCatPeek) return;
      drawGbaCatHead(0);
      gbaCatPeek.classList.add("is-peeking");
    }, INTRO_PEEK_START_MS)
  );
  timers.push(
    setTimeout(() => {
      if (introSkipped || !gbaCatPeek) return;
      drawGbaCatHead(3); // brief blink
      timers.push(
        setTimeout(() => {
          if (!introSkipped) drawGbaCatHead(0);
        }, 150)
      );
    }, INTRO_PEEK_BLINK_MS)
  );
  timers.push(
    setTimeout(() => {
      if (introSkipped || !gbaCatPeek) return;
      gbaCatPeek.classList.remove("is-peeking");
    }, INTRO_PEEK_END_MS)
  );

  // Cat walks forward from top (tiny) toward bottom (bigger) before jumping out
  timers.push(
    setTimeout(() => {
      if (introSkipped || !gbaCatWalk) return;
      gbaCatWalk.classList.add("is-visible");
      const walkStart = performance.now();
      let lastWalkFrame = -1;

      function animateWalkIn(now) {
        if (introSkipped) return;
        const elapsed = now - walkStart;
        const t = clamp(elapsed / INTRO_WALK_IN_DURATION_MS, 0, 1);
        // Subtle perspective curve: slower far away, slightly faster as he gets closer
        const eased = t * t * 0.55 + t * 0.45;

        const frame = Math.floor(elapsed / INTRO_WALK_FRAME_MS) % CAT_SHEET_COLS;
        if (frame !== lastWalkFrame) {
          drawGbaCatWalk(frame);
          lastWalkFrame = frame;
        }

        // Run in from the right edge (facing natively left) toward center, growing larger
        const scale = 0.30 + 0.68 * eased;
        const leftPct = 118 - 76 * eased;
        const topPct = 26 + 18 * eased;
        gbaCatWalk.style.left = `${leftPct.toFixed(2)}%`;
        gbaCatWalk.style.top = `${topPct.toFixed(2)}%`;
        gbaCatWalk.style.transform = `translate(-50%, 0%) scale(${scale.toFixed(3)})`;

        if (t < 1) {
          requestAnimationFrame(animateWalkIn);
        }
      }
      requestAnimationFrame(animateWalkIn);
    }, INTRO_WALK_IN_START_MS)
  );

  // Stop after running and play crouch/pounce prep animation right before jumping
  timers.push(
    setTimeout(() => {
      if (introSkipped || !gbaCatWalk) return;
      gbaCatWalk.classList.add("is-visible");
      const pounceStart = performance.now();
      let lastPounceFrame = -1;

      function animatePounce(now) {
        if (introSkipped) return;
        const elapsed = now - pounceStart;
        const t = clamp(elapsed / INTRO_POUNCE_DURATION_MS, 0, 1);
        const frame = Math.min(CAT_SHEET_COLS - 1, Math.floor(t * CAT_SHEET_COLS));
        if (frame !== lastPounceFrame) {
          drawGbaCatPounce(frame);
          lastPounceFrame = frame;
        }
        if (t < 1) {
          requestAnimationFrame(animatePounce);
        }
      }
      requestAnimationFrame(animatePounce);
    }, INTRO_POUNCE_START_MS)
  );

  // Snappy, curvy jump-out starting from the exact spot where the crouch ended
  timers.push(
    setTimeout(() => {
      if (introSkipped) return;
      const gbaRect = gbaStage.getBoundingClientRect();
      const walkRect = gbaCatWalk ? gbaCatWalk.getBoundingClientRect() : null;
      const startX =
        walkRect && walkRect.width > 0
          ? walkRect.left + window.scrollX + walkRect.width * 0.5
          : gbaRect.left + window.scrollX + gbaRect.width * 0.67;
      const startY =
        walkRect && walkRect.height > 0
          ? walkRect.top + window.scrollY + walkRect.height * 0.92
          : gbaRect.top + window.scrollY + gbaRect.height * 0.42;
      if (gbaCatWalk) gbaCatWalk.classList.remove("is-visible");
      const homeAnchor = cat.getAnchorPageCoords("home");
      // Land slightly above (and slightly toward the GBA) from the final home spot
      const landX = homeAnchor.x + gbaRect.width * 0.08;
      const landY = homeAnchor.y - gbaRect.height * 0.22;

      // Quadratic Bezier control point for a higher, curvier leap out of the screen
      const ctrlX = startX + (landX - startX) * 0.35;
      const ctrlY = Math.min(startY, landY) - gbaRect.height * 0.48;

      cat.state.visible = true;
      cat.state.mode = "jump";
      const jumpStart = performance.now();

      function animateJump(now) {
        if (introSkipped) return;
        const elapsed = now - jumpStart;
        const t = clamp(elapsed / INTRO_JUMP_DURATION_MS, 0, 1);

        catActor.style.clipPath = "none";

        // Map progress to jump sprite frames (0..5)
        let frame = 0;
        if (t < 0.2) frame = t < 0.1 ? 0 : 1;
        else if (t < 0.75) frame = Math.min(4, 2 + Math.floor(((t - 0.2) / 0.55) * 3));
        else frame = 5;
        cat.state.frame = frame;

        const eased = easeOutCubic(t);
        const inv = 1 - eased;
        const curX = inv * inv * startX + 2 * inv * eased * ctrlX + eased * eased * landX;
        const curY = inv * inv * startY + 2 * inv * eased * ctrlY + eased * eased * landY;
        const scale = 0.62 + 0.38 * eased;

        cat.setPosition(curX, curY, scale);
        cat.setJumpShadow(landX, landY - 4, 0, 0); // sprite already includes its own shadow
        cat.renderFrame();

        if (t < 1) {
          requestAnimationFrame(animateJump);
        } else {
          // Reset inactivity timer so he stays standing (not sitting) for the 500ms landing pause
          cat.wakeCatToStand();
          cat.state.mode = "idle";
          cat.state.frame = 0;
          cat.setPosition(landX, landY, 1);
          cat.setJumpShadow(landX, landY - 4, 0, 0);
          cat.renderFrame();

          timers.push(
            setTimeout(() => {
              if (introSkipped) return;
              cat.wakeCatToStand();
              cat.state.mode = "walk";
              cat.state.facingRight = homeAnchor.x > landX;
              const walkStart = performance.now();
              function animateSettleWalk(nowWalk) {
                if (introSkipped) return;
                const wt = clamp((nowWalk - walkStart) / INTRO_SETTLE_WALK_MS, 0, 1);
                const wx = landX + (homeAnchor.x - landX) * wt;
                const wy = landY + (homeAnchor.y - landY) * wt;
                cat.state.frame = Math.floor((nowWalk - walkStart) / CAT_WALK_FRAME_MS) % CAT_SHEET_COLS;
                cat.setPosition(wx, wy, 1);
                cat.renderFrame();
                if (wt < 1) {
                  requestAnimationFrame(animateSettleWalk);
                } else {
                  introSkipped = true;
                  catActor.style.clipPath = "none";
                  cat.snapToHome();
                  cat.wakeCatToStand();
                  // Stay standing for ~3 seconds after arriving before sitting down
                  timers.push(
                    setTimeout(() => {
                      if (!dialogueCancelled && !cat.state.walking && cat.sheets && cat.sheets.sit && cat.state.mode === "idle") {
                        cat.sitNow();
                      }
                    }, 3000)
                  );
                }
              }
              requestAnimationFrame(animateSettleWalk);
            }, INTRO_LAND_PAUSE_MS)
          );
        }
      }
      requestAnimationFrame(animateJump);
    }, INTRO_JUMP_START_MS)
  );

  // Intro Dialogue Sequence
  const firstBubbleAt = Math.max(
    DIALOGUE_FIRST_DELAY_MS,
    INTRO_JUMP_START_MS + INTRO_JUMP_DURATION_MS + DIALOGUE_MIN_AFTER_LAND_MS
  );

  timers.push(
    setTimeout(() => {
      if (dialogueCancelled) return;
      cat.showBubble([INTRO_DIALOGUES[0]], { autoHideMs: DIALOGUE_FIRST_VISIBLE_MS });

      // Sit 4s after bubble 1 ends if sit sheet exists
      timers.push(
        setTimeout(() => {
          if (dialogueCancelled) return;
          if (cat.sheets.sit) {
            cat.state.mode = "sit";
            cat.renderFrame();
          }
        }, DIALOGUE_FIRST_VISIBLE_MS + DIALOGUE_SIT_AFTER_BUBBLE1_MS)
      );

      // Bubble 2: 10s after bubble 1 ends
      const b2Delay = DIALOGUE_FIRST_VISIBLE_MS + DIALOGUE_STEP_GAP_MS;
      timers.push(
        setTimeout(() => {
          if (dialogueCancelled) return;
          cat.showBubble([INTRO_DIALOGUES[1]], { autoHideMs: 4000 });

          // Bubble 3: 10s later
          timers.push(
            setTimeout(() => {
              if (dialogueCancelled) return;
              cat.showBubble([INTRO_DIALOGUES[2]], { autoHideMs: 4000 });

              // Bubble 4: 10s later -> walk & auto-scroll to #works
              timers.push(
                setTimeout(() => {
                  if (dialogueCancelled) return;
                  cat.state.mode = "idle";
                  cat.showBubble([INTRO_DIALOGUES[3]], { autoHideMs: 2200 });

                  const worksEl = document.getElementById("works");
                  if (!worksEl) return;
                  const startY = window.scrollY;
                  const targetY = worksEl.offsetTop;
                  const scrollStart = performance.now();
                  cat.walkToSection("works");

                  function stepScroll(now) {
                    if (dialogueCancelled) return;
                    const t = clamp((now - scrollStart) / AUTO_SCROLL_DURATION_MS, 0, 1);
                    window.scrollTo(0, startY + (targetY - startY) * easeInOutQuad(t));
                    if (t < 1) autoScrollRaf = requestAnimationFrame(stepScroll);
                  }
                  autoScrollRaf = requestAnimationFrame(stepScroll);
                }, DIALOGUE_STEP_GAP_MS)
              );
            }, DIALOGUE_STEP_GAP_MS)
          );
        }, b2Delay)
      );
    }, firstBubbleAt)
  );

  return { cancelDialogueSequence };
}

/* -------------------------------------------------------------------------- */
/* Module 4: Selected Works (Books Stack + 3D Book Reader Modal)              */
/* -------------------------------------------------------------------------- */
function initWorks(cat) {
  document.getElementById("worksHeading").textContent = SELECTED_HEADING;
  document.getElementById("worksSubcopy").textContent = SELECTED_TEXT;

  const stackEl = document.getElementById("booksStack");
  const modalEl = document.getElementById("bookModal");
  const modalCloseBtn = document.getElementById("bookModalClose");
  const stage3d = document.getElementById("book3dStage");
  const coverEl = document.getElementById("bookCover");
  const coverFrontEl = document.getElementById("bookCoverFront");
  const coverInsideEl = document.getElementById("bookCoverInside");
  const rightPageEl = document.getElementById("bookRightPage");
  const turnLeafEl = document.getElementById("bookTurnLeaf");
  const turnFrontEl = document.getElementById("bookTurnFront");
  const turnBackEl = document.getElementById("bookTurnBack");
  const introLeafEl = document.getElementById("bookIntroLeaf");
  const bookCatActor = document.getElementById("bookCatActor");
  const bookCatCanvas = document.getElementById("bookCatCanvas");
  const bookCatCtx = bookCatCanvas ? bookCatCanvas.getContext("2d") : null;
  if (bookCatCtx) bookCatCtx.imageSmoothingEnabled = false;

  const bookCatSheets = { idle: null, jump: null, walk: null };
  loadImage(ASSETS.cat.idle).then((img) => { bookCatSheets.idle = img; });
  loadImage(ASSETS.cat.jump).then((img) => { bookCatSheets.jump = img; });
  loadImage(ASSETS.cat.walk).then((img) => { bookCatSheets.walk = img; });

  const bookCat = {
    visible: false,
    mode: "idle",
    frame: 0,
    facingRight: false,
    idleStep: 0,
    lastFrameTs: 0,
    rafId: null,
    entryTimer: null,
    anim: null,
  };
  const bookIdleCycle = [0, 4, 5, 4];

  function drawBookCatFrame() {
    if (!bookCatCtx || !bookCatCanvas) return;
    const sheet = bookCatSheets[bookCat.mode] || bookCatSheets.idle;
    if (!sheet) return;
    const displayW = 86;
    const displayH = Math.round(displayW * (1280 / 497.67) * 0.52);
    if (bookCatCanvas.width !== displayW || bookCatCanvas.height !== displayH) {
      bookCatCanvas.width = displayW;
      bookCatCanvas.height = displayH;
      bookCatCtx.imageSmoothingEnabled = false;
    }
    const cols = CAT_SHEET_COLS;
    const col = clamp(bookCat.frame % cols, 0, cols - 1);
    const srcX = Math.round((col * sheet.width) / cols);
    const nextX = Math.round(((col + 1) * sheet.width) / cols);
    const cellW = nextX - srcX;
    const srcY = Math.round(sheet.height * 0.2);
    const srcH = Math.round(sheet.height * 0.56);

    bookCatCtx.clearRect(0, 0, displayW, displayH);
    bookCatCtx.save();
    bookCatCtx.imageSmoothingEnabled = false;
    if (bookCat.facingRight) {
      bookCatCtx.translate(displayW, 0);
      bookCatCtx.scale(-1, 1);
    }
    bookCatCtx.drawImage(sheet, srcX, srcY, cellW, srcH, 0, 0, displayW, displayH);
    bookCatCtx.restore();
  }

  function bookCatTick(now) {
    if (!bookCat.visible || !activeModalBook) {
      bookCat.rafId = null;
      return;
    }
    if (bookCat.mode === "idle") {
      if (now - bookCat.lastFrameTs >= CAT_IDLE_FRAME_MS) {
        bookCat.lastFrameTs = now;
        bookCat.idleStep = (bookCat.idleStep + 1) % bookIdleCycle.length;
        bookCat.frame = bookIdleCycle[bookCat.idleStep];
        drawBookCatFrame();
      }
    } else if (bookCat.mode === "walk") {
      if (now - bookCat.lastFrameTs >= CAT_WALK_FRAME_MS) {
        bookCat.lastFrameTs = now;
        bookCat.frame = (bookCat.frame + 1) % CAT_SHEET_COLS;
        drawBookCatFrame();
      }
    }
    bookCat.rafId = requestAnimationFrame(bookCatTick);
  }

  function stopBookCatImmediate() {
    if (bookCat.entryTimer) {
      clearTimeout(bookCat.entryTimer);
      bookCat.entryTimer = null;
    }
    if (bookCat.anim) {
      bookCat.anim.cancel();
      bookCat.anim = null;
    }
    if (bookCat.rafId) {
      cancelAnimationFrame(bookCat.rafId);
      bookCat.rafId = null;
    }
    bookCat.visible = false;
    if (bookCatActor) {
      bookCatActor.style.opacity = "0";
      bookCatActor.style.transform = "translate3d(220px, 0, 0)";
    }
  }

  function spreadHasCat(spreadIdx) {
    if (!activeModalBook) return false;
    const pages = activeModalBook.pages;
    const isMobile = window.innerWidth < 820;
    if (isMobile) return Boolean(pages[spreadIdx]?.cat);
    return Boolean(pages[spreadIdx]?.cat || pages[spreadIdx + 1]?.cat);
  }

  function bookCatJumpIn() {
    if (!bookCatActor || !activeModalBook || !bookCatSheets.idle) return;
    stopBookCatImmediate();
    bookCat.visible = true;
    bookCat.facingRight = false;
    bookCat.mode = "jump";
    bookCat.frame = 2;
    bookCat.lastFrameTs = performance.now();
    drawBookCatFrame();

    if (prefersReducedMotion.matches) {
      bookCat.mode = "idle";
      bookCat.frame = 0;
      bookCatActor.style.opacity = "1";
      bookCatActor.style.transform = "translate3d(0, 0, 0)";
      drawBookCatFrame();
      bookCat.rafId = requestAnimationFrame(bookCatTick);
      return;
    }

    bookCatActor.style.opacity = "1";
    const jumpAnim = bookCatActor.animate(
      [
        { offset: 0,    transform: "translate3d(170px, -10px, 0)", opacity: 0 },
        { offset: 0.15, transform: "translate3d(135px, -68px, 0)", opacity: 1 },
        { offset: 0.55, transform: "translate3d(68px, -84px, 0)",  opacity: 1 },
        { offset: 0.88, transform: "translate3d(12px, -14px, 0)",  opacity: 1 },
        { offset: 1,    transform: "translate3d(0, 0, 0)",         opacity: 1 },
      ],
      { duration: 680, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
    );
    bookCat.anim = jumpAnim;

    jumpAnim.onfinish = () => {
      if (!bookCat.visible) return;
      bookCat.anim = null;
      bookCat.mode = "idle";
      bookCat.idleStep = 0;
      bookCat.frame = bookIdleCycle[0];
      bookCat.lastFrameTs = performance.now();
      bookCatActor.style.transform = "translate3d(0, 0, 0)";
      drawBookCatFrame();
      bookCat.rafId = requestAnimationFrame(bookCatTick);
    };
  }

  function bookCatRunOut(onDone) {
    if (!bookCatActor || !bookCat.visible || prefersReducedMotion.matches) {
      stopBookCatImmediate();
      onDone();
      return;
    }
    if (bookCat.anim) {
      bookCat.anim.cancel();
      bookCat.anim = null;
    }
    bookCat.facingRight = true;
    bookCat.mode = "walk";
    bookCat.frame = 0;
    bookCat.lastFrameTs = performance.now();
    drawBookCatFrame();

    const runAnim = bookCatActor.animate(
      [
        { offset: 0,   transform: "translate3d(0, 0, 0)",     opacity: 1 },
        { offset: 0.8, transform: "translate3d(165px, 0, 0)", opacity: 1 },
        { offset: 1,   transform: "translate3d(220px, 0, 0)", opacity: 0 },
      ],
      { duration: 520, easing: "ease-in", fill: "forwards" }
    );
    bookCat.anim = runAnim;

    runAnim.onfinish = () => {
      stopBookCatImmediate();
      onDone();
    };
  }
  const prevBtn = document.getElementById("bookPrevPage");
  const nextBtn = document.getElementById("bookNextPage");
  const counterEl = document.getElementById("bookPageCounter");

  let hoveredBookId = null;
  let selectedBookId = null;
  let activeModalBook = null;
  let currentSpread = 0; // 0 = title + page 1
  let isTurning = false;

  const bookEntries = []; // Ordered front-to-back

  // Render back-to-front so front books sit on top
  const reversed = [...BOOKS].reverse();
  reversed.forEach((book) => {
    const slot = document.createElement("div");
    slot.className = "book-slot";
    slot.dataset.bookId = book.id;
    slot.style.left = `${book.stackPos.leftPct}%`;
    if (typeof book.stackPos.bottomPct === "number") {
      slot.style.top = "auto";
      slot.style.bottom = `${book.stackPos.bottomPct}%`;
    } else {
      slot.style.top = `${book.stackPos.topPct}%`;
    }
    slot.style.width = `${book.stackPos.widthPct}%`;

    const img = document.createElement("img");
    img.src = book.iso;
    img.alt = "";
    img.loading = "lazy";
    slot.appendChild(img);
    stackEl.appendChild(slot);

    // Offscreen hit-test canvas
    const hitCanvas = document.createElement("canvas");
    const hitCtx = hitCanvas.getContext("2d", { willReadFrequently: true });
    let hitReady = false;

    const prepHitCanvas = () => {
      if (!img.naturalWidth || !img.naturalHeight) return;
      hitCanvas.width = img.naturalWidth;
      hitCanvas.height = img.naturalHeight;
      hitCtx.clearRect(0, 0, hitCanvas.width, hitCanvas.height);
      hitCtx.drawImage(img, 0, 0);
      hitReady = true;
    };
    if (img.complete) prepHitCanvas();
    else img.addEventListener("load", prepHitCanvas);

    // Visually hidden keyboard button for selectable books
    if (book.selectable) {
      const a11yBtn = document.createElement("button");
      a11yBtn.type = "button";
      a11yBtn.className = "book-a11y-btn";
      a11yBtn.setAttribute("aria-label", `Select book: ${book.title}`);
      a11yBtn.style.left = `${book.stackPos.leftPct}%`;
      if (typeof book.stackPos.bottomPct === "number") {
        a11yBtn.style.top = "auto";
        a11yBtn.style.bottom = `${book.stackPos.bottomPct}%`;
      } else {
        a11yBtn.style.top = `${book.stackPos.topPct}%`;
      }
      a11yBtn.style.width = `${book.stackPos.widthPct}%`;
      a11yBtn.style.height = "68%";
      a11yBtn.addEventListener("click", () => handleBookActivate(book));
      stackEl.appendChild(a11yBtn);
    }

    bookEntries.unshift({
      book,
      slot,
      img,
      testAlpha(clientX, clientY) {
        if (!hitReady) return false;
        const rect = img.getBoundingClientRect();
        if (
          clientX < rect.left ||
          clientX > rect.right ||
          clientY < rect.top ||
          clientY > rect.bottom
        ) {
          return false;
        }
        const nx = Math.floor(((clientX - rect.left) / rect.width) * hitCanvas.width);
        const ny = Math.floor(((clientY - rect.top) / rect.height) * hitCanvas.height);
        try {
          const alpha = hitCtx.getImageData(nx, ny, 1, 1).data[3];
          return alpha > BOOK_ALPHA_THRESHOLD;
        } catch {
          // Fallback when opened on file:// (getImageData is blocked): check inner visible book bounds
          const rx = (clientX - rect.left) / rect.width;
          const ry = (clientY - rect.top) / rect.height;
          return rx >= 0.05 && rx <= 0.95 && ry >= 0.05 + rx * 0.14 && ry <= 0.86 + rx * 0.14;
        }
      },
    });
  });

  function updateBookTransforms() {
    const stackW = stackEl.clientWidth || 500;
    bookEntries.forEach(({ book, slot }) => {
      const isSelected = book.id === selectedBookId;
      const isHovered = book.id === hoveredBookId;
      slot.classList.toggle("is-selected", isSelected);

      const offsetPct = isSelected
        ? BOOK_SELECTED_OFFSET_PCT
        : isHovered
        ? BOOK_HOVER_OFFSET_PCT
        : 0;
      const px = (offsetPct / 100) * stackW;
      const dx = BOOK_PULL_DIRECTION[0] * px;
      const dy = BOOK_PULL_DIRECTION[1] * px;

      slot.style.transitionDuration = prefersReducedMotion.matches ? "0ms" : `${BOOK_HOVER_MS}ms`;
      slot.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
  }

  function findHitBook(clientX, clientY) {
    // Test front-to-back; first hit wins (only selectable books react)
    for (const entry of bookEntries) {
      if (entry.testAlpha(clientX, clientY)) {
        return entry.book.selectable ? entry.book : null;
      }
    }
    return null;
  }

  function handleBookActivate(book) {
    if (!book?.selectable) return;
    if (selectedBookId === book.id) {
      openBookModal(book);
      return;
    }
    selectedBookId = book.id;
    hoveredBookId = null;
    updateBookTransforms();
    cat.setSectionBubble("works", book.bubblePages, true);
  }

  stackEl.addEventListener("pointermove", (e) => {
    const hit = findHitBook(e.clientX, e.clientY);
    const nextHover = hit ? hit.id : null;
    stackEl.style.cursor = hit ? "pointer" : "default";
    if (nextHover !== hoveredBookId) {
      hoveredBookId = nextHover;
      updateBookTransforms();
    }
  });

  stackEl.addEventListener("pointerleave", () => {
    stackEl.style.cursor = "default";
    if (hoveredBookId !== null) {
      hoveredBookId = null;
      updateBookTransforms();
    }
  });

  // Clicking a book selects/opens it; clicking elsewhere unselects any selected book
  document.addEventListener("click", (e) => {
    if (activeModalBook) return;
    if (e.target.closest("#catBubble")) return;
    const hit = findHitBook(e.clientX, e.clientY);
    if (hit) {
      handleBookActivate(hit);
    } else if (selectedBookId !== null) {
      selectedBookId = null;
      hoveredBookId = null;
      updateBookTransforms();
      cat.setSectionBubble("works", [SELECT_PROMPT], true);
    }
  });

  /* Fullscreen 3D Book Reader ---------------------------------------------- */
  function renderPageMarkup(page) {
    if (!page) return "";
    const imgHtml = page.image
      ? `<img src="${page.image}" alt="" class="book-page__image" />`
      : "";
    return `<h3 class="book-page__heading">${page.heading}</h3><p class="book-page__text">${page.text}</p>${imgHtml}`;
  }

  function renderSpread() {
    if (!activeModalBook) return;
    const pages = activeModalBook.pages;
    const isMobile = window.innerWidth < 820;
    const maxSpread = isMobile ? pages.length - 1 : Math.max(0, pages.length - 2);
    currentSpread = clamp(currentSpread, 0, maxSpread);

    if (isMobile) {
      rightPageEl.innerHTML = renderPageMarkup(pages[currentSpread]);
      counterEl.textContent = `${currentSpread + 1} / ${pages.length}`;
      prevBtn.disabled = false;
      nextBtn.disabled = currentSpread >= pages.length - 1;
    } else {
      const leftIdx = currentSpread;
      const rightIdx = currentSpread + 1;
      coverInsideEl.innerHTML = renderPageMarkup(pages[leftIdx]);
      rightPageEl.innerHTML = renderPageMarkup(pages[rightIdx]);
      counterEl.textContent = `${leftIdx + 1}–${Math.min(rightIdx + 1, pages.length)} / ${pages.length}`;
      prevBtn.disabled = false;
      nextBtn.disabled = rightIdx >= pages.length - 1;
    }
  }

  function openBookModal(book) {
    activeModalBook = book;
    currentSpread = 0;

    // Cover front: use cover image if provided, otherwise empty placeholder box + title
    if (book.cover) {
      coverFrontEl.innerHTML = `<img src="${book.cover}" alt="${book.title}" />`;
    } else {
      // TODO: Add Assets/Books/book_0N_cover.svg
      coverFrontEl.innerHTML = `
        <div class="asset-placeholder" style="width:100%;height:70%;border-color:rgba(255,255,255,0.45);background:rgba(255,255,255,0.08);"></div>
        <div>
          <div style="font-family:var(--font-display);font-size:24px;">${book.title}</div>
          <div style="font-family:var(--font-body);opacity:0.85;margin-top:4px;">${book.years}</div>
        </div>
      `;
    }

    renderSpread();
    document.body.classList.add("modal-open");
    modalEl.hidden = false;
    coverEl.classList.remove("is-open");
    stage3d.classList.remove("is-spread");

    if (introLeafEl) {
      introLeafEl.classList.remove("is-flipping", "is-done");
    }

    requestAnimationFrame(() => {
      modalEl.classList.add("is-open");
      if (prefersReducedMotion.matches) {
        coverEl.classList.add("is-open");
        stage3d.classList.add("is-spread");
      } else {
        // Start zooming in to fullscreen simultaneously while cover & inner page flip open
        requestAnimationFrame(() => {
          coverEl.classList.add("is-open");
          stage3d.classList.add("is-spread");
          if (introLeafEl) {
            introLeafEl.classList.add("is-flipping");
            setTimeout(() => {
              introLeafEl.classList.add("is-done");
            }, 1050);
          }
        });
      }
      if (spreadHasCat(0)) {
        bookCat.entryTimer = setTimeout(bookCatJumpIn, prefersReducedMotion.matches ? 50 : 1180);
      }
      modalCloseBtn.focus();
    });
  }

  function closeBookModal() {
    if (!activeModalBook) return;
    stopBookCatImmediate();
    coverEl.classList.remove("is-open");
    stage3d.classList.remove("is-spread");

    const closeDelay = prefersReducedMotion.matches ? 200 : BOOK_OPEN_PHASE2_MS;
    setTimeout(() => {
      modalEl.classList.remove("is-open");
      setTimeout(() => {
        modalEl.hidden = true;
        document.body.classList.remove("modal-open");
        activeModalBook = null;
      }, 250);
    }, closeDelay * 0.45);
  }

  function executePageTurn(delta, nextSpread, isMobile) {
    const pages = activeModalBook.pages;
    if (prefersReducedMotion.matches || isMobile) {
      currentSpread = nextSpread;
      renderSpread();
      isTurning = false;
      if (spreadHasCat(currentSpread)) bookCatJumpIn();
      return;
    }

    turnLeafEl.classList.remove("is-active", "is-from-left", "is-animating", "is-turning-next", "is-turning-prev");

    if (delta > 0) {
      turnFrontEl.innerHTML = rightPageEl.innerHTML;
      turnBackEl.innerHTML = renderPageMarkup(pages[nextSpread]);
      rightPageEl.innerHTML = renderPageMarkup(pages[nextSpread + 1]);
      turnLeafEl.classList.add("is-active");
      void turnLeafEl.offsetWidth;
      turnLeafEl.classList.add("is-animating", "is-turning-next");
    } else {
      turnBackEl.innerHTML = coverInsideEl.innerHTML;
      turnFrontEl.innerHTML = renderPageMarkup(pages[nextSpread + 1]);
      coverInsideEl.innerHTML = renderPageMarkup(pages[nextSpread]);
      turnLeafEl.classList.add("is-active", "is-from-left");
      void turnLeafEl.offsetWidth;
      turnLeafEl.classList.add("is-animating", "is-turning-prev");
    }

    setTimeout(() => {
      currentSpread = nextSpread;
      renderSpread();
      turnLeafEl.classList.remove("is-active", "is-from-left", "is-animating", "is-turning-next", "is-turning-prev");
      isTurning = false;
      if (spreadHasCat(currentSpread)) bookCatJumpIn();
    }, BOOK_PAGE_TURN_MS);
  }

  function turnPage(delta) {
    if (!activeModalBook || isTurning) return;
    const isMobile = window.innerWidth < 820;
    const step = isMobile ? 1 : 2;

    if (delta < 0 && currentSpread === 0) {
      closeBookModal();
      return;
    }

    const pages = activeModalBook.pages;
    const maxSpread = isMobile ? pages.length - 1 : Math.max(0, pages.length - 2);
    const nextSpread = clamp(currentSpread + delta * step, 0, maxSpread);
    if (nextSpread === currentSpread) return;

    isTurning = true;
    if (bookCat.visible) {
      bookCatRunOut(() => executePageTurn(delta, nextSpread, isMobile));
    } else {
      executePageTurn(delta, nextSpread, isMobile);
    }
  }

  modalCloseBtn.addEventListener("click", closeBookModal);
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) closeBookModal();
  });
  prevBtn.addEventListener("click", () => turnPage(-1));
  nextBtn.addEventListener("click", () => turnPage(1));

  // Keyboard & swipe support in modal
  window.addEventListener("keydown", (e) => {
    if (!activeModalBook) return;
    if (e.key === "Escape") closeBookModal();
    else if (e.key === "ArrowRight") turnPage(1);
    else if (e.key === "ArrowLeft") turnPage(-1);
  });

  let touchStartX = 0;
  modalEl.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.touches[0].clientX;
    },
    { passive: true }
  );
  modalEl.addEventListener(
    "touchend",
    (e) => {
      if (!activeModalBook) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) turnPage(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );
}

/* -------------------------------------------------------------------------- */
/* Module 5: Works Experience (Flip Calendar)                                 */
/* -------------------------------------------------------------------------- */
function initExperience(cat) {
  document.getElementById("experienceHeading").textContent = EXPERIENCE_HEADING;
  document.getElementById("experienceSubcopy").textContent = EXPERIENCE_TEXT;

  const stageEl = document.getElementById("calendarStage");
  const sheetsWrap = document.getElementById("calendarSheets");
  const ringsEl = document.getElementById("calendarRings");
  const nextBtn = document.getElementById("calendarFoldNext");
  const prevBtn = document.getElementById("calendarFoldPrev");

  if (ringsEl && ASSETS.calendar.rings) {
    ringsEl.src = ASSETS.calendar.rings;
  } else if (ringsEl) {
    ringsEl.hidden = true;
  }

  let currentIdx = 0;
  let isRipping = false;

  // Isometric sheet quad inside its own 404x531 coordinate space
  const SHEET_W = 404;
  const SHEET_H = 531;
  const SHEET_QUAD = [
    { x: 0, y: 204 },     // Top-left
    { x: 359, y: 0 },     // Top-right
    { x: 404, y: 317 },   // Bottom-right
    { x: 38.5, y: 531 },  // Bottom-left
  ];

  // Diagonal crease normal pointing from bottom-left toward top-right
  const CREASE_NX = 0.56;
  const CREASE_NY = -0.828;
  const BL_PROJ = CREASE_NX * 38.5 + CREASE_NY * 531;
  const TR_PROJ = CREASE_NX * 359 + CREASE_NY * 0;
  const RIP_DURATION_MS = Math.max(FLIP_DURATION, 950);

  // Clip polygon by half-plane dot(p, n) >= d (keepUnpeeled = true) or <= d (false)
  function clipPolyByHalfPlane(poly, nx, ny, d, keepGreater) {
    const out = [];
    const len = poly.length;
    for (let i = 0; i < len; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % len];
      const da = nx * a.x + ny * a.y - d;
      const db = nx * b.x + ny * b.y - d;
      const aIn = keepGreater ? da >= 0 : da <= 0;
      const bIn = keepGreater ? db >= 0 : db <= 0;
      if (aIn && bIn) {
        out.push(b);
      } else if (aIn && !bIn) {
        const t = da / (da - db);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      } else if (!aIn && bIn) {
        const t = da / (da - db);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        out.push(b);
      }
    }
    return out;
  }

  function reflectPointAcrossLine(p, nx, ny, d) {
    const dist = nx * p.x + ny * p.y - d;
    return {
      x: p.x - 2 * dist * nx,
      y: p.y - 2 * dist * ny,
    };
  }

  function polyToClipPath(poly) {
    if (!poly.length) return "polygon(0 0, 0 0, 0 0)";
    const pts = poly
      .map((p) => `${((p.x / SHEET_W) * 100).toFixed(2)}% ${((p.y / SHEET_H) * 100).toFixed(2)}%`)
      .join(", ");
    return `polygon(${pts})`;
  }

  function polyToSvgPoints(poly) {
    return poly.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  }

  function createPeelOverlay(parentSheet) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${SHEET_W} ${SHEET_H}`);
    svg.setAttribute("class", "calendar-rip-overlay");
    svg.setAttribute("aria-hidden", "true");

    const flap = document.createElementNS(svgNS, "polygon");
    flap.setAttribute("class", "calendar-rip-flap");
    svg.appendChild(flap);
    parentSheet.appendChild(svg);

    return { svg, flap };
  }

  // Position & populate fold buttons (only the fold corner animates on hover; sheet stays still)
  function setupFoldButton(btn, leftPct, topPct, widthPct) {
    btn.style.left = `${leftPct}%`;
    btn.style.top = `${topPct}%`;
    btn.style.width = `${widthPct}%`;

    if (ASSETS.calendar.foldIdle) {
      const img = document.createElement("img");
      img.src = ASSETS.calendar.foldIdle;
      img.alt = "";
      img.className = "calendar-fold-btn__img";
      btn.appendChild(img);

      const showHover = () => {
        if (ASSETS.calendar.foldHover) img.src = ASSETS.calendar.foldHover;
      };
      const showIdle = () => {
        img.src = ASSETS.calendar.foldIdle;
      };
      btn.addEventListener("pointerenter", showHover);
      btn.addEventListener("pointerleave", showIdle);
      btn.addEventListener("focus", showHover);
      btn.addEventListener("blur", showIdle);
    } else {
      // TODO: Replace with Assets/Calendar/calendar_fold_idle.svg & calendar_fold_hover.svg
      const ph = document.createElement("span");
      ph.className = "calendar-fold-btn__placeholder";
      btn.appendChild(ph);
    }
  }

  const sheetEls = EXPERIENCES.map((exp, idx) => {
    const sheet = document.createElement("div");
    sheet.className = "calendar-sheet";
    sheet.style.zIndex = String(3 + (EXPERIENCES.length - idx));
    sheet.style.left = `${SHEET_LEFT_PCT}%`;
    sheet.style.width = `${SHEET_WIDTH_PCT}%`;
    sheet.style.transformOrigin = "88.5% 0%";

    const front = document.createElement("div");
    front.className = "calendar-sheet__face calendar-sheet__face--front";

    if (exp.sheet) {
      const img = document.createElement("img");
      img.src = exp.sheet;
      img.alt = `${exp.company} (${exp.years})`;
      img.loading = "lazy";
      front.appendChild(img);
    } else {
      // TODO: Add Assets/Calendar/calendar_sheet_N.svg
      front.innerHTML = `
        <div class="calendar-sheet__placeholder">
          <strong>${exp.years}</strong>
          <span>${exp.company}</span>
        </div>
      `;
    }

    const back = document.createElement("div");
    back.className = "calendar-sheet__face calendar-sheet__face--back";
    back.style.display = "none";

    sheet.appendChild(front);
    sheet.appendChild(back);
    sheetsWrap.appendChild(sheet);
    return sheet;
  });

  setupFoldButton(nextBtn, FOLD_LEFT, FOLD_TOP, FOLD_WIDTH);
  setupFoldButton(prevBtn, FOLD_BACK_LEFT, FOLD_BACK_TOP, FOLD_BACK_WIDTH);

  function updateControls() {
    nextBtn.hidden = false;
    nextBtn.disabled = isRipping;
    prevBtn.hidden = !FOLD_BACK_ENABLED || currentIdx === 0;
    prevBtn.disabled = isRipping;
  }

  function applyRipFrame(sheet, frontFace, peel, t) {
    // t in [0, 1]: 0 = flat on calendar, 1 = lifted off above top edge
    if (t <= 0.56) {
      const p = easeInOutQuad(t / 0.56);
      const peelFrac = 0.08 + p * 0.62;
      const d = BL_PROJ + (TR_PROJ - BL_PROJ) * peelFrac;

      const keepPoly = clipPolyByHalfPlane(SHEET_QUAD, CREASE_NX, CREASE_NY, d, true);
      const peelPoly = clipPolyByHalfPlane(SHEET_QUAD, CREASE_NX, CREASE_NY, d, false);
      const flapPoly = peelPoly.map((pt) => reflectPointAcrossLine(pt, CREASE_NX, CREASE_NY, d));

      frontFace.style.clipPath = polyToClipPath(keepPoly);
      peel.flap.setAttribute("points", polyToSvgPoints(flapPoly));
      sheet.style.transform = "none";
      sheet.style.opacity = "1";
    } else {
      const p = easeInOutQuad((t - 0.56) / 0.44);
      const d = BL_PROJ + (TR_PROJ - BL_PROJ) * (0.7 + p * 0.25);

      const keepPoly = clipPolyByHalfPlane(SHEET_QUAD, CREASE_NX, CREASE_NY, d, true);
      const peelPoly = clipPolyByHalfPlane(SHEET_QUAD, CREASE_NX, CREASE_NY, d, false);
      const flapPoly = peelPoly.map((pt) => reflectPointAcrossLine(pt, CREASE_NX, CREASE_NY, d));

      frontFace.style.clipPath = polyToClipPath(keepPoly);
      peel.flap.setAttribute("points", polyToSvgPoints(flapPoly));

      const liftX = (p * 14).toFixed(2);
      const liftY = (-p * 62).toFixed(2);
      const rot = (-p * 16).toFixed(2);
      const opacity = p > 0.35 ? Math.max(0, 1 - (p - 0.35) / 0.65) : 1;

      sheet.style.transform = `translate3d(${liftX}%, ${liftY}%, 0) rotate(${rot}deg)`;
      sheet.style.opacity = opacity.toFixed(3);
    }
  }

  function restoreAllSheetsBackwards() {
    const indices = [];
    for (let i = EXPERIENCES.length - 2; i >= 0; i--) indices.push(i);

    if (prefersReducedMotion.matches) {
      indices.forEach((idx) => {
        const s = sheetEls[idx];
        s.hidden = false;
        s.style.transition = "opacity 200ms ease";
        s.style.opacity = "0";
        s.style.transform = "none";
        s.style.zIndex = String(3 + (EXPERIENCES.length - idx));
        requestAnimationFrame(() => {
          s.style.opacity = "1";
        });
      });
      setTimeout(() => {
        currentIdx = 0;
        isRipping = false;
        updateControls();
        cat.setSectionBubble("experience", EXPERIENCES[0].bubblePages, true);
      }, 220);
      return;
    }

    nextBtn.style.opacity = "0";
    const STAGGER_MS = 220;
    const SINGLE_DUR_MS = Math.max(680, RIP_DURATION_MS * 0.8);
    let completed = 0;

    indices.forEach((idx, order) => {
      const sheet = sheetEls[idx];
      const frontFace = sheet.querySelector(".calendar-sheet__face--front");
      const delay = order * STAGGER_MS;

      setTimeout(() => {
        sheet.hidden = false;
        sheet.style.transition = "none";
        // Returning sheets layer in order on top of the stack below them
        sheet.style.zIndex = String(10 + (EXPERIENCES.length - idx));
        const peel = createPeelOverlay(sheet);
        applyRipFrame(sheet, frontFace, peel, 1);

        const startTime = performance.now();
        function stepBack(now) {
          const progress = Math.min(1, (now - startTime) / SINGLE_DUR_MS);
          const t = 1 - progress; // Exact reverse of ripForward
          applyRipFrame(sheet, frontFace, peel, t);

          if (progress < 1) {
            requestAnimationFrame(stepBack);
          } else {
            peel.svg.remove();
            frontFace.style.clipPath = "none";
            sheet.style.transform = "none";
            sheet.style.opacity = "1";
            sheet.style.zIndex = String(3 + (EXPERIENCES.length - idx));
            completed += 1;
            if (completed === indices.length) {
              nextBtn.style.opacity = "";
              currentIdx = 0;
              isRipping = false;
              updateControls();
              cat.setSectionBubble("experience", EXPERIENCES[0].bubblePages, true);
            }
          }
        }
        requestAnimationFrame(stepBack);
      }, delay);
    });
  }

  function ripForward() {
    if (isRipping) return;
    isRipping = true;
    updateControls();

    // At the last sheet, replay all ripped sheets flying back in order (reverse rip)
    if (currentIdx >= EXPERIENCES.length - 1) {
      restoreAllSheetsBackwards();
      return;
    }

    const activeSheet = sheetEls[currentIdx];
    const frontFace = activeSheet.querySelector(".calendar-sheet__face--front");
    const nextIdx = currentIdx + 1;

    activeSheet.style.transition = "none";
    activeSheet.style.transform = "none";
    activeSheet.style.zIndex = "9";

    if (prefersReducedMotion.matches) {
      activeSheet.style.transition = "opacity 200ms ease";
      activeSheet.style.opacity = "0";
      setTimeout(() => {
        activeSheet.hidden = true;
        activeSheet.style.opacity = "1";
        activeSheet.style.zIndex = String(3 + (EXPERIENCES.length - currentIdx));
        currentIdx = nextIdx;
        isRipping = false;
        updateControls();
        cat.setSectionBubble("experience", EXPERIENCES[currentIdx].bubblePages, true);
      }, 200);
      return;
    }

    nextBtn.style.opacity = "0";
    const peel = createPeelOverlay(activeSheet);
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / RIP_DURATION_MS);
      applyRipFrame(activeSheet, frontFace, peel, t);

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        peel.svg.remove();
        frontFace.style.clipPath = "none";
        activeSheet.hidden = true;
        activeSheet.style.zIndex = String(3 + (EXPERIENCES.length - currentIdx));
        activeSheet.style.opacity = "1";
        activeSheet.style.transform = "none";
        nextBtn.style.opacity = "";
        currentIdx = nextIdx;
        isRipping = false;
        updateControls();
        cat.setSectionBubble("experience", EXPERIENCES[currentIdx].bubblePages, true);
      }
    }

    requestAnimationFrame(step);
  }

  nextBtn.addEventListener("click", ripForward);

  // Press "F" to toggle fold hit-area debug outlines
  window.addEventListener("keydown", (e) => {
    if (e.key === "f" || e.key === "F") {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      stageEl.classList.toggle("is-fold-debug");
    }
  });

  updateControls();
}

/* -------------------------------------------------------------------------- */
/* Module 6: About Section                                                    */
/* -------------------------------------------------------------------------- */
function initAbout() {
  document.getElementById("aboutHeading").textContent = ABOUT_HEADING;
}

/* -------------------------------------------------------------------------- */
/* Module 7: Gentle Section Snap-Assist                                       */
/* -------------------------------------------------------------------------- */
function initSectionSnap() {
  if (prefersReducedMotion.matches) return;
  const sectionIds = ["home", "works", "experience", "about"];
  let snapTimer = null;
  let isSnapping = false;

  window.addEventListener(
    "scroll",
    () => {
      if (isSnapping || document.body.classList.contains("modal-open")) return;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        const threshold = Math.min(80, window.innerHeight * 0.10);
        let closestTop = null;
        let closestDist = Infinity;

        for (const id of sectionIds) {
          const sec = document.getElementById(id);
          if (!sec) continue;
          const dist = Math.abs(window.scrollY - sec.offsetTop);
          if (dist < threshold && dist < closestDist) {
            closestDist = dist;
            closestTop = sec.offsetTop;
          }
        }

        if (closestTop !== null && closestDist > 6) {
          isSnapping = true;
          window.scrollTo({ top: closestTop, behavior: "smooth" });
          setTimeout(() => {
            isSnapping = false;
          }, 550);
        }
      }, 180);
    },
    { passive: true }
  );
}

/* -------------------------------------------------------------------------- */
/* Bootstrap                                                                  */
/* -------------------------------------------------------------------------- */
window.addEventListener("DOMContentLoaded", () => {
  const cat = initCatEngine();
  const home = initHome(cat);
  initHeader(() => home.cancelDialogueSequence());
  initWorks(cat);
  initExperience(cat);
  initAbout();
  initSectionSnap();
});

})();
