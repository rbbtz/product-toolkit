const txt = (g, t, x, y, size = 24, a = 'left', c = '#ffffff', w = 600) => {
  g.fillStyle = c;
  g.font = `${w} ${size}px "Sofia Sans", sans-serif`;
  g.textAlign = a;
  g.fillText(t, x, y);
};
const { Ship } = Models,
  parse = (t) =>
    t
      .split(/[,\s]+/)
      .filter(Boolean)
      .map(Number)
      .filter((x) => Number.isFinite(x) && x >= 0);
const START = new Date(),
  day = (w, o = { month: 'long', day: 'numeric' }) =>
    new Date(START.getTime() + w * 6048e5).toLocaleDateString('en-US', o);
Study({
  title: 'When will it ship?',
  look: 'radar',
  width: 1300,
  height: 760,
  lede: "Forecasters draw a cone because nobody knows the exact path of a storm. A project works the same way. The team's own recent weeks show how wide the cone should be.",
  controls: [
    { key: 'left', label: 'Items left', type: 'number', min: 1, max: 5000, value: 42 },
    {
      key: 'history',
      label: 'Items finished in each recent week',
      type: 'text',
      value: '4, 7, 3, 6, 0, 8, 5, 4',
    },
    { key: 'grow', label: 'New items added each week', min: 0, max: 6, step: 0.5, value: 1 },
    {
      key: 'by',
      label: 'Someone wants it by',
      min: 1,
      max: 40,
      value: 10,
      show: (v) => `${day(v)}, ${v} ${v === 1 ? 'week' : 'weeks'}`,
    },
  ],
  scenes: [
    { name: 'Stop adding work', set: { grow: 0 } },
    { name: 'Holiday weeks', set: { history: '4, 7, 0, 0, 3, 6, 0, 2' } },
    { name: 'Twice the backlog', set: { left: 84 } },
  ],
  model(s) {
    const o = { left: s.left, history: parse(s.history), grow: s.grow },
      r = Ship.run(o);
    if (!r) return null;
    const weeks = Math.min(60, Math.max(8, r.at(0.95) + 2, s.by + 1));
    return {
      ...r,
      o,
      cone: Ship.cone({ ...o, weeks }),
      span: weeks,
      chance: Ship.chance(r.weeks, s.by),
      fits: Ship.fits(s.by, o),
    };
  },
  headline: (_s, r) =>
    !r
      ? 'Enter at least one week with finished work'
      : r.at(0.85) >= 260
        ? 'At this pace, new work arrives faster than it gets done'
        : `Promise ${day(r.at(0.85))}. Hope for ${day(r.at(0.5))}.`,
  facts: (s, r) =>
    !r
      ? []
      : [
          ['Even odds', `${r.at(0.5)} weeks`],
          ['85 in 100', r.at(0.85) >= 260 ? 'Never' : `${r.at(0.85)} weeks`],
          [
            `Chance of making ${day(s.by)}`,
            r.chance > 0 && r.chance < 0.01 ? 'under 1%' : `${Math.round(r.chance * 100)}%`,
          ],
          [
            'To be 85% sure of that date',
            r.fits >= s.left
              ? 'Nothing to cut'
              : r.fits
                ? `Cut ${s.left - r.fits} of ${s.left} items`
                : 'No amount of cutting works',
          ],
        ],
  buttons: [
    {
      text: 'Copy the forecast',
      run(s, r, page) {
        if (r)
          page.copy(
            `Forecast from ${r.o.history.length} recent weeks and ${s.left} items left\n- Even odds: ${day(r.at(0.5))}\n- 85 in 100: ${day(r.at(0.85))}\n- Chance of making ${day(s.by)}: ${Math.round(r.chance * 100)}%${r.fits < s.left ? `\n- To be 85% sure of that date, cut to ${r.fits} items` : ''}`,
          );
      },
    },
  ],
  draw(g, w, h, s, r) {
    g.fillStyle = '#253122';
    g.fillRect(0, 0, w, h);
    if (!r) return;
    const L = 90,
      B = 90,
      X = (k) => L + (k / r.span) * (w - L - 40),
      top = Math.max(...r.cone.map((c) => c.high), 1),
      Y = (v) => h - B - (v / top) * (h - B - 50);
    g.strokeStyle = '#55604f';
    g.lineWidth = 2;
    for (let k = 0; k <= r.span; k += 2) {
      g.beginPath();
      g.moveTo(X(k), 30);
      g.lineTo(X(k), h - B);
      g.stroke();
    }
    const band = (a, b, c) => {
      g.fillStyle = c;
      g.beginPath();
      r.cone.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](X(k), Y(q[a])));
      [...r.cone].reverse().forEach((q, k) => g.lineTo(X(r.span - k), Y(q[b])));
      g.fill();
    };
    band('high', 'low', 'rgba(255,255,255,.24)');
    band('bad', 'good', 'rgba(244,128,103,.9)');
    g.strokeStyle = '#fff';
    g.lineWidth = 5;
    g.beginPath();
    r.cone.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](X(k), Y(q.half)));
    g.stroke();
    const step = r.span > 30 ? 8 : r.span > 16 ? 4 : 2;
    for (let k = 0; k <= r.span; k += step)
      txt(
        g,
        k ? day(k, { month: 'short', day: 'numeric' }) : 'Today',
        Math.max(56, Math.min(w - 50, X(k))),
        h - 46,
        24,
        'center',
      );
    txt(g, `${s.left} left`, 18, Y(s.left) - 14, 24);
    g.fillStyle = '#ffffff';
    g.fillRect(L, h - B, w - L - 40, 3);
    g.setLineDash([14, 10]);
    g.strokeStyle = '#f48067';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(X(s.by), 30);
    g.lineTo(X(s.by), h - B);
    g.stroke();
    g.setLineDash([]);
    const right = s.by > r.span * 0.6;
    txt(
      g,
      `Wanted: ${day(s.by)}`,
      X(s.by) + (right ? -14 : 14),
      62,
      27,
      right ? 'right' : 'left',
      '#f48067',
      700,
    );
    const e = r.at(0.85);
    if (e <= r.span) {
      g.fillStyle = '#f5ecc2';
      g.beginPath();
      g.arc(X(e), h - B, 17, 0, 7);
      g.fill();
      txt(
        g,
        `Promise ${day(e, { month: 'short', day: 'numeric' })}`,
        X(e),
        h - B - 32,
        27,
        X(e) > w - 200 ? 'right' : 'center',
        '#f5ecc2',
        700,
      );
    }
  },
  caption:
    'The white line is the middle of 1,500 runs. Half of them stay in the coral band and 85 in 100 stay in the gray one.',
  note: 'Each run draws from your past weeks at random until the work is done. It assumes the coming weeks look like the recent ones. Leave a bad week in the list, because bad weeks happen again.',
});
