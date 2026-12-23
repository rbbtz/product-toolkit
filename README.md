# Product Toolkit

**Five decisions, worked out before the meeting.**

[Open the live page](https://rbbtz.github.io/product-toolkit/)

[![Test](https://github.com/rbbtz/product-toolkit/actions/workflows/test.yml/badge.svg)](https://github.com/rbbtz/product-toolkit/actions/workflows/test.yml)

![Five tools: a wall planner, a storm forecast, a price tag, water tanks and a waiting line](docs/screenshot.png)

Small calculators for questions that come up in product work. The headline is the answer, and it changes as you move the inputs. Sample numbers are invented. Nothing you type leaves your browser.

## The tools

| Tool | Decision it helps with | Sample answer |
|---|---|---|
| [How long to run the test](https://rbbtz.github.io/product-toolkit/studies/test-length.html) | When can we read the A/B test? | 13 days to find a 10% improvement on an 8% rate |
| [When will it ship?](https://rbbtz.github.io/product-toolkit/studies/ship-date.html) | What date can we promise? | 14 weeks for 85 in 100 odds, against 12 for even odds |
| [How many can leave?](https://rbbtz.github.io/product-toolkit/studies/price-change.html) | Is a price rise worth the risk? | Up to 17.6% of customers can leave before profit falls |
| [Retention fell, but did anyone change?](https://rbbtz.github.io/product-toolkit/studies/retention-mix.html) | Is the product worse or is the audience different? | Every group improved and the total still fell 10.1 points |
| [One more person on the desk](https://rbbtz.github.io/product-toolkit/studies/support-staffing.html) | How many support people do we need? | A tenth person cuts the wait from 5.2 minutes to 1.6 |

## Who it is for

A product manager who needs a defensible answer today and does not have an analyst free.

## How the design works

Each tool borrows an object that already explains the idea:

- **Test length** is a wall planner with the end date circled
- **Ship date** is a storm forecast, with a cone that widens
- **Price change** is a price tag beside one hundred customers
- **Retention** is two water tanks
- **Support staffing** is a row of desks and the line in front of them

Each one also has starting points, a tray for comparing results and a link that holds the settings. Four of them write a note to paste into a document. The support tool downloads a schedule for the day.

## What else they do

- The test tool reads a finished test and gives the likely range of the change
- The ship date tool says how much work to cut to hit a date
- The price tool compares six raises side by side
- The support tool plays out one random hour

## Decisions

- **The headline is a sentence.** It can be read aloud in a meeting.
- **One question per page.** A dashboard would make people hunt for the part they need.
- **Assumptions sit under the chart.** Each method has a condition that breaks it, and the reader should see it.

## Methods

- **Test length:** two-sided test at the 5% level with an 80% chance of finding a real change
- **Ship date:** 5,000 runs that redraw the team's own past weeks
- **Price:** break-even on contribution margin
- **Retention:** the change split into behavior and mix
- **Support:** Erlang C

The calculations are in [`src/models.js`](src/models.js) and have tests.

## Limits

- The price tool looks at one month and leaves out downgrades and new sales.
- The support tool assumes nobody hangs up and each person helps one customer at a time.
- Not tested with users yet. I would measure whether teams choose a test length before launch more often.

## Run it

Open `index.html` in a browser. There is nothing to install.

```
git clone https://github.com/rbbtz/product-toolkit
cd product-toolkit
npm test
```

## Quality checks

GitHub Actions runs these on every change:

| Check | Tool |
|---|---|
| Code style and common mistakes | [Biome](https://biomejs.dev) |
| Calculations | Node's built-in test runner |
| Every page in a real browser, at desktop and phone size | [Playwright](https://playwright.dev) |
| Accessibility rules, WCAG 2.1 AA | [axe](https://github.com/dequelabs/axe-core) |

```
npm install
npm run lint
npm test
npm run e2e
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. More of my work is on my GitHub page.

MIT license.
