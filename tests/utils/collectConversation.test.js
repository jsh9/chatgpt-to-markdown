/**
 * @jest-environment node
 */
const { JSDOM } = require('jsdom');
const collectConversation = require('../../src/utils/collectConversation');
const findMessages = require('../../src/utils/findMessages');

const VIEWPORT_HEIGHT = 1000;

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
});

afterEach(() => {
  jest.useRealTimers();
});

/** Call `collectConversation()` without actually waiting. */
async function collect(options) {
  let isDone = false;
  const promise = collectConversation(options).finally(() => {
    isDone = true;
  });
  while (!isDone) {
    await jest.advanceTimersByTimeAsync(10);
  }
  return promise;
}

function createTurnHtml(id) {
  return `
    <div data-turn-key="turn-${id}">
      <div data-chatgpt-search-unit-key="fallback-turn-${id}:0:user">
        <div data-user-message-bubble="true">Question ${id}</div>
      </div>
      <div data-chatgpt-search-unit-key="fallback-turn-${id}:2:assistant">
        <div data-markdown-text-style="assistant-message"><p>Answer ${id}</p></div>
      </div>
    </div>`;
}

/**
 * Simulate how ChatGPT renders a conversation: only the turns that are visible
 * are in the DOM, and older turns only load when scrolling to the top.
 */
function createFakePage({
  heights, // of each turn, in pixels
  isReversed = false,
  loadedCount = heights.length, // the number of turns that load initially
  brokenTurns = [], // turns that never render
  estimatedHeight = null, // of turns that haven't been rendered yet
}) {
  const direction = isReversed ? 'column-reverse' : 'column';
  const dom = new JSDOM(
    `<div class="thread-scroll-container"
          style="overflow-y: auto; display: flex; flex-direction: ${direction}">
     </div>`,
  );
  const { document } = dom.window;
  const scroller = document.querySelector('.thread-scroll-container');

  const actualHeights = heights;
  if (estimatedHeight !== null) {
    heights = heights.map(() => estimatedHeight);
  }

  let firstLoaded = heights.length - loadedCount;
  let offset = 0; // from the top of the loaded turns to the top of the screen

  const getTotalHeight = () =>
    heights.slice(firstLoaded).reduce((sum, height) => sum + height, 0);
  const getMaxOffset = () => Math.max(0, getTotalHeight() - VIEWPORT_HEIGHT);

  function render() {
    const visible = [];
    let top = 0;
    for (let id = firstLoaded; id < heights.length; id++) {
      const bottom = top + heights[id];
      if (
        bottom > offset &&
        top < offset + VIEWPORT_HEIGHT &&
        !brokenTurns.includes(id)
      ) {
        visible.push(id);
      }
      top = bottom;
    }
    scroller.innerHTML = visible.map(createTurnHtml).join('');

    // With "column-reverse", the distance to the bottom stays the same when
    // the height changes, i.e., the page jumps
    const scrollTop = scroller.scrollTop;
    visible.forEach((id) => {
      heights[id] = actualHeights[id];
    });
    if (isReversed) {
      offset = Math.max(0, getMaxOffset() + scrollTop);
    }
  }

  function loadOlderTurns() {
    const count = Math.min(3, firstLoaded);
    firstLoaded -= count;
    // The visible part of the page stays the same when older turns appear
    offset += heights
      .slice(firstLoaded, firstLoaded + count)
      .reduce((sum, height) => sum + height, 0);
    render();
  }

  function setScrollTop(value) {
    const newOffset = isReversed ? getMaxOffset() + value : value;
    offset = Math.min(getMaxOffset(), Math.max(0, newOffset));
    setTimeout(render, 16);
    if (offset === 0 && firstLoaded > 0) {
      setTimeout(loadOlderTurns, 800);
    }
  }

  Object.defineProperties(scroller, {
    clientHeight: { get: () => VIEWPORT_HEIGHT },
    scrollHeight: { get: getTotalHeight },
    scrollTop: { get: () => (isReversed ? offset - getMaxOffset() : offset) },
    scrollTo: { value: ({ top }) => setScrollTop(top), configurable: true },
  });

  offset = getMaxOffset(); // ChatGPT opens conversations at the bottom
  render();

  return { dom, scroller };
}

function useDom(dom) {
  global.document = dom.window.document;
  global.getComputedStyle = dom.window.getComputedStyle;
  global.MutationObserver = dom.window.MutationObserver;
  global.Node = dom.window.Node;
  // JSDOM considers all pages as hidden by default
  Object.defineProperty(dom.window.document, 'hidden', { value: false });
}

function getTexts(turns) {
  return turns
    .flatMap(findMessages)
    .map((message) => message.textContent.trim());
}

function getExpectedTexts(count) {
  return Array.from({ length: count }, (_, id) => [
    `Question ${id}`,
    `Answer ${id}`,
  ]).flat();
}

const HEIGHTS = [300, 2500, 150, 150, 150, 900, 4000, 80, 700, 1200, 60, 500];

describe.each([
  ['column', false],
  ['column-reverse', true],
])('scrolling with "%s"', (_, isReversed) => {
  test('collects turns that are not rendered initially', async () => {
    const { dom, scroller } = createFakePage({ heights: HEIGHTS, isReversed });
    useDom(dom);
    const initialPosition = scroller.scrollTop;
    expect(findMessages(document).length).toBeLessThan(HEIGHTS.length * 2);

    const { turns, isComplete } = await collect();

    expect(getTexts(turns)).toEqual(getExpectedTexts(HEIGHTS.length));
    expect(isComplete).toBe(true);
    expect(scroller.scrollTop).toBe(initialPosition);
  });

  test('loads older turns first', async () => {
    const { dom } = createFakePage({
      heights: HEIGHTS,
      isReversed,
      loadedCount: 4,
    });
    useDom(dom);

    const { turns, isComplete } = await collect();

    expect(getTexts(turns)).toEqual(getExpectedTexts(HEIGHTS.length));
    expect(isComplete).toBe(true);
  });

  test('does not skip any turns if the page jumps', async () => {
    const heights = Array.from({ length: 30 }, (_, i) => 200 + (i % 4) * 900);
    const { dom } = createFakePage({
      heights,
      isReversed,
      estimatedHeight: 200,
    });
    useDom(dom);

    const { turns, isComplete } = await collect();

    expect(getTexts(turns)).toEqual(getExpectedTexts(heights.length));
    expect(isComplete).toBe(true);
  });

  test('reports if some turns could not be read', async () => {
    const { dom } = createFakePage({
      heights: HEIGHTS,
      isReversed,
      brokenTurns: [6],
    });
    useDom(dom);

    const { turns, isComplete } = await collect();

    expect(turns).toHaveLength(HEIGHTS.length - 1);
    expect(isComplete).toBe(false);
  });
});

test('does not scroll if the conversation fits on the screen', async () => {
  const { dom, scroller } = createFakePage({ heights: [200, 300] });
  useDom(dom);
  Object.defineProperty(scroller, 'scrollTo', {
    value: () => {
      throw new Error('Should not scroll');
    },
  });

  const { turns, isComplete } = await collect();

  expect(getTexts(turns)).toEqual(getExpectedTexts(2));
  expect(isComplete).toBe(true);
});

test('stops if the user cancels', async () => {
  const { dom } = createFakePage({ heights: HEIGHTS });
  useDom(dom);
  let turnCount = 0;

  await collect({
    onProgress: (count) => {
      turnCount = count;
    },
    isCancelled: () => turnCount >= 3,
  });

  expect(turnCount).toBeLessThan(HEIGHTS.length);
});

test('ignores the hidden thread of the previous conversation', async () => {
  const { dom } = createFakePage({ heights: [200, 300] });
  useDom(dom);
  const hiddenThread = document.createElement('div');
  hiddenThread.className = 'thread-scroll-container';
  hiddenThread.innerHTML = createTurnHtml('old');
  document.body.prepend(hiddenThread);

  const { turns } = await collect();

  expect(getTexts(turns)).toEqual(getExpectedTexts(2));
});
