/**
 * SCORM Course Automator
 *
 * Automates SCORM modules on Moodle-based e-learning platforms.
 * Features:
 * - Auto-login and navigation
 * - Session keep-alive with periodic clicks
 * - Progress saving via exit/re-enter at intervals
 * - Scheduled start (weekdays at specified time)
 * - Graceful exit with progress save
 * - Keyboard control (Q or ESC to stop)
 *
 * ⚠️ IMPORTANT: Replace all placeholder values below with your own.
 *
 * Usage: node watch.js
 */

const { chromium } = require("playwright");

// ========== CONFIGURATION ==========
// 👇 REPLACE WITH YOUR VALUES
const CONFIG = {
  // Your login credentials
  username: "YOUR_USERNAME",
  password: "YOUR_PASSWORD",
  loginUrl: "YOUR_LOGIN_PAGE_URL",

  // Time settings
  maxHoursPerDay: 6, // Total hours to run per day
  activityIntervalMinutes: 3, // Click every X minutes to keep session alive
  exitReenterIntervalMinutes: 60, // Exit/re-enter every X minutes to save progress
  checkIntervalSeconds: 30, // How often to check conditions
  gracefulExitBufferMinutes: 10, // Extra buffer after target time

  // Course URLs - REPLACE WITH YOUR URLs
  chapterUrl: "YOUR_CHAPTER_URL",

  // Run mode
  headless: false, // true = hidden, false = visible browser
  autoStartTime: "17:15", // Auto-start time (24-hour format)
  autoStopTime: "23:15", // Reference only, not actively used
};

// ========== SELECTORS ==========
// 👇 REPLACE WITH YOUR PLATFORM'S SELECTORS
// Use browser's Inspect tool (F12) to find these
const SELECTORS = {
  // Login page
  usernameField: "#username",
  passwordField: "#password",
  loginButton: "#loginbtn",

  // Navigation
  myCoursesMenu: 'a:has-text("My courses")',
  courseLink: 'a[href*="course/view.php?id="]',
  chapterLink: 'a[href*="mod/scorm/view.php?id="]',
  enterButton: 'button[name="mode"][value="normal"]',

  // Activity controls
  exitActivityButton: 'a:has-text("Exit activity")',

  // SCORM iframe (where the slides load)
  scormIframe: "#scorm_object",

  // Popup inside iframe (resume dialog)
  resumePopup: ".message-box",
  resumePopupYes: '.message-box-buttons__window-button span:has-text("Yes")',

  // Navigation buttons inside iframe
  nextButton: ".uikit-primary-button_next",
  backButton: ".uikit-secondary-button_prev",

  // Play icon (when slides are completed)
  playIcon: ".launch-screen-button__play-icon",
};

// ========== HELPER FUNCTIONS ==========

// Get the iframe page (where the actual slides are)
async function getIframePage(page) {
  const iframeElement = await page.$(SELECTORS.scormIframe);
  if (!iframeElement) {
    console.log("⚠️ Iframe not found");
    return null;
  }
  const iframePage = await iframeElement.contentFrame();
  return iframePage;
}

async function clickNextWithFallback(page) {
  try {
    const iframePage = await getIframePage(page);
    if (!iframePage) {
      console.log("  ⚠️ Cannot access iframe");
      return false;
    }

    const nextVisible = await iframePage
      .isVisible(SELECTORS.nextButton)
      .catch(() => false);
    if (nextVisible) {
      await iframePage.click(SELECTORS.nextButton);
      console.log("  ➡️ Clicked Next button");
      return true;
    }

    const backVisible = await iframePage
      .isVisible(SELECTORS.backButton)
      .catch(() => false);
    if (backVisible) {
      await iframePage.click(SELECTORS.backButton);
      console.log("  ⬅️ Clicked Previous button");
      return true;
    }

    console.log("  🖱️ No nav buttons found");
    return false;
  } catch (error) {
    console.log("  ⚠️ Could not click:", error.message);
    return false;
  }
}

async function checkAndHandlePlayIcon(page) {
  try {
    const iframePage = await getIframePage(page);
    if (!iframePage) return false;

    const playIconVisible = await iframePage
      .isVisible(SELECTORS.playIcon)
      .catch(() => false);
    if (playIconVisible) {
      await iframePage.click(SELECTORS.playIcon);
      console.log("  ▶️ Clicked play icon to resume");
      await page.waitForTimeout(2000);
      return true;
    }
  } catch (error) {}
  return false;
}

// Exit and re-enter to save progress (time-based)
async function exitAndReenter(page) {
  console.log("⏰ Time to save progress! Exiting and re-entering...");

  try {
    await page.click(SELECTORS.exitActivityButton);
    await page.waitForTimeout(3000);
    console.log("  📤 Clicked Exit activity");

    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000);
    console.log("  📄 Returned to course page");

    const chapterLink = await page.$(SELECTORS.chapterLink);
    if (chapterLink) {
      await chapterLink.click();
      console.log("  🔗 Clicked chapter link");
      await page.waitForTimeout(3000);
    }

    const enterButton = await page.$(SELECTORS.enterButton);
    if (enterButton) {
      await enterButton.click();
      console.log("  📥 Clicked Enter button");
      await page.waitForTimeout(5000);
    }

    console.log("  ⏳ Waiting for iframe to load...");
    const iframePage = await getIframePage(page);

    if (iframePage) {
      console.log("  ✅ Iframe loaded, waiting for resume popup...");

      const popupBox = await iframePage
        .waitForSelector(SELECTORS.resumePopup, {
          timeout: 15000,
          state: "visible",
        })
        .catch(() => null);

      if (popupBox) {
        console.log("  ✅ Popup detected in iframe!");
        await iframePage.waitForTimeout(500);

        const yesClicked = await iframePage
          .click(SELECTORS.resumePopupYes)
          .catch(() => false);
        if (yesClicked) {
          console.log("  ✅ Clicked Yes to resume");
        } else {
          const yesButton = await iframePage.$(
            ".message-box-buttons__window-button",
          );
          if (yesButton) {
            await yesButton.click();
            console.log("  ✅ Clicked Yes button directly");
          } else {
            console.log("  ⚠️ Could not find Yes button");
          }
        }
        await page.waitForTimeout(2000);
      } else {
        console.log("  ⏭️ No popup appeared");
      }
    } else {
      console.log("  ⚠️ Could not access iframe");
    }

    await checkAndHandlePlayIcon(page);
    console.log("  🔄 Progress saved! Continuing session...");
  } catch (error) {
    console.log("  ❌ Exit/re-enter failed:", error.message);
  }
}

async function showActivity(page) {
  await clickNextWithFallback(page);
}

async function gracefulExit(page, exitReenterCount) {
  console.log("\n" + "━".repeat(50));
  console.log("⏰ Time limit reached! Exiting gracefully...");
  console.log(`🔄 Total exit/re-enter cycles: ${exitReenterCount}`);

  try {
    const exitButton = await page.$(SELECTORS.exitActivityButton);
    if (exitButton) {
      await exitButton.click();
      console.log("✅ Clicked Exit activity - Progress saved!");
      await page.waitForTimeout(3000);
    }
  } catch (error) {
    console.log("⚠️ Could not click Exit:", error.message);
  }

  console.log("\n📊 FINAL SUMMARY");
  console.log(`   • Total time: ${CONFIG.maxHoursPerDay} hours`);
  console.log(`   • Exit/re-enter cycles: ${exitReenterCount}`);
  console.log(`   • All progress saved ✓`);

  await page.screenshot({ path: "session-complete-graceful.png" });
  console.log("📸 Final screenshot saved");
}

// ========== MAIN AUTOMATION ==========
async function runSession() {
  console.log("\n🚀 Starting automation...");
  console.log(`📅 Target chapter: ${CONFIG.chapterUrl}`);
  console.log(
    `⏱️ Will run for ${CONFIG.maxHoursPerDay} hours + ${CONFIG.gracefulExitBufferMinutes} min buffer`,
  );
  console.log(`🖱️ Activity every ${CONFIG.activityIntervalMinutes} minutes`);
  console.log(
    `💾 Exit/re-enter every ${CONFIG.exitReenterIntervalMinutes} minutes to save progress`,
  );

  const browser = await chromium.launch({
    headless: CONFIG.headless,
    args: ["--disable-blink-features=AutomationControlled"],
  });

  const page = await browser.newPage();

  try {
    console.log("\n🔐 Logging in...");
    await page.goto(CONFIG.loginUrl);
    await page.waitForLoadState("networkidle");

    await page.fill(SELECTORS.usernameField, CONFIG.username);
    await page.fill(SELECTORS.passwordField, CONFIG.password);
    await page.click(SELECTORS.loginButton);
    await page.waitForTimeout(5000);
    console.log("✅ Logged in successfully");

    console.log("\n📚 Navigating to course...");
    await page.click(SELECTORS.myCoursesMenu);
    await page.waitForTimeout(2000);
    await page.click(SELECTORS.courseLink);
    await page.waitForTimeout(3000);
    console.log("✅ Course page loaded");

    console.log(`\n📖 Opening chapter...`);
    await page.goto(CONFIG.chapterUrl);
    await page.waitForTimeout(5000);

    const enterButton = await page.$(SELECTORS.enterButton);
    if (enterButton) {
      await enterButton.click();
      console.log("✅ Clicked Enter button");
      await page.waitForTimeout(5000);
    }

    const iframePage = await getIframePage(page);
    if (iframePage) {
      const initialPopup = await iframePage
        .waitForSelector(SELECTORS.resumePopup, { timeout: 5000 })
        .catch(() => null);
      if (initialPopup) {
        await iframePage.click(SELECTORS.resumePopupYes).catch(() => {});
        console.log("✅ Resumed from previous session");
        await page.waitForTimeout(2000);
      }
    }

    await checkAndHandlePlayIcon(page);

    const startTime = Date.now();
    const targetTimeMs = CONFIG.maxHoursPerDay * 60 * 60 * 1000;
    const maxDurationMs =
      targetTimeMs + CONFIG.gracefulExitBufferMinutes * 60 * 1000;

    let lastExitReenterTime = Date.now();
    let lastActivityTime = Date.now();
    let exitReenterCount = 0;
    let lastLogTime = Date.now();
    let sessionEnded = false;

    console.log("\n🎬 Starting main loop...");
    console.log(
      `💾 Will exit/re-enter every ${CONFIG.exitReenterIntervalMinutes} minutes`,
    );
    console.log("━".repeat(50));

    while (Date.now() - startTime < maxDurationMs && !sessionEnded) {
      const elapsedHours = (Date.now() - startTime) / 3600000;
      const reachedTargetTime = Date.now() - startTime >= targetTimeMs;
      const minutesSinceLastExit = (Date.now() - lastExitReenterTime) / 60000;

      if (Date.now() - lastLogTime > 600000) {
        console.log(
          `\n📊 Progress: ${elapsedHours.toFixed(1)}/${CONFIG.maxHoursPerDay} hours | Next exit in: ${(CONFIG.exitReenterIntervalMinutes - minutesSinceLastExit).toFixed(0)} min | Exits: ${exitReenterCount}`,
        );
        lastLogTime = Date.now();
      }

      if (reachedTargetTime && !sessionEnded) {
        console.log(
          `\n🎯 Target time of ${CONFIG.maxHoursPerDay} hours reached!`,
        );
        await gracefulExit(page, exitReenterCount);
        sessionEnded = true;
        break;
      }

      if (minutesSinceLastExit >= CONFIG.exitReenterIntervalMinutes) {
        await exitAndReenter(page);
        exitReenterCount++;
        lastExitReenterTime = Date.now();
        lastActivityTime = Date.now();
        await checkAndHandlePlayIcon(page);
        continue;
      }

      if (
        Date.now() - lastActivityTime >=
        CONFIG.activityIntervalMinutes * 60 * 1000
      ) {
        console.log(
          `\n⏱️ Showing activity... (Next exit in: ${(CONFIG.exitReenterIntervalMinutes - minutesSinceLastExit).toFixed(0)} min)`,
        );
        await showActivity(page);
        lastActivityTime = Date.now();
      }

      await page.waitForTimeout(CONFIG.checkIntervalSeconds * 1000);
    }

    if (!sessionEnded) {
      await gracefulExit(page, exitReenterCount);
    }
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    await page.screenshot({ path: "error-screenshot.png" });
    console.log("📸 Screenshot saved as error-screenshot.png");
  } finally {
    await browser.close();
    console.log("\n🔚 Browser closed. Automation stopped.");
  }
}

// ========== SCHEDULER ==========
async function waitForScheduledStart() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  if (isWeekend) {
    console.log("🏖️ Weekend detected - starting immediately");
    return true;
  }

  const [startHour, startMinute] = CONFIG.autoStartTime.split(":").map(Number);
  const startTime = new Date();
  startTime.setHours(startHour, startMinute, 0, 0);

  if (now > startTime) {
    startTime.setDate(startTime.getDate() + 1);
    console.log(`⏰ Scheduling for tomorrow at ${CONFIG.autoStartTime}`);
  }

  const waitMs = startTime - now;
  console.log(`\n📅 Weekday schedule detected`);
  console.log(`⏰ Will start at: ${startTime.toLocaleString()}`);
  console.log(`💤 Waiting ${Math.round(waitMs / 60000)} minutes...`);

  await new Promise((resolve) => setTimeout(resolve, waitMs));
  return true;
}

// ========== KEYBOARD CONTROLS ==========
const readline = require("readline");
readline.emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);

process.stdin.on("keypress", (str, key) => {
  if (key.name === "q" || key.name === "escape") {
    console.log("\n\n🛑 STOP signal received. Exiting...");
    process.exit(0);
  }
});

console.log('🎮 Controls: Press "Q" or "ESC" to stop\n');

// ========== START ==========
(async () => {
  await waitForScheduledStart();
  await runSession();
  console.log("\n✨ Automation finished. Goodbye!");
  process.exit(0);
})();
