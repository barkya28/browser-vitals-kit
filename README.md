# Browser Vitals Kit

[![Browser tests](https://github.com/barkya28/browser-vitals-kit/actions/workflows/test.yml/badge.svg)](https://github.com/barkya28/browser-vitals-kit/actions/workflows/test.yml)

A zero-runtime-dependency TypeScript SDK for measuring visible and hidden time in a document. It separates time in the browser's back/forward cache from time in a background tab.

[SDK source](src/index.ts) · [Vue 3 example](examples/usePageTime.ts) · [Browser tests](test/demo.spec.ts)

![Live page time dashboard](https://raw.githubusercontent.com/barkya28/browser-vitals-kit/main/docs/demo.png)

## Try it

Use Node.js 22.12+ and npm.

```sh
git clone https://github.com/barkya28/browser-vitals-kit.git
cd browser-vitals-kit
npm ci
npm run demo
```

Open the printed URL. Switch tabs for five seconds and return. Hidden time should increase by about five seconds. Stop the monitor and check that both counters freeze. Visit `/examples/vue.html` for the Vue integration.

## Use the library

Run `npm run build` and `npm pack` in this repository, then install the resulting tarball in your app with `npm install /path/to/barkya28-browser-vitals-kit-0.1.0.tgz`. The package is ESM and includes TypeScript declarations.

```ts
import { watchPage } from "@barkya28/browser-vitals-kit";

const monitor = watchPage((state, reason) => {
  console.log(reason, state.phase, state.visibleMs);
});

// Read a fresh snapshot whenever the UI needs one.
console.log(monitor.snapshot());

// On component teardown:
monitor.stop();
```

Importing the package is safe during server rendering. Call `watchPage` on the client after mount. The [Vue composable](examples/usePageTime.ts) registers and cleans up listeners for each component instance.

## How it works

The observer receives a synchronous start notification and one immutable snapshot per transition. Each read uses the document's monotonic performance clock. The SDK installs three listeners and runs no polling loop. Only the demo uses animation frames.

| Event | Effect |
| --- | --- |
| visibilitychange | Accumulate the previous interval and begin the visible or hidden interval. |
| pagehide with persisted=true | Suspend both counters. |
| pageshow with persisted=true after suspension | Increment restores and resume from the current visibility state. |
| stop() or non-persisted pagehide | Detach listeners and freeze the totals. Repeated stops are safe. |

The SDK never collects identifiers, reads cookies, writes storage or sends requests. The application controls the observer. Visibility measures page state, not user attention. Browsers can discard a page without delivering a final event. Counters are per document and reset on reload. This library does not measure Core Web Vitals.

## Verification

```sh
npx playwright install chromium firefox
npm test
```

Deterministic tests use an injected window and clock to check interval accounting, duplicate events, observer failures and cleanup. Playwright runs the dashboard and Vue example in Chromium and Firefox. Tests dispatch synthetic lifecycle transitions to avoid relying on headless tab focus or browser cache admission. To exercise a real restore, navigate away and back in a cache-eligible browser and inspect the restore counter.

## License

MIT