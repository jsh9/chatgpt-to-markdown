const { SELECTORS } = require('../constants');
const { getMessageRole } = require('../parsers/elementDetector');

/**
 * Find all the messages in `root` (including `root` itself), in document order.
 * ChatGPT marks some messages with several nested elements; only the outermost
 * one is returned.
 *
 * @param {Document | Element} root
 * @returns {Element[]}
 */
function findMessages(root) {
  if (getMessageRole(root)) {
    return [root];
  }

  const messages = [];
  root.querySelectorAll(SELECTORS.MESSAGE).forEach((element) => {
    const previous = messages[messages.length - 1];
    if (
      getMessageRole(element) &&
      !(previous !== undefined && previous.contains(element))
    ) {
      messages.push(element);
    }
  });

  return messages;
}

module.exports = findMessages;
