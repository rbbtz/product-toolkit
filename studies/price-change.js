const txt = (g, t, x, y, size = 24, a = 'left', c = '#1a1a1a', w = 600) => {
  g.fillStyle = c;
  g.font = `${w} ${size}px "Bricolage Grotesque", sans-serif`;
  g.textAlign = a;
  g.fillText(t, x, y);
};
const { Price } = Models,
  m = (x) => `${x < 0 ? '\u2212' : ''}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`,
  cash = (v) => (v % 1 ? `$${v.toFixed(2)}` : `$${v}`);
Study({
  title: 'How many can leave?',
  look: 'tag',
  width: 1300,
  height: 760,
  lede: 'The question about raising a price is usually whether customers will leave. The better one is how many can leave before it was a mistake.',
  controls: [
    { key: 'price', label: 'Monthly price today ($)', type: 'number', min: 1, max: 1e6, value: 40 },
    {
      key: 'cost',
      label: 'Monthly cost to serve one customer ($)',
      type: 'number',
      min: 0,
      max: 1e6,
      value: 12,
    },
    { key: 'customers', label: 'Customers', type: 'number', min: 1, max: 1e8, value: 2500 },
    {
      key: 'change',
      label: 'Price change',
      min: -40,
      max: 60,
      value: 15,
      show: (v) => `${v > 0 ? '+' : ''}${v}%`,
    },
    { key: 'leave', label: 'I expect this many to leave', min: 0, max: 60, value: 8, show: (v) => `${v}%` },
  ],
  scenes: [
    { name: 'Small raise', set: { change: 5, leave: 2 } },
    { name: 'Bold raise', set: { change: 40, leave: 20 } },
    { name: 'Discount', set: { change: -20, leave: 0 } },
  ],
  model(s) {
    const at = (c, l) => Price.profit(s.price, s.cost, c, l, s.customers);
    return {
      at,
      limit: Price.limit(s.price, s.cost, s.change / 100),
      now: at(0, 0),
      next: at(s.change / 100, s.leave / 100),
    };
  },
  headline: (s, r) =>
    s.price <= s.cost
      ? "Today's price does not cover the cost"
      : r.limit === null
        ? 'At this price, every customer loses money'
        : s.change === 0
          ? 'Move the slider to change the price'
          : r.limit > 0
            ? `Up to ${(r.limit * 100).toFixed(1)}% can leave before profit falls`
            : `You need ${(-r.limit * 100).toFixed(0)}% more customers to break even`,
  facts: (s, r) => [
    ['New price', cash(Math.round(s.price * (1 + s.change / 100) * 100) / 100)],
    ['Monthly profit today', m(r.now)],
    [`If ${s.leave}% leave`, m(r.next)],
    ['Difference over a year', `${r.next - r.now >= 0 ? '+' : ''}${m((r.next - r.now) * 12)}`],
  ],
  more(s, r, el) {
    const t = el('table', {});
    t.append(
      el(
        'tr',
        {},
        ...['Price change', 'New price', 'Can lose', 'Customers', 'Profit if nobody leaves'].map((x) =>
          el('th', { text: x }),
        ),
      ),
    );
    for (const c of [5, 10, 15, 20, 30, 40]) {
      const l = Price.limit(s.price, s.cost, c / 100);
      if (s.price <= s.cost || l === null) continue;
      t.append(
        el(
          'tr',
          {},
          ...[
            `+${c}%`,
            cash(Math.round(s.price * (1 + c / 100) * 100) / 100),
            `${(l * 100).toFixed(1)}%`,
            Math.floor(l * s.customers).toLocaleString('en-US'),
            m(r.at(c / 100, 0)),
          ].map((x) => el('td', { text: x })),
        ),
      );
    }
    return [el('h2', { text: 'Other raises, side by side' }), t];
  },
  draw(g, w, h, s, r) {
    g.fillStyle = '#ffd400';
    g.fillRect(0, 0, w, h);
    const next = s.price * (1 + s.change / 100);
    // The tag
    g.save();
    g.translate(270, 380);
    g.rotate(-0.07);
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(-130, -300);
    g.lineTo(130, -300);
    g.lineTo(215, -205);
    g.lineTo(215, 280);
    g.lineTo(-215, 280);
    g.lineTo(-215, -205);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd400';
    g.beginPath();
    g.arc(0, -228, 26, 0, 7);
    g.fill();
    if (s.change) {
      txt(g, cash(s.price), 0, -70, 74, 'center', '#6d6d6d', 700);
      g.strokeStyle = '#d1002c';
      g.lineWidth = 10;
      const tw = g.measureText(cash(s.price)).width;
      g.beginPath();
      g.moveTo(-tw / 2 - 16, -82);
      g.lineTo(tw / 2 + 16, -108);
      g.stroke();
    }
    const label = cash(Math.round(next * 100) / 100);
    txt(g, label, 0, 90, label.length > 6 ? 100 : 136, 'center', s.change ? '#d1002c' : '#1a1a1a', 800);
    txt(g, 'a month', 0, 150, 36, 'center');
    g.restore();
    // One hundred customers. Those past the limit cost you money.
    const X = 580,
      c = 66,
      gone = Math.round(s.leave),
      lim = r.limit === null ? 0 : Math.max(0, Math.floor(r.limit * 100));
    txt(g, 'Out of every 100 customers', X, 52, 32, 'left', '#1a1a1a', 700);
    for (let i = 0; i < 100; i++) {
      const x = X + (i % 10) * c + 24,
        y = 84 + Math.floor(i / 10) * 58 + 20,
        left = i >= 100 - gone,
        bad = left && 100 - i > lim && s.change > 0;
      g.globalAlpha = 1;
      g.fillStyle = left ? '#ffd400' : '#1a1a1a';
      g.strokeStyle = bad ? '#d1002c' : '#1a1a1a';
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(x, y - 9, 9, 0, 7);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(x, y + 22, 17, Math.PI, 0);
      g.closePath();
      g.fill();
      g.stroke();
    }
    txt(
      g,
      s.change > 0
        ? gone <= lim
          ? `${gone} leave. You could lose ${lim}.`
          : `${gone} leave, and you could only lose ${lim}.`
        : `${gone} leave.`,
      X,
      720,
      36,
      'left',
      s.change > 0 && gone > lim ? '#b00025' : '#1a1a1a',
      700,
    );
  },
  caption:
    'Outlined figures are the customers you expect to leave. Red ones are past the point where the raise pays for itself.',
  note: 'This looks at one month and assumes the cost per customer stays the same. It leaves out customers who move to a cheaper plan and the effect on new sales. Compare the limit with how many left after past price changes.',
});
