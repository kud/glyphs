// Regenerates the README screenshots of the catalogue from the built demo.
// Run through `npm run demo:screenshots`, which builds demo/dist first.
//
// playwright-core ships no browser: it drives an installed Chrome, found at
// CHROME_PATH or else through Playwright's "chrome" channel.
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"
import { preview } from "vite"

const root = fileURLToPath(new URL("..", import.meta.url))

// Viewport only, at 2x: the PNG is the viewport times the scale factor.
// Reduced motion stops the running-state spinner, so a rerun is byte-stable.
const shots = [
  { file: "assets/demo-1280.png", viewport: { width: 1280, height: 1700 } },
  {
    file: "assets/demo-400.png",
    viewport: { width: 400, height: 1500 },
    mobile: true,
  },
]

const server = await preview({
  configFile: `${root}vite.demo.config.ts`,
  preview: { port: 4173, strictPort: true, open: false },
})
const url = `${server.resolvedUrls.local[0]}`

const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(
  executablePath ? { executablePath } : { channel: "chrome" },
)

try {
  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: shot.viewport,
      deviceScaleFactor: 2,
      colorScheme: "light",
      reducedMotion: "reduce",
      isMobile: Boolean(shot.mobile),
      hasTouch: Boolean(shot.mobile),
    })
    const page = await context.newPage()
    const errors = []
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text())
    })
    page.on("pageerror", (error) => errors.push(String(error)))

    await page.goto(url, { waitUntil: "networkidle" })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${root}${shot.file}` })
    await context.close()

    if (errors.length) {
      throw new Error(`${shot.file}: console errors\n${errors.join("\n")}`)
    }
    console.log(`wrote ${shot.file}`)
  }
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
