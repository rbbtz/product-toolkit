const txt = (g, t, x, y, size = 24, a = 'left', c = '#253122', w = 600) => {
  g.fillStyle = c;
  g.font = `${w} ${size}px "Sofia Sans", sans-serif`;
  g.textAlign = a;
  g.fillText(t, x, y);
};
const { Test } = Models,
  n = (x) => Math.round(x).toLocaleString('en-US'),
  pt = (v) => `${v >= 0 ? '+' : '\u2212'}${Math.abs(v * 100).toFixed(1)}`;
const plan = (s) => s.job === 'plan',
  done = (s) => s.job === 'read';
Study({
  title: 'How long to run the test',
  look: 'planner',
  width: 1300,
  height: 760,
  lede: 'Small changes need a lot of people to see. Set the end date before the test starts, because stopping early on a good day is how teams ship things that do nothing.',
  controls: [
    {
      key: 'job',
      label: 'I want to',
      options: [
        ['plan', 'Plan a test'],
        ['read', 'Read a finished test'],
      ],
      value: 'plan',
      redo: true,
    },
    { key: 'rate', label: 'Rate today', min: 1, max: 60, value: 8, show: (v) => `${v}%`, when: plan },
    {
      key: 'lift',
      label: 'Smallest change worth finding',
      min: 2,
      max: 50,
      value: 10,
      show: (v) => `${v}% better`,
      when: plan,
    },
    {
      key: 'day',
      label: 'People a day, both groups together',
      type: 'number',
      min: 1,
      max: 1e8,
      value: 3000,
      when: plan,
    },
    {
      key: 'n1',
      label: 'People who saw the old version',
      type: 'number',
      min: 1,
      max: 1e9,
      value: 18900,
      when: done,
    },
    { key: 'x1', label: 'How many of them acted', type: 'number', min: 0, max: 1e9, value: 1512, when: done },
    {
      key: 'n2',
      label: 'People who saw the new version',
      type: 'number',
      min: 1,
      max: 1e9,
      value: 18860,
      when: done,
    },
    { key: 'x2', label: 'How many of them acted', type: 'number', min: 0, max: 1e9, value: 1671, when: done },
  ],
  scenes: [
    { name: 'Checkout page', set: { job: 'plan', rate: 60, lift: 3, day: 2000 } },
    { name: 'Signup button', set: { job: 'plan', rate: 8, lift: 10, day: 3000 } },
    { name: 'Small site', set: { job: 'plan', rate: 4, lift: 20, day: 250 } },
  ],
  model(s) {
    if (s.job === 'read') {
      const ok = s.x1 <= s.n1 && s.x2 <= s.n2;
      return { ok, ...(ok ? Test.read(s.n1, s.x1, s.n2, s.x2) : {}) };
    }
    const p = s.rate / 100,
      max = Math.min(0.99 / p - 1, s.lift / 100),
      days = Test.days(p, max, s.day);
    return {
      people: Test.group(p, p * (1 + max)),
      days,
      weeks: Math.max(1, Math.ceil(days / 7)),
      two: Test.smallest(p, s.day, 14),
      curve: Array.from({ length: 56 }, (_, i) => Test.smallest(p, s.day, i + 1)),
    };
  },
  headline(s, r) {
    if (s.job === 'read')
      return !r.ok
        ? 'More people acted than saw it. Check the counts.'
        : r.value < 0.05
          ? `The new version is ${r.d > 0 ? 'better' : 'worse'} by ${Math.abs(r.d * 100).toFixed(1)} points`
          : 'This test did not settle it';
    return r.days > 365
      ? 'This test would take more than a year'
      : `Run it for ${r.weeks} full ${r.weeks === 1 ? 'week' : 'weeks'}, then look once`;
  },
  facts(s, r) {
    if (s.job === 'read')
      return r.ok
        ? [
            ['Old version', `${(r.p * 100).toFixed(2)}%`],
            ['New version', `${(r.q * 100).toFixed(2)}%`],
            ['Likely range of the change', `${pt(r.low)} to ${pt(r.high)} points`],
            [
              'Chance of a gap this big with no real change',
              r.value < 0.001 ? 'under 0.1%' : `${(r.value * 100).toFixed(1)}%`,
            ],
          ]
        : [];
    return [
      ['Days needed', r.days > 3650 ? 'More than ten years' : n(r.days)],
      ['People in each group', n(r.people)],
      ['What two weeks can show', `${(r.two * 100).toFixed(1)}% better or more`],
      ['Rate it would move to', `${(s.rate * (1 + s.lift / 100)).toFixed(1)}%`],
    ];
  },
  buttons: [
    {
      text: 'Copy the test plan',
      run(s, r, page) {
        page.copy(
          s.job === 'read'
            ? `Result: ${(r.p * 100).toFixed(2)}% to ${(r.q * 100).toFixed(2)}%. Likely range of the change: ${pt(r.low)} to ${pt(r.high)} points (95%).`
            : `Test plan\nRate today: ${s.rate}%\nSmallest change worth finding: ${s.lift}% better\nPeople in each group: ${n(r.people)}\nRun for ${r.weeks} full weeks. Read the result once, at the end.`,
        );
      },
    },
  ],
  draw(g, w, h, s, r) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    if (s.job === 'read') {
      if (!r.ok) return;
      const m = Math.max(Math.abs(r.low), Math.abs(r.high), 0.005) * 1.25,
        X = (v) => w / 2 + (v / m) * (w / 2 - 80);
      g.fillStyle = '#f5ecc2';
      g.fillRect(80, 120, w / 2 - 80, 440);
      g.fillStyle = '#dbe9ed';
      g.fillRect(w / 2, 120, w / 2 - 80, 440);
      txt(g, 'New version is worse', 100, 100, 30);
      txt(g, 'New version is better', w - 100, 100, 30, 'right');
      g.fillStyle = '#253122';
      g.fillRect(w / 2 - 2, 120, 4, 440);
      g.fillStyle = r.value < 0.05 ? (r.d > 0 ? '#437742' : '#f48067') : '#8b9484';
      g.fillRect(X(r.low), 300, X(r.high) - X(r.low), 76);
      g.fillStyle = '#253122';
      g.fillRect(X(r.d) - 5, 270, 10, 136);
      txt(g, `${pt(r.d)} points`, X(r.d), 246, 46, 'center', '#253122', 700);
      txt(g, pt(r.low), X(r.low), 424, 28, 'center');
      txt(g, pt(r.high), X(r.high), 424, 28, 'center');
      txt(
        g,
        r.value < 0.05
          ? 'The bar clears the middle line, so the direction is clear.'
          : 'The bar crosses the middle line, so either version could be better.',
        w / 2,
        650,
        32,
        'center',
      );
      return;
    }
    // A wall planner: eight weeks, with the test marked off in coral.
    const L = 44,
      cw = 72,
      rh = 72,
      T = 112,
      shown = 8,
      start = new Date();
    start.setDate(start.getDate() + ((8 - start.getDay()) % 7 || 7));
    g.fillStyle = '#f48067';
    g.fillRect(0, 0, L * 2 + cw * 7, 66);
    txt(
      g,
      `Start ${start.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`,
      L,
      44,
      28,
      'left',
      '#253122',
      700,
    );
    'MTWTFSS'.split('').forEach((d, i) => txt(g, d, L + i * cw + cw / 2, 100, 24, 'center', '#55604f'));
    for (let i = 0; i < shown * 7; i++) {
      const x = L + (i % 7) * cw,
        y = T + Math.floor(i / 7) * rh,
        d = new Date(start);
      d.setDate(d.getDate() + i);
      const on = i < r.weeks * 7;
      g.fillStyle = on ? '#f5ecc2' : '#edefe8';
      g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      txt(g, d.getDate(), x + 11, y + 29, 23, 'left', on ? '#253122' : '#8b9484');
      if (on && i < r.weeks * 7 - 1) {
        g.strokeStyle = '#f48067';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x + 24, y + cw - 14);
        g.lineTo(x + cw - 12, y + 34);
        g.stroke();
      }
      if (i === r.weeks * 7 - 1) {
        g.strokeStyle = '#f48067';
        g.lineWidth = 6;
        g.beginPath();
        g.ellipse(x + cw / 2, y + rh / 2, 40, 33, -0.2, 0.3, 6.7);
        g.stroke();
      }
    }
    if (r.weeks > 7) txt(g, `${r.weeks} weeks in all`, L, T + shown * rh + 34, 26, 'left', '#f48067', 700);
    const x0 = 690,
      x1 = w - 62,
      y0 = 90,
      y1 = h - 90,
      top = Math.min(1, Math.max(r.curve[3], (s.lift / 100) * 1.4)),
      X = (d) => x0 + (d / 56) * (x1 - x0),
      Y = (v) => y1 - (Math.min(v, top) / top) * (y1 - y0);
    g.fillStyle = '#fbf7e4';
    g.beginPath();
    g.moveTo(X(1), Y(r.curve[0]));
    r.curve.forEach((v, i) => g.lineTo(X(i + 1), Y(v)));
    g.lineTo(X(56), y0);
    g.lineTo(X(1), y0);
    g.fill();
    g.strokeStyle = '#253122';
    g.lineWidth = 6;
    g.beginPath();
    r.curve.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(i + 1), Y(v)));
    g.stroke();
    for (let d = 14; d <= 56; d += 14) txt(g, `${d / 7} weeks`, X(d), y1 + 40, 23, 'center', '#55604f');
    const gap = [0.5, 1, 2, 5, 10, 20, 25].find((v) => (top * 100) / v <= 5) || 50;
    for (let v = 0; v <= top * 100; v += gap)
      txt(g, `${v}%`, x0 - 14, Y(v / 100) + 8, 23, 'right', '#55604f');
    if (r.days <= 56) {
      g.fillStyle = '#f48067';
      g.beginPath();
      g.arc(X(r.days), Y(s.lift / 100), 15, 0, 7);
      g.fill();
    }
    txt(g, 'Changes you would notice', x1 - 14, y0 + 40, 25, 'right');
    txt(g, 'Changes you would miss', x0 + 18, y1 - 20, 25);
  },
  caption:
    'Left, the days to run. Right, the smallest change each test length can reliably show, with your plan in coral.',
  note: 'For two groups of equal size, a two-sided test at the 5% level and an 80% chance of finding a real change of this size. The calendar rounds up to full weeks, because weekends and weekdays differ. Reading a result uses the normal approximation, which needs at least a few dozen people acting in each group.',
});
