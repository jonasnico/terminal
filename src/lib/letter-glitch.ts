interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface GlitchLetter {
  char: string;
  startColor: RgbColor;
  targetColor: RgbColor;
  currentColor: RgbColor;
  colorProgress: number;
}

export interface LetterGlitchOptions {
  glitchColors?: string[];
  glitchSpeed?: number;
  smooth?: boolean;
  characters?: string;
}

const FONT_SIZE = 16;
const CHAR_WIDTH = 10;
const CHAR_HEIGHT = 20;

function hexToRgb(hex: string): RgbColor {
  const expanded = hex.replace(
    /^#?([a-f\d])([a-f\d])([a-f\d])$/i,
    (_m, r, g, b) => r + r + g + g + b + b
  );
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(expanded);
  if (!match) return { r: 97, g: 220, b: 163 };
  return {
    r: parseInt(match[1], 16),
    g: parseInt(match[2], 16),
    b: parseInt(match[3], 16),
  };
}

function interpolateRgb(start: RgbColor, end: RgbColor, factor: number): RgbColor {
  return {
    r: Math.round(start.r + (end.r - start.r) * factor),
    g: Math.round(start.g + (end.g - start.g) * factor),
    b: Math.round(start.b + (end.b - start.b) * factor),
  };
}

export function mountLetterGlitch(
  canvas: HTMLCanvasElement,
  options: LetterGlitchOptions = {}
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const {
    glitchColors = ["#2b4539", "#61dca3", "#61b3dc"],
    glitchSpeed = 50,
    smooth = true,
    characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$&*()-_+=/[]{};:<>.,0123456789",
  } = options;

  const palette = glitchColors.map(hexToRgb);
  const charPool = Array.from(characters);
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let columns = 0;
  let rows = 0;
  let cssWidth = 0;
  let cssHeight = 0;
  let letters: GlitchLetter[] = [];
  let frameId: number | null = null;
  let resizeTimer: number | null = null;
  let lastGlitchTime = performance.now();

  const randomChar = () =>
    charPool[Math.floor(Math.random() * charPool.length)];
  const randomColor = () =>
    palette[Math.floor(Math.random() * palette.length)];

  const drawLetters = () => {
    if (letters.length === 0) return;
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    ctx.font = `${FONT_SIZE}px monospace`;
    ctx.textBaseline = "top";

    for (let index = 0; index < letters.length; index++) {
      const letter = letters[index];
      const x = (index % columns) * CHAR_WIDTH;
      const y = Math.floor(index / columns) * CHAR_HEIGHT;
      const { r, g, b } = letter.currentColor;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillText(letter.char, x, y);
    }
  };

  const resizeCanvas = () => {
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = parent.getBoundingClientRect();
    cssWidth = rect.width;
    cssHeight = rect.height;

    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    columns = Math.ceil(cssWidth / CHAR_WIDTH);
    rows = Math.ceil(cssHeight / CHAR_HEIGHT);
    letters = Array.from({ length: columns * rows }, () => {
      const color = randomColor();
      return {
        char: randomChar(),
        startColor: color,
        targetColor: color,
        currentColor: color,
        colorProgress: 1,
      };
    });

    drawLetters();
  };

  const updateLetters = () => {
    if (letters.length === 0) return;
    const updateCount = Math.max(1, Math.floor(letters.length * 0.05));

    for (let i = 0; i < updateCount; i++) {
      const index = Math.floor(Math.random() * letters.length);
      const letter = letters[index];
      if (!letter) continue;

      letter.char = randomChar();
      const nextColor = randomColor();

      if (!smooth) {
        letter.startColor = nextColor;
        letter.targetColor = nextColor;
        letter.currentColor = nextColor;
        letter.colorProgress = 1;
      } else {
        letter.startColor = letter.currentColor;
        letter.targetColor = nextColor;
        letter.colorProgress = 0;
      }
    }
  };

  const stepSmoothTransitions = (): boolean => {
    let needsRedraw = false;
    for (const letter of letters) {
      if (letter.colorProgress < 1) {
        letter.colorProgress = Math.min(1, letter.colorProgress + 0.08);
        letter.currentColor = interpolateRgb(
          letter.startColor,
          letter.targetColor,
          letter.colorProgress
        );
        needsRedraw = true;
      }
    }
    return needsRedraw;
  };

  const stopLoop = () => {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  };

  const tick = (now: number) => {
    if (document.hidden || reducedMotionQuery.matches) {
      frameId = null;
      return;
    }

    let shouldDraw = false;
    if (now - lastGlitchTime >= glitchSpeed) {
      updateLetters();
      lastGlitchTime = now;
      shouldDraw = true;
    }

    if (smooth && stepSmoothTransitions()) {
      shouldDraw = true;
    }

    if (shouldDraw) {
      drawLetters();
    }

    frameId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (frameId !== null || document.hidden || reducedMotionQuery.matches) {
      return;
    }
    lastGlitchTime = performance.now();
    frameId = requestAnimationFrame(tick);
  };

  const handleResize = () => {
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      stopLoop();
      resizeCanvas();
      startLoop();
    }, 100);
  };

  const handleVisibilityOrMotion = () => {
    if (document.hidden || reducedMotionQuery.matches) {
      stopLoop();
    } else {
      startLoop();
    }
  };

  resizeCanvas();
  startLoop();

  window.addEventListener("resize", handleResize);
  document.addEventListener("visibilitychange", handleVisibilityOrMotion);
  reducedMotionQuery.addEventListener("change", handleVisibilityOrMotion);

  return () => {
    stopLoop();
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    window.removeEventListener("resize", handleResize);
    document.removeEventListener("visibilitychange", handleVisibilityOrMotion);
    reducedMotionQuery.removeEventListener("change", handleVisibilityOrMotion);
  };
}
