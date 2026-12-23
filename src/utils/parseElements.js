const { SELECTORS } = require('../constants');
const cleanUpString = require('./cleanUpString');
const parseNode = require('./parseNode');
const { getMessageRole } = require('../parsers/elementDetector');
const { buildHeaderForRole } = require('../parsers/headerParser');

/**
 * Convert messages to markdown.
 *
 * @param {Iterable<Element>} elements - The messages, from `findMessages()`
 * @returns {string}
 */
function parseElements(elements) {
  let markdown = '';
  let previousRole = null;
  let previousTurn = null;

  for (const element of elements) {
    const content = parseNode(element, 0);
    if (content.trim().length === 0) {
      continue;
    }

    // ChatGPT may split an answer into several messages, e.g., if it uses tools
    const role = getMessageRole(element);
    const turn = element.closest(SELECTORS.TURN) || element;
    if (role !== previousRole || turn !== previousTurn) {
      markdown += buildHeaderForRole(role);
    }

    markdown += content;
    previousRole = role;
    previousTurn = turn;
  }

  return cleanUpString(markdown);
}

module.exports = parseElements;
