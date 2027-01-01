// PixelFX inside Fighter Studio. No DOM. The effect sources are packed by tools/build_studio.py as plain functions, so they run offline.
// PixelFX is MIT licensed, Copyright (c) 2026 Patch and Hugo Duprez. https://github.com/patch-gg/pixelfx
export function effectLibrary(sources) {
  const loaded = {}
  const req = path => {
    if (!loaded[path]) { if (!sources[path]) throw Error('Missing effect file ' + path); loaded[path] = {}; new Function('req', 'exp', sources[path])(req, loaded[path]) }
    return loaded[path]
  }
  const ids = Object.keys(sources).filter(p => p.startsWith('fx/') && !/\/_/.test(p)).map(p => p.slice(3, -3)).sort()
  return { ids, body: id => /\b(o|opts)\.actor\b/.test(sources[`fx/${id}.js`]), core: () => req('core/index.js'), mod: id => req(`fx/${id}.js`), meta: id => ({ fps: 30, loop: false, duration: 1, tags: [], options: {}, ...req(`fx/${id}.js`).meta }) }
}
const screen = m => m.size[0] >= 320 && Math.abs(m.size[0] / m.size[1] - 16 / 9) < .05
// Ease light out near the canvas edge so a glow never shows as a box. Same curve as the PixelFX tools.
function soften({ w, h, light }, E = 8) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = Math.min(y, h - 1 - y, x, w - 1 - x), l = light[y * w + x]
    if (e >= E || !(l & 0xffffff)) continue
    const u = (e + .5) / E, k = u * u * (3 - 2 * u), part = s => Math.round((l >>> s & 255) * k) << s
    light[y * w + x] = l & 0xff000000 | part(0) | part(8) | part(16)
  }
}
// Some effects wrap a body. This turns one drawing of the fighter into that body, with the feet at 0,0. Doubled art is read at its real pixel size.
export function bodyFrom({ w, h, data }, origin, scale = 1) {
  const W = Math.ceil(w / scale), H = Math.ceil(h / scale); let x0 = W, y0 = H, x1 = -1, y1 = -1
  const at = (x, y) => (Math.min(h - 1, y * scale) * w + Math.min(w - 1, x * scale)) * 4
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[at(x, y) + 3] > 127) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  if (x1 < 0) return null
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, mask = new Uint8Array(bw * bh), pixels = new Uint32Array(bw * bh), x = x0 - Math.floor(origin[0] / scale), y = y0 - Math.floor(origin[1] / scale)
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const k = at(x0 + i, y0 + j); if (data[k + 3] > 127) { mask[j * bw + i] = 1; pixels[j * bw + i] = (255 << 24 | data[k + 2] << 16 | data[k + 1] << 8 | data[k]) >>> 0 } }
  const mid = x + Math.floor(bw / 2)
  return { mask: { w: bw, h: bh, data: mask }, pixels, x, y, w: bw, h: bh, k: 2, head: [mid, y], chest: [mid, y + Math.round(bh * .32)] }
}
export const usualDrawings = meta => Math.max(2, Math.min(meta.loop ? 12 : 16, Math.round(meta.duration * meta.fps)))
// One transparent strip, cropped to what is drawn, with the effect's own pivot and its length in game frames.
export function renderEffect(lib, id, { drawings, options = {}, scale = 1, crop = true, body } = {}) {
  if (!lib.ids.includes(id)) throw Error('Unknown effect ' + id)
  const meta = lib.meta(id), { createFx, createFrame, clearFrame, composite } = lib.core(), [mw, mh] = meta.size, n = drawings || usualDrawings(meta)
  const known = { ...meta.options, palette: 1, seed: 1 }
  for (const k of Object.keys(options)) if (!Object.hasOwn(known, k)) throw Error(`${id} has no option ${k}`)
  if (!Number.isInteger(n) || n < 1 || n > 120) throw Error('Use 1 to 120 drawings')
  if (![1, 2].includes(scale)) throw Error('Pixel size is 1 or 2')
  // Room for a body larger than the plain one, which is 24 by 38. Cropping takes back what stays empty.
  const pad = body ? Math.max(0, body.w - 24, body.h - 38, -12 - body.x, body.x + body.w - 12, -38 - body.y, body.y + body.h) : 0, w = mw + pad * 2, h = mh + pad * 2, origin = meta.origin.map(v => v + pad)
  const fx = createFx({ ...lib.mod(id), meta }, { x: origin[0], y: origin[1], ...options, ...(body && { actor: body }) }), f = createFrame(w, h), frames = []
  for (let i = 0; i < n; i++) {
    if (i) fx.update(meta.duration / n)
    clearFrame(f); fx.draw(f); if (!screen(meta)) soften(f)
    frames.push(composite(f, new Uint8ClampedArray(w * h * 4), null))
  }
  let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1
  if (crop) {
    x0 = w; y0 = h; x1 = y1 = -1
    for (const d of frames) for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    if (x1 < 0) x0 = y0 = x1 = y1 = 0
  }
  const cw = (x1 - x0 + 1) * scale, ch = (y1 - y0 + 1) * scale, data = new Uint8ClampedArray(cw * n * ch * 4)
  frames.forEach((d, i) => { for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const s = ((y0 + Math.floor(y / scale)) * w + x0 + Math.floor(x / scale)) * 4, t = (y * cw * n + i * cw + x) * 4; data[t] = d[s]; data[t + 1] = d[s + 1]; data[t + 2] = d[s + 2]; data[t + 3] = d[s + 3] } })
  return { w: cw * n, h: ch, data, n, frame: cw, origin: [(origin[0] - x0) * scale, (origin[1] - y0) * scale], length: Math.max(1, Math.round(meta.duration * 60)), loop: meta.loop }
}
// A strip this wide may not load on every computer, so the page warns about it.
export const WIDE = 8192
export const effectName = (name, taken = []) => !/^[a-z][a-z0-9_]*$/.test(name) || /_strip|_hurt$/.test(name) ? 'Use lowercase letters, numbers and _ for the name' : taken.includes(name) ? `The name ${name} is already used` : ''
