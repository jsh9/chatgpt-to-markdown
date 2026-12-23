const { SELECTORS } = require('../constants');
const findMessages = require('./findMessages');
const { createTurnStore, getTurnKey } = require('./turnStore');

// The page is ready once nothing has changed for this long after scrolling...
const QUIET_MS = 120;
// ... but don't wait for longer than this (e.g., if an answer is generating)
const MAX_SETTLE_MS = 3000;
// How long to wait for older messages to load from the server
const TOP_STABLE_MS = 1500;
const TOP_BUSY_STABLE_MS = 10000;

// Scroll by less than one screen, so that consecutive screens always overlap
const STEP_RATIO = 0.7;
const MAX_STEPS_BACK = 5;
const MAX_GAP_RETRIES = 2;
const MAX_STUCK_STEPS = 5;

/**
 * Collect all turns of the conversation.
 *
 * ChatGPT only renders the turns that are close to the visible part of the
 * page, and only loads the older turns of a long conversation when the user
 * scrolls up. Therefore we need to scroll through the whole conversation.
 *
 * @param {object} [options]
 * @param {(turnCount: number) => void} [options.onProgress]
 * @param {() => boolean} [options.isCancelled]
 * @returns {Promise<{turns: Element[], isComplete: boolean}>} Copies of the
 *   turns, and whether we are sure that there are no other turns
 */
async function collectConversation({
  onProgress = () => {},
  isCancelled = () => false,
} = {}) {
  const context = {
    root: findThread(),
    store: createTurnStore(),
    onProgress,
    isCancelled,
  };
  context.scroller = findScroller(context.root);

  let isComplete = true;

  if (context.scroller === null) {
    takeSnapshot(context);
  } else {
    const restorePosition = rememberPosition(context.scroller);
    try {
      await scrollToTop(context);
      isComplete = await scrollToBottom(context);
    } finally {
      restorePosition();
    }
  }

  return {
    turns: context.store.getTurns(),
    isComplete: isComplete && !context.store.hasUnreadableTurns(),
  };
}

/** Find the element that contains the current conversation. */
function findThread() {
  // While switching to another conversation, the previous one is still there,
  // but it's hidden
  const threads = Array.from(
    document.querySelectorAll(SELECTORS.THREAD_SCROLLER),
  );
  return threads.find((thread) => thread.clientHeight > 0) || document;
}

function findTurnElements(root) {
  const turns = Array.from(root.querySelectorAll(SELECTORS.TURN)).filter(
    (turn) => !turn.parentElement.closest(SELECTORS.TURN),
  );
  return turns.length > 0 ? turns : findMessages(root);
}

/** Find the element that scrolls the conversation, if there is any. */
function findScroller(root) {
  const [firstTurn] = findTurnElements(root);
  let element = firstTurn ? firstTurn.parentElement : null;

  while (element) {
    const canScroll = element.scrollHeight > element.clientHeight + 1;
    const isPage = element === document.scrollingElement;
    if (
      canScroll &&
      (isPage ||
        /auto|scroll|overlay/.test(getComputedStyle(element).overflowY))
    ) {
      return element;
    }
    element = element.parentElement;
  }

  return null;
}

function rememberPosition(scroller) {
  // Older messages may load at the top, so measure from the bottom
  const fromBottom = getBottom(scroller) - scroller.scrollTop;
  return () => scrollTo(scroller, getBottom(scroller) - fromBottom);
}

/**
 * Get the `scrollTop` at the bottom of the page. ChatGPT uses "column-reverse",
 * in which case it's 0 at the bottom, and negative everywhere else.
 */
function getBottom(scroller) {
  return getComputedStyle(scroller).flexDirection === 'column-reverse'
    ? 0
    : scroller.scrollHeight - scroller.clientHeight;
}

/** Get the distance from the top of the page, in pixels. */
function getOffset(scroller) {
  const top =
    getBottom(scroller) - (scroller.scrollHeight - scroller.clientHeight);
  return scroller.scrollTop - top;
}

function scrollTo(scroller, top) {
  scroller.scrollTo({ top, behavior: 'instant' });
}

/** Save the turns that are rendered right now, and return their keys. */
function takeSnapshot({ root, store, onProgress }) {
  const keys = store.add(findTurnElements(root));
  onProgress(store.getSize());
  return keys;
}

/** Scroll by a fraction of the screen, and save the turns that are there. */
async function scrollBy(context, ratio) {
  const { scroller } = context;
  scrollTo(scroller, scroller.scrollTop + scroller.clientHeight * ratio);
  await waitUntilSettled(context);
  return takeSnapshot(context);
}

async function scrollToTop(context) {
  const { root, scroller, isCancelled } = context;
  let firstKey = null;
  let stableSince = Date.now();

  while (!isCancelled()) {
    scrollTo(scroller, -Number.MAX_SAFE_INTEGER);
    await waitUntilSettled(context);

    const [firstTurn] = findTurnElements(root);
    const key = firstTurn ? getTurnKey(firstTurn) : null;
    if (key !== firstKey) {
      firstKey = key;
      stableSince = Date.now();
      continue;
    }

    const isBusy = scroller.querySelector(
      '[aria-busy="true"], [role="progressbar"]',
    );
    const requiredMs = isBusy ? TOP_BUSY_STABLE_MS : TOP_STABLE_MS;
    if (Date.now() - stableSince >= requiredMs) {
      return;
    }
  }
}

/** @returns {Promise<boolean>} Whether every part of the page was visible */
async function scrollToBottom(context) {
  const { scroller, store, isCancelled } = context;
  let previousKeys = takeSnapshot(context);
  let isComplete = true;
  let gapRetries = 0;
  let stuckSteps = 0;

  while (!isCancelled()) {
    if (isAtBottom(scroller)) {
      // New messages may appear once we get there
      await waitUntilSettled(context);
      takeSnapshot(context);
      if (isAtBottom(scroller)) {
        return isComplete;
      }
    }

    const startOffset = getOffset(scroller);
    const startSize = store.getSize();

    let keys = await scrollBy(context, STEP_RATIO);

    if (!isConsecutive(previousKeys, keys)) {
      if (gapRetries < MAX_GAP_RETRIES) {
        // We've missed something in between: ChatGPT only knows the height of a
        // turn once it's rendered, so the page may jump. Go back until we find
        // a known turn, and try again.
        gapRetries++;
        for (
          let i = 0;
          i < MAX_STEPS_BACK && !isConsecutive(previousKeys, keys);
          i++
        ) {
          keys = await scrollBy(context, -STEP_RATIO);
        }
      } else {
        // Something can't be rendered. Continue with whatever comes next.
        isComplete = false;
        previousKeys = [];
      }
    }

    const hasNewTurns = store.getSize() > startSize;
    if (hasNewTurns) {
      gapRetries = 0;
    }

    const hasProgress = hasNewTurns || getOffset(scroller) > startOffset;
    stuckSteps = hasProgress ? 0 : stuckSteps + 1;
    if (stuckSteps >= MAX_STUCK_STEPS) {
      return false;
    }

    if (keys.length > 0) {
      previousKeys = keys;
    }
  }

  return false;
}

function isAtBottom(scroller) {
  return scroller.scrollTop >= getBottom(scroller) - 2;
}

/** Whether there can't be any other turns in between two snapshots. */
function isConsecutive(previousKeys, keys) {
  return (
    previousKeys.length === 0 || keys.some((key) => previousKeys.includes(key))
  );
}

/** Wait until ChatGPT has finished rendering the turns at a new position. */
async function waitUntilSettled({ scroller, isCancelled }) {
  const start = Date.now();
  let lastChange = start;
  const observer = new MutationObserver(() => {
    lastChange = Date.now();
  });
  observer.observe(scroller, { childList: true, subtree: true });

  try {
    while (!isCancelled()) {
      await waitUntilVisible(isCancelled);

      const now = Date.now();
      const remainingMs = lastChange + QUIET_MS - now;
      if (remainingMs <= 0 || now - start >= MAX_SETTLE_MS) {
        return;
      }
      await delay(remainingMs);
    }
  } finally {
    observer.disconnect();
  }
}

/** Browsers don't render background tabs, so wait until the user returns. */
async function waitUntilVisible(isCancelled) {
  while (document.hidden && !isCancelled()) {
    await delay(200);
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = collectConversation;
