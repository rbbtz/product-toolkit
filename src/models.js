/* The five calculations behind the tools. Pure functions. */
((root) => {
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Standard normal curve: share below z (Abramowitz and Stegun 26.2.17) and its inverse by bisection.
  function below(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z)),
      p =
        (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) *
        t *
        (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z > 0 ? 1 - p : p;
  }
  function cut(share) {
    let a = -8,
      b = 8;
    for (let i = 0; i < 60; i++) {
      const m = (a + b) / 2;
      if (below(m) < share) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }

  // People needed in each group to notice a change from rate p to rate q, two-sided at 5%, with 80% power.
  const group = (p, q, power = 0.8) => {
    const m = (p + q) / 2;
    return Math.ceil(
      (cut(0.975) * Math.sqrt(2 * m * (1 - m)) + cut(power) * Math.sqrt(p * (1 - p) + q * (1 - q))) ** 2 /
        (p - q) ** 2,
    );
  };
  const Test = {
    group,
    days: (p, lift, perDay) => Math.ceil((2 * group(p, p * (1 + lift))) / perDay),
    smallest(p, perDay, days) {
      let a = 0.001,
        b = Math.min(5, 0.99 / p - 1);
      for (let i = 0; i < 50; i++) {
        const m = (a + b) / 2;
        if (Test.days(p, m, perDay) > days) a = m;
        else b = m;
      }
      return b;
    },
  };

  // Reads a finished test: the difference, a 95% range for it, and the two-sided p-value (two proportions, normal approximation).
  Test.read = (n1, x1, n2, x2) => {
    const p = x1 / n1,
      q = x2 / n2,
      d = q - p,
      se = Math.sqrt((p * (1 - p)) / n1 + (q * (1 - q)) / n2),
      m = (x1 + x2) / (n1 + n2),
      s0 = Math.sqrt(m * (1 - m) * (1 / n1 + 1 / n2)),
      z = s0 ? d / s0 : 0;
    return { p, q, d, low: d - 1.95996 * se, high: d + 1.95996 * se, value: 2 * (1 - below(Math.abs(z))) };
  };

  // Draw past weeks at random until the work is done, many times over.
  const Ship = {
    run({ left, history, grow = 0, runs = 5000 }) {
      const r = random(8),
        weeks = [],
        base = history.filter((x) => x >= 0);
      if (!base.some((x) => x > 0)) return null;
      for (let k = 0; k < runs; k++) {
        let todo = left,
          w = 0;
        while (todo > 0 && w < 260) {
          todo += grow - base[Math.floor(r() * base.length)];
          w++;
        }
        weeks.push(w);
      }
      weeks.sort((a, b) => a - b);
      return { weeks, at: (s) => weeks[Math.min(runs - 1, Math.floor(s * runs))] };
    },
  };

  // The work left at the end of each week, as a range: the cone on the page.
  Ship.cone = ({ left, history, grow = 0, weeks = 30, runs = 1500 }) => {
    const r = random(8),
      base = history.filter((x) => x >= 0),
      cols = Array.from({ length: weeks + 1 }, () => []);
    for (let k = 0; k < runs; k++) {
      let todo = left;
      cols[0].push(todo);
      for (let w = 1; w <= weeks; w++) {
        if (todo > 0) todo = Math.max(0, todo + grow - base[Math.floor(r() * base.length)]);
        cols[w].push(todo);
      }
    }
    return cols.map((c) => {
      c.sort((a, b) => a - b);
      const at = (s) => c[Math.min(runs - 1, Math.floor(s * runs))];
      return { low: at(0.075), half: at(0.5), high: at(0.925), good: at(0.25), bad: at(0.75) };
    });
  };
  Ship.chance = (weeks, by) => weeks.filter((w) => w <= by).length / weeks.length;
  // The most work that still has an 85 in 100 chance of being done by a deadline.
  Ship.fits = (by, o) => {
    let a = 0,
      b = o.left;
    while (a < b) {
      const m = Math.ceil((a + b) / 2),
        r = Ship.run({ ...o, left: m, runs: 2000 });
      if (Ship.chance(r.weeks, by) >= 0.85) a = m;
      else b = m - 1;
    }
    return a;
  };

  // The share of customers who can leave after a price change before profit falls.
  const Price = {
    limit: (price, cost, change) => {
      const now = price - cost,
        next = price * (1 + change) - cost;
      return next <= 0 ? null : 1 - now / next;
    },
    profit: (price, cost, change, leave, customers) =>
      (price * (1 + change) - cost) * customers * (1 - leave),
  };

  // Overall retention is an average weighted by who signed up, so a change in the mix can move it by itself.
  const Mix = {
    overall: (rows, when) => {
      const t = rows.reduce((n, r) => n + r[`people${when}`], 0);
      return t ? rows.reduce((n, r) => n + r[`people${when}`] * r[`rate${when}`], 0) / t / 100 : 0;
    },
    split(rows) {
      const a = Mix.overall(rows, 1),
        b = Mix.overall(rows, 2),
        n = rows.reduce((s, r) => s + r.people1, 0);
      const steady = n ? rows.reduce((s, r) => s + r.people1 * r.rate2, 0) / n / 100 : 0;
      return { a, b, behavior: steady - a, mix: b - steady };
    },
  };

  // Erlang C: the chance a customer waits, given calls per hour, minutes each and people answering.
  const Queue = {
    wait(calls, minutes, people) {
      const load = (calls * minutes) / 60;
      if (people <= load) return null;
      let term = 1,
        sum = 1;
      for (let k = 1; k < people; k++) {
        term *= load / k;
        sum += term;
      }
      const last = ((term * load) / people) * (people / (people - load)),
        p = last / (sum + last);
      return { waits: p, average: (p * minutes) / (people - load), busy: load / people };
    },
    need(calls, minutes, goal) {
      let n = Math.floor((calls * minutes) / 60) + 1;
      while (Queue.wait(calls, minutes, n).average > goal) n++;
      return n;
    },
  };
  // People needed for each hour of a day, when the busiest hour is `calls` and the rest follow a shape from 0 to 1.
  Queue.day = (calls, minutes, goal, shape) =>
    shape.map((f) => {
      const c = calls * f;
      return { calls: Math.round(c), people: c < 0.5 ? 0 : Queue.need(c, minutes, goal) };
    });
  // One simulated hour: when each person arrives, starts and leaves, and at which desk.
  Queue.hour = (calls, minutes, people, seed = 5) => {
    const r = random(seed),
      free = new Array(people).fill(0),
      out = [];
    for (let t = (-Math.log(1 - r()) * 60) / calls; t < 60; t += (-Math.log(1 - r()) * 60) / calls) {
      const d = free.indexOf(Math.min(...free)),
        begin = Math.max(t, free[d]),
        end = begin - Math.log(1 - r()) * minutes;
      free[d] = end;
      out.push({ t, begin, end, d });
    }
    return out;
  };
  const api = { random, below, cut, Test, Ship, Price, Mix, Queue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Models = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
