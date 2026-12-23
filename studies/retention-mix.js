const txt = (g, t, x, y, size = 24, a = 'left', c = '#10343a', w = 600) => {
  g.fillStyle = c;
  g.font = `${w} ${size}px "Rubik", sans-serif`;
  g.textAlign = a;
  g.fillText(t, x, y);
};
const { Mix } = Models,
  pc = (x) => `${(x * 100).toFixed(1)}%`,
  pts = (x) => `${x >= 0 ? '+' : '\u2212'}${Math.abs(x * 100).toFixed(1)} points`,
  COL = ['#0a7b83', '#f2a33a', '#e4572e', '#6a4c93', '#5b9f3b', '#d9628f'];
const SAMPLE = [
  { n: 'Invited by a friend', people1: 700, rate1: 62, people2: 520, rate2: 65 },
  { n: 'Search', people1: 900, rate1: 44, people2: 860, rate2: 46 },
  { n: 'Paid ads', people1: 400, rate1: 21, people2: 2100, rate2: 24 },
];
const num = (v, top) => Math.min(top, Math.max(0, Number(v) || 0));
Study({
  title: 'Retention fell, but did anyone change?',
  look: 'bucket',
  width: 1300,
  height: 700,
  lede: 'Every group can improve while the total gets worse. That happens when more of the new people come from the group that stays least.',
  controls: [],
  extra: () => ({ rows: JSON.parse(JSON.stringify(SAMPLE)) }),
  restore: (r) =>
    Array.isArray(r.rows) && r.rows.length
      ? {
          rows: r.rows.slice(0, 6).map((x) => ({
            n: String(x.n || '').slice(0, 40),
            people1: num(x.people1, 1e9),
            rate1: num(x.rate1, 100),
            people2: num(x.people2, 1e9),
            rate2: num(x.rate2, 100),
          })),
        }
      : {},
  scenes: [
    { name: 'More paid ads', set: { rows: SAMPLE } },
    {
      name: 'A real drop',
      set: { rows: SAMPLE.map((x) => ({ ...x, people2: x.people1, rate2: x.rate1 - 6 })) },
    },
    {
      name: 'Two groups',
      set: {
        rows: [
          { n: 'Phone', people1: 900, rate1: 30, people2: 1900, rate2: 32 },
          { n: 'Computer', people1: 1100, rate1: 55, people2: 800, rate2: 56 },
        ],
      },
    },
  ],
  model: (s) => ({ rows: s.rows, ...Mix.split(s.rows) }),
  headline(_s, r) {
    const t = r.b - r.a,
      up = r.rows.every((x) => x.rate2 > x.rate1),
      down = r.rows.every((x) => x.rate2 < x.rate1);
    if (Math.abs(t) < 0.0005) return 'Overall retention held steady';
    return t < 0 && up
      ? `Every group improved. The total still fell ${Math.abs(t * 100).toFixed(1)} points.`
      : t > 0 && down
        ? `Every group got worse. The total still rose ${(t * 100).toFixed(1)} points.`
        : `Retention ${t < 0 ? 'fell' : 'rose'} ${Math.abs(t * 100).toFixed(1)} points, mostly from ${Math.abs(r.mix) > Math.abs(r.behavior) ? 'who signed up' : 'how people behaved'}`;
  },
  facts: (_s, r) => [
    ['Last quarter', pc(r.a)],
    ['This quarter', pc(r.b)],
    ['From people behaving differently', pts(r.behavior)],
    ['From a different mix of signups', pts(r.mix)],
  ],
  buttons: [
    {
      text: 'Copy the explanation',
      run(_s, r, page) {
        page.copy(
          `Retention went from ${pc(r.a)} to ${pc(r.b)}.\n- ${pts(r.behavior)} came from people behaving differently\n- ${pts(r.mix)} came from a different mix of signups\n${r.rows.map((x) => `- ${x.n}: ${x.rate1}% to ${x.rate2}%, signups ${x.people1.toLocaleString('en-US')} to ${x.people2.toLocaleString('en-US')}`).join('\n')}`,
        );
      },
    },
  ],
  more(s, _r, el, update) {
    const old = document.querySelector('.more table');
    if (old && old.rowsOf === s.rows && old.size === s.rows.length)
      return [...document.querySelector('.more').children];
    const t = el('table', {});
    t.rowsOf = s.rows;
    t.size = s.rows.length;
    t.append(
      el(
        'tr',
        {},
        ...[
          'Group',
          'Signups last quarter',
          'Still active (%)',
          'Signups this quarter',
          'Still active (%)',
          '',
        ].map((x) => el('th', x ? { text: x } : { 'aria-label': 'Remove' })),
      ),
    );
    s.rows.forEach((x, i) =>
      t.append(
        el(
          'tr',
          {},
          ...['n', 'people1', 'rate1', 'people2', 'rate2'].map((k) => {
            const f = el('input', { type: k === 'n' ? 'text' : 'number', value: x[k] });
            f.setAttribute(
              'aria-label',
              `${k === 'n' ? 'Name' : k.startsWith('people') ? 'Signups' : 'Percent still active'}${k.endsWith('1') ? ' last quarter' : k.endsWith('2') ? ' this quarter' : ''}, group ${i + 1}`,
            );
            f.oninput = () => {
              x[k] = k === 'n' ? f.value.slice(0, 40) : num(f.value, k.startsWith('rate') ? 100 : 1e9);
              update();
            };
            return el('td', {}, f);
          }),
          el(
            'td',
            {},
            s.rows.length > 1
              ? el('button', {
                  type: 'button',
                  className: 'plain',
                  text: 'Remove',
                  onclick: () => {
                    s.rows = s.rows.filter((_, j) => j !== i);
                    update();
                  },
                })
              : null,
          ),
        ),
      ),
    );
    const add = el('button', {
      type: 'button',
      className: 'plain',
      text: 'Add a group',
      onclick: () => {
        if (s.rows.length < 6) {
          s.rows = [...s.rows, { n: 'New group', people1: 500, rate1: 40, people2: 500, rate2: 40 }];
          update();
        }
      },
    });
    return [el('h2', { text: 'Your groups' }), t, el('p', { className: 'buttons' }, add)];
  },
  draw(g, w, h, _s, r) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    const H = h - 230;
    [1, 2].forEach((q, k) => {
      const total = r.rows.reduce((n, x) => n + x[`people${q}`], 0) || 1,
        X0 = 60 + k * (w / 2),
        W = w / 2 - 120,
        y0 = 70;
      let x = X0;
      // Each quarter is a tank. Width is the share of signups, and water height is the share still active.
      r.rows.forEach((row, i) => {
        const bw = (row[`people${q}`] / total) * W,
          v = row[`rate${q}`],
          y = (v / 100) * H;
        g.fillStyle = '#eaf4f3';
        g.fillRect(x, y0, bw, H);
        g.fillStyle = COL[i];
        g.beginPath();
        g.moveTo(x, y0 + H);
        g.lineTo(x, y0 + H - y);
        for (let a = 0; a <= 20; a++) g.lineTo(x + (bw * a) / 20, y0 + H - y + Math.sin(a * 0.9 + i) * 3);
        g.lineTo(x + bw, y0 + H);
        g.fill();
        if (bw > 52) txt(g, `${v}%`, x + bw / 2, y0 + H - y - 16, 28, 'center', '#10343a', 700);
        g.strokeStyle = '#10343a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x + bw, y0);
        g.lineTo(x + bw, y0 + H);
        g.stroke();
        x += bw;
      });
      g.lineWidth = 7;
      g.strokeStyle = '#10343a';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(X0, y0 - 20);
      g.lineTo(X0, y0 + H);
      g.lineTo(X0 + W, y0 + H);
      g.lineTo(X0 + W, y0 - 20);
      g.stroke();
      const all = Mix.overall(r.rows, q),
        y = y0 + H - all * H;
      g.setLineDash([16, 10]);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(X0 - 24, y);
      g.lineTo(X0 + W + 24, y);
      g.stroke();
      g.setLineDash([]);
      txt(g, k ? 'This quarter' : 'Last quarter', X0, 34, 28, 'left', '#10343a', 700);
      txt(g, `Total ${pc(all)}`, X0 + W, 34, 28, 'right', '#10343a', 700);
    });
    let x = 60,
      y = h - 100;
    r.rows.forEach((row, i) => {
      g.font = '500 26px "Rubik", sans-serif';
      const tw = g.measureText(row.n).width + 76;
      if (x + tw > w - 40) {
        x = 60;
        y += 46;
      }
      g.fillStyle = COL[i];
      g.fillRect(x, y - 21, 26, 26);
      txt(g, row.n, x + 38, y, 26, 'left', '#10343a', 500);
      x += tw;
    });
  },
  caption:
    "Each tank is a quarter. A group's width is its share of signups, and the water shows how many stayed. The dashed line is the total.",
  note: "The change is split by holding last quarter's signup mix still, then letting it move. Statisticians call this pattern Simpson's paradox. The sample numbers are invented.",
});
