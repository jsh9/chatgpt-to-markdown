const findMessages = require('./findMessages');

const KEY_ATTRIBUTES = [
  'data-turn-key',
  'data-turn-id-container',
  'data-turn-id',
  'data-message-id',
  'data-chatgpt-search-message-ids',
  'data-chatgpt-search-unit-key',
  'data-content-search-unit-key',
  'data-testid',
  'id',
];

/** Get an identifier that stays the same if ChatGPT renders the turn again. */
function getTurnKey(turn) {
  const attribute = KEY_ATTRIBUTES.find((name) => turn.getAttribute(name));
  return attribute ? turn.getAttribute(attribute) : turn.textContent;
}

function getContentSize(turn) {
  return findMessages(turn).reduce(
    (size, message) =>
      size +
      message.textContent.length +
      message.querySelectorAll('img').length,
    0,
  );
}

/**
 * Create a store that puts together the whole conversation from several
 * snapshots, each of which only contains some consecutive turns.
 */
function createTurnStore() {
  const orderedKeys = [];
  const savedTurns = new Map();
  const unreadableKeys = new Set();

  function insertKeys(keys) {
    keys.forEach((key, i) => {
      if (orderedKeys.includes(key)) {
        return;
      }

      if (i > 0) {
        // The previous turn is known, because we've just inserted it
        orderedKeys.splice(orderedKeys.indexOf(keys[i - 1]) + 1, 0, key);
        return;
      }

      const nextKnownKey = keys.find((other) => orderedKeys.includes(other));
      const position =
        nextKnownKey === undefined
          ? orderedKeys.length
          : orderedKeys.indexOf(nextKnownKey);
      orderedKeys.splice(position, 0, key);
    });
  }

  return {
    /**
     * @param {Element[]} turns - The turns that are rendered right now
     * @returns {string[]} The keys of the turns that have any content
     */
    add(turns) {
      const keys = [];

      turns.forEach((turn) => {
        const key = getTurnKey(turn);
        const size = getContentSize(turn);

        if (size === 0) {
          // ChatGPT has some empty turns for its own purposes, whose keys end
          // with, e.g., "-root"
          if (!savedTurns.has(key) && !/-root(:|$)/.test(key)) {
            unreadableKeys.add(key);
          }
          return;
        }

        unreadableKeys.delete(key);
        keys.push(key);

        // Turns may only be rendered partially, so keep the best version. We
        // need a copy, because ChatGPT is going to remove the original.
        const saved = savedTurns.get(key);
        if (saved === undefined || size > saved.size) {
          savedTurns.set(key, { size, element: turn.cloneNode(true) });
        }
      });

      insertKeys(keys);
      return keys;
    },

    getSize() {
      return savedTurns.size;
    },

    getTurns() {
      return orderedKeys.map((key) => savedTurns.get(key).element);
    },

    hasUnreadableTurns() {
      return unreadableKeys.size > 0;
    },
  };
}

module.exports = {
  createTurnStore,
  getTurnKey,
};
