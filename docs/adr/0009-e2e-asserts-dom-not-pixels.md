# End-to-end tests assert on page text and numbers, not pixels

Playwright flows A–F assert on DOM text and figures (e.g. "₹11,77,200.00") and save screenshots with `page.screenshot` for the README. Pixel comparison (`toHaveScreenshot`) is opt-in (`npm run e2e:visual`) and excluded from `npm test`, because baselines made on Windows fail on a reviewer's Mac, Linux or Docker run (fonts, anti-aliasing), and a red suite on a clean clone costs more than no visual check.
