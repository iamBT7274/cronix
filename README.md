# Cronix

A regex and cron playground that explains patterns and schedules in plain English.

**[Live demo:](https://cronix.rasalingamprathaparavinth.workers.dev)** add your link here after deploying

![Cronix screenshot](docs/screenshot.png)

## Features

**Regex tester**
- Live match highlighting with capture groups and positions
- `g`, `i`, `m` and `s` flags, plus a clickable cheat sheet
- Plain-English explanation of each token
- Test-case runner with PASS / FAIL results

**Cron playground**
- Next 10 run times in local time and UTC
- Plain-English schedule and field-by-field breakdown

**Both**
- Shareable links and presets saved in your browser
- No account, server or database

## Tech stack

React, TypeScript, Vite, Tailwind CSS v4, cron-parser v5, Vitest

## Run it locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev     # start the development server
npm test        # run the unit tests
npm run build   # create the production build in dist/
```

## Design decisions

- **Pure logic is separate from UI**, so it can be tested without a browser.
- **Regex matching runs in a Web Worker** and is stopped after 1 second, so a
  pattern with catastrophic backtracking cannot freeze the page.
- **URL parameters and localStorage instead of a database**, because nothing
  needs to be shared between accounts or devices.

## Known limitations

- JavaScript regex syntax only.
- Cron expressions use 5 fields; `L`, `W`, `#`, `?` and `H` are not supported.
- When both day fields are set, a run happens if either matches. Some systems
  behave differently when a field starts with `*`.
- Share links do not include test cases, or test text over 2,000 characters.
- Presets stay in one browser and are lost if site data is cleared.
