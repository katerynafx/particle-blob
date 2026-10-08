/** Draws the generated "FORM" hero layout the glass refracts. */
// The backdrop is drawn at the window's own aspect ratio, so nothing is ever cropped.
export function drawBackdrop(canvas, bg) {
  const c = canvas,
    g = c.getContext('2d');
  const W = c.width,
    H = c.height;
  const u = Math.min(W / 1600, H / 800); // layout unit: scales with the window
  const sans = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  const ink = '#0a0a0a';
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = g.strokeStyle = ink;
  g.textBaseline = 'alphabetic';

  // spaced-out small text; returns its width
  const label = (txt, x, y, size = 11, align = 'left') => {
    g.font = `500 ${size * u}px ${sans}`;
    g.letterSpacing = `${size * u * 0.22}px`;
    g.textAlign = align;
    g.fillText(txt, x, y);
    return g.measureText(txt).width;
  };
  const measure = (txt, size) => {
    g.font = `500 ${size * u}px ${sans}`;
    g.letterSpacing = `${size * u * 0.22}px`;
    return g.measureText(txt).width;
  };
  const rule = (x1, x2, y) => {
    if (x2 - x1 < 30 * u) return;
    g.lineWidth = Math.max(1, u * 1.2);
    g.beginPath();
    g.moveTo(x1, y);
    g.lineTo(x2, y);
    g.stroke();
  };

  // giant FORM: ~62% of the width, but never taller than ~42% of the height
  const fontFor = (px) => `900 ${px}px "Arial Black", ${sans}`;
  g.letterSpacing = '0px';
  g.font = fontFor(600);
  let size = (600 * (W * 0.62)) / g.measureText('FORM').width;
  size = Math.min(size, (H * 0.42) / 0.72);
  g.font = fontFor(size);
  const tw = g.measureText('FORM').width;
  g.textAlign = 'center';
  g.fillText('FORM', W / 2, H / 2 + size * 0.36);
  const formL = W / 2 - tw / 2,
    formR = W / 2 + tw / 2;

  // top bar
  const m = Math.max(W * 0.03, 24 * u);
  const topY = Math.max(H * 0.065, 40 * u);
  g.font = `500 ${15 * u}px ${sans}`;
  g.letterSpacing = '0px';
  g.textAlign = 'left';
  g.fillText('01', m, topY + 2 * u);
  label('LIQUID EXPERIMENT', m + 70 * u, topY);
  g.beginPath();
  g.arc(W - m - 4 * u, topY - 4 * u, 5 * u, 0, Math.PI * 2);
  g.fill();
  label('2026', W - m - 36 * u, topY, 11, 'right');

  // side captions, with rules that stop short of the letters and of the text
  const gap = 18 * u,
    lh = 17 * u,
    midY = H / 2;
  const xL = Math.max(m, W * 0.055),
    xR = W - xL;
  const left = ['REALTIME', 'WEBGL', 'THREE.JS'];
  const right = ['INTERACTIVE', 'VISUAL STUDY', '001'];
  const wl = Math.max(...left.map((t) => measure(t, 12)));
  const wr = Math.max(...right.map((t) => measure(t, 12)));
  left.forEach((t, i) => label(t, xL, midY + (i - 1) * lh, 12, 'left'));
  right.forEach((t, i) => label(t, xR, midY + (i - 1) * lh, 12, 'right'));
  rule(xL + wl + gap, formL - gap, midY - 4 * u);
  rule(formR + gap, xR - wr - gap, midY - 4 * u);

  // bottom hint
  label('MOVE YOUR CURSOR', W / 2, H - Math.max(H * 0.045, 30 * u), 11, 'center');
  g.letterSpacing = '0px';
}
