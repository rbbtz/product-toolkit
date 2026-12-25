const txt = (g, t, x, y, size = 24, a = 'left', c = '#253122', w = 600) => {
  g.fillStyle = c;
  g.font = `${w} ${size}px "Sofia Sans", sans-serif`;
  g.textAlign = a;
  g.fillText(t, x, y);
};
const { Queue } = Models,
  t = (m) => (m < 1 ? `${Math.round(m * 60)} seconds` : m < 60 ? `${m.toFixed(1)} minutes` : 'over an hour');
const SHAPES = {
    office: ['Office hours', [0.35, 0.75, 1, 0.95, 0.7, 0.8, 0.9, 0.75, 0.45]],
    morning: ['Morning rush', [0.8, 1, 0.9, 0.6, 0.45, 0.4, 0.4, 0.35, 0.25]],
    evening: ['Evening rush', [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 0.9]],
    flat: ['Steady', Array(9).fill(1)],
  },
  hour = (i) => `${((i + 8) % 12) + 1} ${i < 3 ? 'a.m.' : 'p.m.'}`;
const SKIN = ['#8d5a3b', '#c98f6b', '#5b3a29', '#e0ae8c', '#a86f4c'],
  TOPC = ['#f48067', '#437742', '#f5ecc2', '#a5c8d1', '#253122'];
const person = (g, x, y, k, z = 1) => {
  g.fillStyle = TOPC[k % 5];
  g.beginPath();
  g.arc(x, y + 34 * z, 21 * z, Math.PI, 0);
  g.fill();
  g.fillRect(x - 21 * z, y + 33 * z, 42 * z, 20 * z);
  g.fillStyle = SKIN[(k * 3) % 5];
  g.beginPath();
  g.arc(x, y, 14 * z, 0, 7);
  g.fill();
};
let sim = [];
Study({
  title: 'One more person on the desk',
  look: 'line',
  width: 1300,
  height: 760,
  lede: 'Support looks fine until it suddenly does not. Waits do not grow in a straight line, so the last person you cut is the one customers notice.',
  controls: [
    { key: 'calls', label: 'Calls or chats in the busiest hour', min: 5, max: 200, value: 60 },
    { key: 'minutes', label: 'Minutes to help each one', min: 1, max: 30, value: 8, show: (v) => `${v} min` },
    { key: 'people', label: 'People answering', min: 1, max: 60, value: 9 },
    {
      key: 'goal',
      label: 'Longest average wait you accept',
      min: 0.5,
      max: 10,
      step: 0.5,
      value: 1,
      show: (v) => `${v} min`,
    },
    {
      key: 'shape',
      label: 'Shape of the day',
      options: Object.entries(SHAPES).map(([k, v]) => [k, v[0]]),
      value: 'office',
    },
  ],
  scenes: [
    { name: 'One fewer', set: { people: 8 } },
    { name: 'Two more', set: { people: 11 } },
    { name: 'Faster answers', set: { minutes: 6 } },
  ],
  model: (s) => ({
    now: Queue.wait(s.calls, s.minutes, s.people),
    next: Queue.wait(s.calls, s.minutes, s.people + 1),
    need: Queue.need(s.calls, s.minutes, s.goal),
    load: (s.calls * s.minutes) / 60,
    day: Queue.day(s.calls, s.minutes, s.goal, SHAPES[s.shape][1]),
  }),
  headline: (s, r) =>
    !r.now
      ? `${s.people} ${s.people === 1 ? 'person' : 'people'} cannot keep up, so the line never stops growing`
      : r.now.average <= s.goal
        ? `An average wait of ${t(r.now.average)}, within your limit`
        : `One more person cuts the average wait from ${t(r.now.average).endsWith('minutes') && t(r.next.average).endsWith('minutes') ? t(r.now.average).replace(' minutes', '') : t(r.now.average)} to ${t(r.next.average)}`,
  facts: (s, r) => [
    ['People needed for your limit', r.need],
    ['Callers who wait at all', r.now ? `${Math.round(r.now.waits * 100)}%` : 'Everyone'],
    ['Time each person is busy', r.now ? `${Math.round(r.now.busy * 100)}%` : '100%'],
    ['People waiting at any moment', r.now ? ((r.now.average * s.calls) / 60).toFixed(1) : 'More every hour'],
  ],
  buttons: [
    {
      text: 'Download the schedule (CSV)',
      run(_s, r, page) {
        page.save(
          'support-schedule.csv',
          'text/csv',
          [
            'Hour,Expected calls,People needed',
            ...r.day.map((d, i) => `${hour(i)},${d.calls},${d.people}`),
          ].join('\r\n'),
        );
      },
    },
  ],
  anim: {
    label: 'Open the desk for an hour',
    ms: 11000,
    begin(s) {
      sim = Queue.hour(s.calls, s.minutes, s.people, Math.floor(Math.random() * 1e6));
    },
    draw(g, w, h, s, _r, p) {
      const now = p * 60;
      scene(
        g,
        w,
        h,
        s,
        sim.filter((c) => c.t <= now && c.begin > now).length,
        new Set(sim.filter((c) => c.begin <= now && c.end > now).map((c) => c.d)),
        `${Math.floor(now)} minutes in`,
      );
    },
  },
  more(_s, r, el) {
    const tb = el('table', {});
    tb.append(
      el('tr', {}, ...['Hour', ...r.day.map((_, i) => hour(i))].map((x) => el('th', { text: x }))),
      el('tr', {}, ...['Calls', ...r.day.map((d) => d.calls)].map((x) => el('td', { text: x }))),
      el('tr', {}, ...['People needed', ...r.day.map((d) => d.people)].map((x) => el('td', { text: x }))),
    );
    return [
      el('h2', { text: `A day on the desk takes ${r.day.reduce((n, d) => n + d.people, 0)} hours of work` }),
      tb,
    ];
  },
  draw(g, w, h, s, r) {
    scene(
      g,
      w,
      h,
      s,
      r.now ? Math.round((r.now.average * s.calls) / 60) : 30,
      new Set(Array.from({ length: Math.min(s.people, Math.round(r.load)) }, (_, i) => i)),
      r.now ? 'A typical moment' : 'And the line keeps growing',
    );
  },
  caption:
    'Desks along the top, and the line below. Gray desks are free. The chart shows the average wait for each team size, with yours in coral.',
  note: 'Uses the Erlang C formula, the standard for staffing call centers. It assumes calls arrive at random, nobody hangs up and one person helps one customer at a time. Teams that handle several chats at once need fewer people. The animation is one random hour, so it will not match the average.',
});
function scene(g, w, h, s, waiting, busy, label) {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const per = Math.min(s.people, 20),
    dw = Math.min(92, (w - 60) / per),
    rows = Math.ceil(s.people / per),
    z = Math.min(1, dw / 78) * (rows > 1 ? 0.8 : 1);
  for (let i = 0; i < s.people; i++) {
    const x = 30 + (i % per) * dw + dw / 2,
      y = 34 + Math.floor(i / per) * 104 * z;
    g.globalAlpha = 1;
    person(g, x, y, i + 2, z);
    g.fillStyle = busy.has(i) ? '#f48067' : '#c9cfc4';
    g.fillRect(x - dw * 0.42, y + 44 * z, dw * 0.84, 18 * z);
    if (busy.has(i)) {
      g.fillStyle = '#253122';
      g.beginPath();
      g.arc(x + 15 * z, y - 2, 5 * z, 0, 7);
      g.fill();
    }
  }
  const top = 34 + rows * 104 * z + 40,
    show = Math.min(waiting, 44);
  txt(g, `${label}: ${waiting} waiting`, 34, top + 4, 31, 'left', '#253122', 700);
  for (let i = 0; i < show; i++) person(g, 52 + (i % 22) * 56, top + 46 + Math.floor(i / 22) * 74, i, 0.92);
  const first = Math.floor((s.calls * s.minutes) / 60) + 1,
    list = Array.from({ length: 10 }, (_, i) => first + i),
    W = list.map((k) => Queue.wait(s.calls, s.minutes, k).average),
    max = Math.max(s.goal * 1.6, W[0]),
    H = Math.max(h - 470, 190),
    base = h - 54,
    bw = (w - 60) / 10;
  list.forEach((k, i) => {
    const y = Math.max(4, (W[i] / max) * (H - 30)),
      x = 30 + i * bw;
    g.fillStyle = k === s.people ? '#f48067' : W[i] <= s.goal ? '#8b9484' : '#edefe8';
    g.fillRect(x + 8, base - y, bw - 16, y);
    txt(g, `${k}`, x + bw / 2, h - 18, 25, 'center');
    txt(
      g,
      W[i] < 1 ? `${Math.round(W[i] * 60)} s` : W[i] < 60 ? `${W[i].toFixed(1)} min` : '1 hr +',
      x + bw / 2,
      base - y - 11,
      23,
      'center',
    );
  });
}
