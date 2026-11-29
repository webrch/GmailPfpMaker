/* ============================================================
   Gmail-style letter avatars — Frutiger Aero UI
   Vanilla JS, no dependencies. Canvas is the single source of
   truth: the preview and the exported file use the same renderer.
   ============================================================ */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const STATE_KEY = 'gmail-pfp-maker-state-v1';
const THEME_KEY = 'gmail-pfp-maker-theme';
const PRESETS_KEY = 'gmail-pfp-maker-presets-v1';
const LANG_KEY = 'gmail-pfp-maker-lang';

const SIZES = [128, 256, 512, 1024];
const WEIGHTS = [400, 500, 700];

const BG_PRESETS = [
  '#000000', '#512DA7', '#AB46BC', '#E91E63',
  '#D32F2F', '#F57C00', '#FBC02D', '#388E3C',
  '#00897B', '#1E88E5', '#3949AB', '#6A1B9A',
  '#455A64', '#5D4037', '#37474F', '#C2185B'
];

const GRADIENT_PRESETS = [
  { name: 'Розовый', from: '#FF9BC8', to: '#E0267F', angle: 135 },
  { name: 'Аква', from: '#8CE8F5', to: '#1599B8', angle: 120 },
  { name: 'Закат', from: '#FFD36E', to: '#E91E63', angle: 135 },
  { name: 'Мята', from: '#B8F5D8', to: '#2BAE8D', angle: 100 },
  { name: 'Утро', from: '#FFE9F4', to: '#AB46BC', angle: 160 },
  { name: 'Ночь', from: '#2B1E5C', to: '#1599B8', angle: 135 }
];

const BASE_PRESETS = [
  { name: 'F — чёрный', nameEn: 'F — black', letter: 'F', bg: '#000000', shape: 'square', weight: 500 },
  { name: 'A — индиго', nameEn: 'A — indigo', letter: 'A', bg: '#512DA7', shape: 'square', weight: 500 },
  { name: 'E — пурпур', nameEn: 'E — purple', letter: 'E', bg: '#AB46BC', shape: 'square', weight: 500 },
  { name: 'a — пурпур', nameEn: 'a — purple', letter: 'a', bg: '#AB46BC', shape: 'square', weight: 500 },
  { name: 'G — розовый', nameEn: 'G — pink', letter: 'G', bg: '#E91E63', shape: 'circle', weight: 500 },
  { name: 'M — синий', nameEn: 'M — blue', letter: 'M', bg: '#1E88E5', shape: 'circle', weight: 500 },
  { name: 'N — бирюза', nameEn: 'N — teal', letter: 'N', bg: '#00897B', shape: 'circle', weight: 500 },
  { name: 'S — графит', nameEn: 'S — graphite', letter: 'S', bg: '#37474F', shape: 'circle', weight: 500 }
];

const DEFAULTS = {
  mode: 'letter',
  letter: 'F',
  letterCase: 'upper',
  text: 'FG',
  bgMode: 'solid',
  bg: '#000000',
  bgTo: '#AB46BC',
  bgAngle: 135,
  textColorMode: 'white',
  customTextColor: '#FFFFFF',
  shape: 'square',
  size: 512,
  weight: 500,
  scale: 1,
  format: 'png'
};

let state = loadState();
let customPresets = loadCustomPresets();
let lang = loadLang();
let snackbarTimer = null;

/* ---------- Helpers ---------- */

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return { ...DEFAULTS };
    const s = { ...DEFAULTS };
    if (['letter', 'text'].includes(raw.mode)) s.mode = raw.mode;
    if (typeof raw.letter === 'string' && raw.letter) s.letter = raw.letter.slice(0, 1);
    if (['upper', 'lower'].includes(raw.letterCase)) s.letterCase = raw.letterCase;
    if (typeof raw.text === 'string') s.text = raw.text.slice(0, 4);
    if (['solid', 'gradient'].includes(raw.bgMode)) s.bgMode = raw.bgMode;
    if (isHex(raw.bg)) s.bg = normalizeHex(raw.bg);
    if (isHex(raw.bgTo)) s.bgTo = normalizeHex(raw.bgTo);
    if (Number.isFinite(Number(raw.bgAngle))) s.bgAngle = ((Number(raw.bgAngle) % 360) + 360) % 360;
    if (['white', 'black', 'auto', 'custom'].includes(raw.textColorMode)) s.textColorMode = raw.textColorMode;
    if (isHex(raw.customTextColor)) s.customTextColor = normalizeHex(raw.customTextColor);
    if (['square', 'circle', 'rounded'].includes(raw.shape)) s.shape = raw.shape;
    if (SIZES.includes(Number(raw.size))) s.size = Number(raw.size);
    if (WEIGHTS.includes(Number(raw.weight))) s.weight = Number(raw.weight);
    if (Number.isFinite(Number(raw.scale))) s.scale = clamp(Number(raw.scale), 0.7, 1.2);
    if (['png', 'jpeg', 'svg'].includes(raw.format)) s.format = raw.format;
    return s;
  } catch (_) {
    return { ...DEFAULTS };
  }
}

function loadCustomPresets() {
  try {
    const raw = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
    return Array.isArray(raw) ? raw.slice(0, 8).filter(p => p && isHex(p.bg)) : [];
  } catch (_) {
    return [];
  }
}

function saveState() {
  try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (_) { /* storage may be disabled */ }
}

function saveCustomPresets() {
  try { localStorage.setItem(PRESETS_KEY, JSON.stringify(customPresets)); } catch (_) { /* ignore */ }
}

function loadLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ru' || saved === 'en') return saved;
  } catch (_) { /* ignore */ }
  return (navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'ru';
}

function saveLang() {
  try { localStorage.setItem(LANG_KEY, lang); } catch (_) { /* ignore */ }
}

function t(key, ...args) {
  return I18N.t(lang, key, ...args);
}

function presetName(preset) {
  return lang === 'en' && preset.nameEn ? preset.nameEn : preset.name;
}

function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }

function isHex(value) { return typeof value === 'string' && /^#?[0-9a-fA-F]{6}$/.test(value.trim()); }

function normalizeHex(value) {
  const clean = value.trim().replace('#', '').toUpperCase();
  return '#' + clean;
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const channel = v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

function bgLuminance(s) {
  if (s.bgMode === 'gradient') return (luminance(s.bg) + luminance(s.bgTo)) / 2;
  return luminance(s.bg);
}

function resolveTextColor(s) {
  if (s.textColorMode === 'black') return '#1A1418';
  if (s.textColorMode === 'custom') return normalizeHex(s.customTextColor);
  if (s.textColorMode === 'auto') return bgLuminance(s) > 0.42 ? '#1A1418' : '#FFFFFF';
  return '#FFFFFF';
}

function getLabel(s) {
  if (s.mode === 'text') return s.text;
  return s.letter;
}

function setIfDifferent(el, value) {
  if (el && el.value !== value) el.value = value;
}

function setText(el, value) {
  if (el && el.textContent !== value) el.textContent = value;
}

function showSnackbar(message) {
  const bar = $('#snackbar');
  bar.textContent = message;
  bar.classList.add('is-visible');
  clearTimeout(snackbarTimer);
  snackbarTimer = setTimeout(() => bar.classList.remove('is-visible'), 2800);
}

/* ---------- Rendering ---------- */

function roundRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') { ctx.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function gradientCoords(s, size) {
  const angle = (s.bgAngle || 0) * Math.PI / 180;
  const dx = Math.cos(angle) * size / 2;
  const dy = Math.sin(angle) * size / 2;
  return {
    x1: size / 2 - dx, y1: size / 2 - dy,
    x2: size / 2 + dx, y2: size / 2 + dy
  };
}

function drawAvatar(canvas, s, size, opaqueWhite = false) {
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  if (opaqueWhite) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
  }

  ctx.beginPath();
  if (s.shape === 'circle') {
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  } else if (s.shape === 'rounded') {
    roundRectPath(ctx, 0, 0, size, size, size * 0.22);
  } else {
    ctx.rect(0, 0, size, size);
  }
  if (s.bgMode === 'gradient') {
    const c = gradientCoords(s, size);
    const gradient = ctx.createLinearGradient(c.x1, c.y1, c.x2, c.y2);
    gradient.addColorStop(0, s.bg);
    gradient.addColorStop(1, s.bgTo);
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = s.bg;
  }
  ctx.fill();

  const label = getLabel(s);
  if (!label.trim()) return { label, fontPx: 0, baseline: size / 2 };

  const family = "Roboto, 'Segoe UI', Arial, sans-serif";
  // Alignment must be set BEFORE measureText: canvas reports ink bounds
  // relative to the current textAlign, and we center by those bounds.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let fontPx = size * (label.length === 1 ? 0.58 : 0.52) * s.scale;
  ctx.font = `${s.weight} ${fontPx}px ${family}`;

  // Gmail centers the visible glyph, not its advance box. Some glyphs have
  // very asymmetric side bearings (e.g. 1, j, K), so centering by width alone
  // makes them look shifted sideways. Use the ink bounds for both fitting
  // and positioning; the same metrics go into the SVG export.
  const inkWidth = m => (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0) || m.width;
  const maxWidth = size * (label.length === 1 ? 0.82 : 0.86);
  const initialWidth = inkWidth(ctx.measureText(label));
  if (initialWidth > maxWidth && initialWidth > 0) {
    fontPx = Math.max(6, fontPx * maxWidth / initialWidth);
    ctx.font = `${s.weight} ${fontPx}px ${family}`;
  }

  const metrics = ctx.measureText(label);
  // A legitimate zero descent (uppercase glyphs) must not be replaced by a
  // fallback — that shifted whole groups of letters upward.
  const ascent = metrics.actualBoundingBoxAscent ?? fontPx * 0.72;
  const descent = metrics.actualBoundingBoxDescent ?? fontPx * 0.28;
  const baseline = size / 2 + (ascent - descent) / 2;

  const left = metrics.actualBoundingBoxLeft ?? metrics.width / 2;
  const right = metrics.actualBoundingBoxRight ?? metrics.width / 2;
  const x = size / 2 + (left - right) / 2;

  ctx.fillStyle = resolveTextColor(s);
  ctx.fillText(label, x, baseline);

  return { label, fontPx, baseline, x };
}

function escapeXml(str) {
  return str.replace(/[<>&"']/g, ch => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
  })[ch]);
}

function buildSVG(s, size, metrics) {
  let defs = '';
  let fill = s.bg;
  if (s.bgMode === 'gradient') {
    const c = gradientCoords(s, size);
    defs = `<defs><linearGradient id="avatarGradient" gradientUnits="userSpaceOnUse" ` +
      `x1="${c.x1}" y1="${c.y1}" x2="${c.x2}" y2="${c.y2}">` +
      `<stop offset="0" stop-color="${s.bg}"/><stop offset="1" stop-color="${s.bgTo}"/>` +
      `</linearGradient></defs>`;
    fill = 'url(#avatarGradient)';
  }

  let shape;
  if (s.shape === 'circle') {
    shape = `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${fill}"/>`;
  } else if (s.shape === 'rounded') {
    shape = `<rect width="${size}" height="${size}" rx="${size * 0.22}" fill="${fill}"/>`;
  } else {
    shape = `<rect width="${size}" height="${size}" fill="${fill}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    defs + shape +
    `<text x="${metrics.x}" y="${metrics.baseline}" text-anchor="middle" ` +
    `font-family="Roboto, Arial, sans-serif" font-size="${metrics.fontPx}" ` +
    `font-weight="${s.weight}" fill="${resolveTextColor(s)}">${escapeXml(metrics.label)}</text>` +
    `</svg>`;
}

function renderPreview() {
  const m = drawAvatar($('#previewCanvas'), state, state.size);
  setText($('#metaSymbol'), m.label || '—');
  setText($('#metaColor'), state.bgMode === 'gradient' ? `${state.bg} → ${state.bgTo}` : state.bg);
  setText($('#metaSize'), `${state.size} × ${state.size}`);
  updateContrastHint();
}

function presetSignature(s) {
  const color = s.bgMode === 'gradient' ? `${s.bg}|${s.bgTo}|${s.bgAngle}` : s.bg;
  return [s.shape, color, getLabel(s).toLowerCase(), s.weight].join('|');
}

/* ---------- UI syncing ---------- */

function setSeg(container, attr, value) {
  if (!container) return;
  $$('.seg', container).forEach(btn => {
    const active = btn.dataset[attr] === String(value);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function markSwatches() {
  $$('.swatch', $('#bgPresets')).forEach(sw => {
    const active = sw.dataset.color === state.bg;
    sw.classList.toggle('is-active', active);
    sw.setAttribute('aria-pressed', String(active));
  });
}

function markLetters() {
  $$('.letter-cell').forEach(cell => {
    const active = cell.dataset.letter === state.letter && state.mode === 'letter';
    cell.classList.toggle('is-active', active);
    cell.setAttribute('aria-pressed', String(active));
  });
}

function updateContrastHint() {
  const hint = $('#contrastHint');
  const light = bgLuminance(state) > 0.42;
  if (state.textColorMode === 'auto') {
    hint.textContent = light ? t('contrastAutoLight') : t('contrastAutoDark');
  } else if (state.textColorMode === 'white' && light) {
    hint.textContent = t('contrastWhiteLight');
  } else if (state.textColorMode === 'black' && !light) {
    hint.textContent = t('contrastDarkDark');
  } else {
    hint.textContent = t('contrastDefault');
  }
}

function syncUI() {
  setSeg($('#modeSeg'), 'mode', state.mode);
  setSeg($('#bgModeSeg'), 'bgmode', state.bgMode);
  setSeg($('#caseSeg'), 'case', state.letterCase);
  setSeg($('#textColorModes'), 'textcolor', state.textColorMode);
  setSeg($('#shapeSeg'), 'shape', state.shape);
  setSeg($('#weightSeg'), 'weight', state.weight);
  setSeg($('#sizeSeg'), 'size', state.size);
  setSeg($('#formatSeg'), 'format', state.format);

  $('#letterPanel').hidden = state.mode !== 'letter';
  $('#textPanel').hidden = state.mode !== 'text';
  $('#customTextColorRow').hidden = state.textColorMode !== 'custom';
  $('#gradientPanel').hidden = state.bgMode !== 'gradient';
  setText($('#bgColorSubhead'), state.bgMode === 'gradient' ? t('bgColorFirst') : t('bgColorSolid'));
  setText($('#bgPickerLabel'), state.bgMode === 'gradient' ? t('bgPickerFirst') : t('bgPickerSolid'));

  markLetters();
  markSwatches();

  setIfDifferent($('#textInput'), state.text);
  $('#charCounter').textContent = `${state.text.length} / 4`;
  setIfDifferent($('#bgColorPicker'), state.bg);
  setIfDifferent($('#bgHex'), state.bg.slice(1));
  $('#bgPickerDot').style.setProperty('--picker', state.bg);
  setIfDifferent($('#bgToColorPicker'), state.bgTo);
  setIfDifferent($('#bgToHex'), state.bgTo.slice(1));
  $('#bgToPickerDot').style.setProperty('--picker', state.bgTo);
  setIfDifferent($('#textColorPicker'), state.customTextColor);
  setIfDifferent($('#textHex'), state.customTextColor.slice(1));
  $('#textPickerDot').style.setProperty('--picker', state.customTextColor);

  const slider = $('#scaleSlider');
  const percent = Math.round(state.scale * 100);
  if (Number(slider.value) !== percent) slider.value = percent;
  slider.style.setProperty('--fill', `${((percent - 70) / 50) * 100}%`);
  setText($('#scaleValue'), `${percent}%`);

  const angle = $('#angleSlider');
  if (Number(angle.value) !== state.bgAngle) angle.value = state.bgAngle;
  angle.style.setProperty('--fill', `${(state.bgAngle / 360) * 100}%`);
  setText($('#angleValue'), `${state.bgAngle}°`);

  $$('.gradient-chip').forEach(chip => {
    const active = chip.dataset.from === state.bg && chip.dataset.to === state.bgTo && Number(chip.dataset.angle) === state.bgAngle;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', String(active));
  });

  const sig = presetSignature(state);
  $$('.preset').forEach(el => el.classList.toggle('is-active', el.dataset.sig === sig));
  $('#clearCustomPresetsBtn').hidden = customPresets.length === 0;
}

function commit() {
  saveState();
  syncUI();
  renderPreview();
}

/* ---------- Building controls ---------- */

function buildLetters() {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lower = upper.toLowerCase();
  const set = state.letterCase === 'upper' ? upper : lower;

  $('#letterGrid').innerHTML = '';
  set.split('').forEach(ch => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'letter-cell';
    btn.dataset.letter = ch;
    btn.textContent = ch;
    btn.setAttribute('aria-label', t('letterAria', ch));
    btn.addEventListener('click', () => {
      state.mode = 'letter';
      state.letter = ch;
      commit();
    });
    $('#letterGrid').appendChild(btn);
  });

  $('#digitGrid').innerHTML = '';
  '0123456789'.split('').forEach(ch => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'letter-cell';
    btn.dataset.letter = ch;
    btn.textContent = ch;
    btn.setAttribute('aria-label', t('digitAria', ch));
    btn.addEventListener('click', () => {
      state.mode = 'letter';
      state.letter = ch;
      commit();
    });
    $('#digitGrid').appendChild(btn);
  });
  markLetters();
}

function buildPresets() {
  const all = [...BASE_PRESETS, ...customPresets];
  const grid = $('#presetGrid');
  grid.innerHTML = '';

  all.forEach((preset, index) => {
    const st = { ...state, mode: 'letter', letter: preset.letter || 'A', letterCase: /[a-z]/.test(preset.letter) && preset.letter === preset.letter.toLowerCase() ? 'lower' : 'upper', bgMode: preset.bgMode || 'solid', bg: preset.bg, bgTo: preset.bgTo || state.bgTo, bgAngle: preset.bgAngle ?? state.bgAngle, shape: preset.shape || 'square', weight: preset.weight || 500, scale: 1, textColorMode: 'white' };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset';
    btn.title = presetName(preset);
    btn.dataset.sig = presetSignature(st);

    const canvas = document.createElement('canvas');
    drawAvatar(canvas, st, 96);
    const label = document.createElement('span');
    label.textContent = presetName(preset).replace(/^.*?— /, '');

    btn.append(canvas, label);
    btn.addEventListener('click', () => {
      state.mode = 'letter';
      state.letter = st.letter;
      state.letterCase = st.letterCase;
      state.bgMode = st.bgMode;
      state.bg = st.bg;
      state.bgTo = st.bgTo;
      state.bgAngle = st.bgAngle;
      state.shape = st.shape;
      state.weight = st.weight;
      state.scale = 1;
      state.textColorMode = 'white';
      commit();
      showSnackbar(t('snackPresetApplied', presetName(preset)));
    });
    grid.appendChild(btn);
  });
  syncUI();
}

/* ---------- Export ---------- */

function fileName(s, ext) {
  const raw = getLabel(s).trim().replace(/\s+/g, '-') || 'avatar';
  const slug = raw.toLowerCase().replace(/[^a-z0-9а-яё-]/gi, '').slice(0, 12) || 'avatar';
  const colors = s.bgMode === 'gradient' ? `${s.bg.slice(1)}-${s.bgTo.slice(1)}` : s.bg.slice(1);
  return `avatar-${slug}-${colors}${s.textColorMode === 'custom' && s.customTextColor !== '#FFFFFF' ? '-' + s.customTextColor.slice(1) : ''}.${ext}`;
}

async function downloadAvatar() {
  const s = state;
  const canvas = document.createElement('canvas');
  const metrics = drawAvatar(canvas, s, s.size, s.format === 'jpeg');

  let blob;
  let ext;
  if (s.format === 'svg') {
    blob = new Blob([buildSVG(s, s.size, metrics)], { type: 'image/svg+xml;charset=utf-8' });
    ext = 'svg';
  } else {
    ext = s.format === 'jpeg' ? 'jpg' : 'png';
    const type = s.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.95));
  }
  if (!blob) { showSnackbar(t('snackFileFailed')); return; }

  const url = URL.createObjectURL(blob);
  const name = fileName(s, ext);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showSnackbar(t('snackDownloaded', name));
}

async function copyHex() {
  const text = state.bg;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const input = document.createElement('textarea');
      input.value = text;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    showSnackbar(t('snackCopy', text));
  } catch (_) {
    showSnackbar(t('snackCopyFailed'));
  }
}

function hslToHex(h, s, l) {
  const a = s * Math.min(l, 100 - l) / 100;
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return ('#' + f(0) + f(8) + f(4)).toUpperCase();
}

function randomHex() {
  return hslToHex(Math.floor(Math.random() * 360), 45 + Math.floor(Math.random() * 45), 26 + Math.floor(Math.random() * 26));
}

function randomGradient() {
  const hue = Math.floor(Math.random() * 360);
  const sat = 50 + Math.floor(Math.random() * 35);
  const light = 32 + Math.floor(Math.random() * 18);
  const angles = [0, 45, 90, 135, 180, 225, 270, 315];
  return {
    from: hslToHex(hue, sat, light),
    to: hslToHex((hue + 45 + Math.floor(Math.random() * 60)) % 360, sat, clamp(light + 12, 25, 65)),
    angle: angles[Math.floor(Math.random() * angles.length)]
  };
}

/* ---------- Theme ---------- */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#162A44' : '#EAF9FF');
  try { localStorage.setItem(THEME_KEY, theme); } catch (_) { /* ignore */ }
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (_) { /* ignore */ }
  const theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(theme);
}

/* ---------- Language ---------- */

function applyLanguage() {
  document.documentElement.lang = lang;
  document.title = t('pageTitle');

  $$('[data-i18n]').forEach(el => {
    const value = t(el.dataset.i18n);
    if (value) el.textContent = value;
  });
  $$('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  $$('[data-i18n-title]').forEach(el => el.setAttribute('title', t(el.dataset.i18nTitle)));
  $$('[data-i18n-placeholder]').forEach(el => el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder)));

  const langButton = $('#langToggle');
  const langHint = lang === 'ru' ? t('langSwitchToEn') : t('langSwitchToRu');
  langButton.textContent = lang === 'ru' ? 'EN' : 'RU';
  langButton.setAttribute('aria-label', langHint);
  langButton.title = langHint;

  $$('.gradient-chip').forEach(chip => {
    const name = I18N.strings[lang].gradientNames[chip.dataset.nameRu] || chip.dataset.nameRu;
    chip.textContent = name;
    chip.setAttribute('aria-label', t('gradientAria', name));
  });
  $$('.swatch').forEach(sw => sw.setAttribute('aria-label', t('swatchAria', sw.dataset.color)));

  buildLetters();
  buildPresets();
  syncUI();
  updateContrastHint();
}

/* ---------- Event wiring ---------- */

function bindSegmented() {
  $$('.segmented').forEach(group => {
    group.addEventListener('click', event => {
      const btn = event.target.closest('.seg');
      if (!btn || !group.contains(btn)) return;

      if (btn.dataset.mode) { state.mode = btn.dataset.mode; }
      else if (btn.dataset.bgmode) { state.bgMode = btn.dataset.bgmode; }
      else if (btn.dataset.case) {
        state.letterCase = btn.dataset.case;
        state.letter = state.letterCase === 'upper' ? state.letter.toUpperCase() : state.letter.toLowerCase();
        buildLetters();
      }
      else if (btn.dataset.textcolor) { state.textColorMode = btn.dataset.textcolor; }
      else if (btn.dataset.shape) { state.shape = btn.dataset.shape; }
      else if (btn.dataset.weight) { state.weight = Number(btn.dataset.weight); }
      else if (btn.dataset.size) { state.size = Number(btn.dataset.size); }
      else if (btn.dataset.format) { state.format = btn.dataset.format; }
      else return;
      commit();
    });
  });
}

function bindEvents() {
  bindSegmented();

  $('#randomLetterBtn').addEventListener('click', () => {
    const alphabet = state.letterCase === 'upper' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : 'abcdefghijklmnopqrstuvwxyz';
    state.mode = 'letter';
    state.letter = alphabet[Math.floor(Math.random() * alphabet.length)];
    commit();
  });

  $('#textInput').addEventListener('input', event => {
    state.mode = 'text';
    state.text = event.target.value.slice(0, 4);
    setSeg($('#modeSeg'), 'mode', state.mode);
    $('#letterPanel').hidden = true;
    $('#textPanel').hidden = false;
    $('#charCounter').textContent = `${state.text.length} / 4`;
    commit();
  });

  $('#bgColorPicker').addEventListener('input', event => {
    state.bg = normalizeHex(event.target.value);
    commit();
  });

  $('#bgHex').addEventListener('input', event => {
    const value = event.target.value.trim();
    if (isHex(value)) {
      state.bg = normalizeHex(value);
      commit();
    }
  });
  $('#bgHex').addEventListener('change', event => {
    if (!isHex(event.target.value)) {
      event.target.value = state.bg.slice(1);
      showSnackbar(t('snackHexInvalid'));
    }
  });

  $('#bgToColorPicker').addEventListener('input', event => {
    state.bgTo = normalizeHex(event.target.value);
    commit();
  });
  $('#bgToHex').addEventListener('input', event => {
    const value = event.target.value.trim();
    if (isHex(value)) {
      state.bgTo = normalizeHex(value);
      commit();
    }
  });
  $('#bgToHex').addEventListener('change', event => {
    if (!isHex(event.target.value)) event.target.value = state.bgTo.slice(1);
  });

  $('#angleSlider').addEventListener('input', event => {
    state.bgAngle = Number(event.target.value);
    commit();
  });

  $('#gradientPresets').addEventListener('click', event => {
    const chip = event.target.closest('.gradient-chip');
    if (!chip) return;
    state.bgMode = 'gradient';
    state.bg = chip.dataset.from;
    state.bgTo = chip.dataset.to;
    state.bgAngle = Number(chip.dataset.angle);
    commit();
    const name = I18N.strings[lang].gradientNames[chip.dataset.nameRu] || chip.dataset.nameRu;
    showSnackbar(t('snackGradientApplied', name));
  });

  $('#textColorPicker').addEventListener('input', event => {
    state.customTextColor = normalizeHex(event.target.value);
    state.textColorMode = 'custom';
    commit();
  });
  $('#textHex').addEventListener('input', event => {
    const value = event.target.value.trim();
    if (isHex(value)) {
      state.customTextColor = normalizeHex(value);
      state.textColorMode = 'custom';
      commit();
    }
  });
  $('#textHex').addEventListener('change', event => {
    if (!isHex(event.target.value)) event.target.value = state.customTextColor.slice(1);
  });

  $('#randomColorBtn').addEventListener('click', () => {
    if (state.bgMode === 'gradient') {
      const g = randomGradient();
      state.bg = g.from;
      state.bgTo = g.to;
      state.bgAngle = g.angle;
      commit();
      showSnackbar(t('snackGradient', state.bg, state.bgTo));
    } else {
      state.bg = randomHex();
      commit();
      showSnackbar(t('snackColor', state.bg));
    }
  });

  $('#bgPresets').addEventListener('click', event => {
    const sw = event.target.closest('.swatch');
    if (!sw) return;
    state.bg = sw.dataset.color;
    commit();
  });

  $('#scaleSlider').addEventListener('input', event => {
    state.scale = Number(event.target.value) / 100;
    commit();
  });

  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    renderPreview();
  });

  $('#langToggle').addEventListener('click', () => {
    lang = lang === 'ru' ? 'en' : 'ru';
    saveLang();
    applyLanguage();
    showSnackbar(t('langSwitched'));
  });

  $('#resetBtn').addEventListener('click', () => {
    state = { ...DEFAULTS };
    buildLetters();
    commit();
    showSnackbar(t('snackReset'));
  });

  $('#downloadBtn').addEventListener('click', downloadAvatar);
  $('#copyBtn').addEventListener('click', copyHex);

  $('#savePresetBtn').addEventListener('click', () => {
    const colorName = state.bgMode === 'gradient' ? `${state.bg.slice(1)}-${state.bgTo.slice(1)}` : state.bg.slice(1);
    const preset = {
      name: `${getLabel(state) || 'A'} — ${colorName}`,
      letter: state.mode === 'letter' ? state.letter : (state.text.slice(0, 1) || 'A'),
      bgMode: state.bgMode,
      bg: state.bg,
      bgTo: state.bgTo,
      bgAngle: state.bgAngle,
      shape: state.shape,
      weight: state.weight
    };
    const sig = presetSignature({ ...state, mode: 'letter', letter: preset.letter });
    if (customPresets.some(p => presetSignature({ ...state, ...p }) === sig)) {
      showSnackbar(t('snackPresetExists'));
      return;
    }
    customPresets.unshift(preset);
    customPresets = customPresets.slice(0, 8);
    saveCustomPresets();
    buildPresets();
    showSnackbar(t('snackPresetSaved'));
  });

  $('#clearCustomPresetsBtn').addEventListener('click', () => {
    customPresets = [];
    saveCustomPresets();
    buildPresets();
    showSnackbar(t('snackPresetsCleared'));
  });
}

/* ---------- Init ---------- */

function init() {
  initTheme();

  BG_PRESETS.forEach(hex => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'swatch' + (luminance(hex) > 0.62 ? ' is-light' : '');
    sw.dataset.color = hex;
    sw.style.setProperty('--swatch', hex);
    sw.title = hex;
    sw.setAttribute('aria-label', t('swatchAria', hex));
    $('#bgPresets').appendChild(sw);
  });

  GRADIENT_PRESETS.forEach(p => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'gradient-chip';
    chip.dataset.nameRu = p.name;
    chip.dataset.from = p.from;
    chip.dataset.to = p.to;
    chip.dataset.angle = p.angle;
    chip.style.setProperty('--grad', `linear-gradient(${90 + p.angle}deg, ${p.from}, ${p.to})`);
    chip.textContent = I18N.strings[lang].gradientNames[p.name] || p.name;
    chip.setAttribute('aria-label', t('gradientAria', chip.textContent));
    $('#gradientPresets').appendChild(chip);
  });

  bindEvents();
  applyLanguage();
  renderPreview();

  // Re-render once the local Roboto files are ready so the canvas uses
  // exactly the same glyphs in the preview and in the exported image.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(renderPreview).catch(() => {});
  }
}

init();
