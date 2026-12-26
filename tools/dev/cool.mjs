// turns leftover cream, tan and amber hex colours into cool whites, lilacs and lemon, keeping their brightness
import fs from 'fs'; const files = process.argv.slice(2);
const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
const hsv = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; };
for (const f of files) { let s = fs.readFileSync(f, 'utf8'), n = 0;
  s = s.replace(/0x([0-9a-f]{6})\b/gi, (m, x) => { const v = parseInt(x, 16), r = v >> 16, g = v >> 8 & 255, b = v & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (mx < 130 || !d) return m; const h = (mx === r ? ((g - b) / d % 6) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, sat = d / mx; if (h < 12 || h > 54 || sat < .06) return m; n++;
    let c = sat > .55 ? hsv(62, .72, 1) : hsv([228, 206, 250, 216][v % 4], Math.min(.30, sat * .55), 1); const k = lum(r, g, b) / lum(...c.map(q => q * 255)); c = c.map(q => Math.max(0, Math.min(255, Math.round(q * 255 * k)))); return '0x' + c.map(q => q.toString(16).padStart(2, '0')).join(''); });
  fs.writeFileSync(f, s); console.log(f, n); }
