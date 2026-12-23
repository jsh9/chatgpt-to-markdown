const { SELECTORS, IGNORED_ELEMENTS } = require('../constants');

function isElement(node) {
  return Boolean(node) && node.nodeType === Node.ELEMENT_NODE;
}

function getTagName(element) {
  // SVG elements have lower-case tag names in an HTML document
  return element.tagName.toUpperCase();
}

/**
 * Get who wrote a message.
 *
 * @param {Element} element
 * @returns {'user' | 'assistant' | null} `null` if `element` isn't a message
 */
function getMessageRole(element) {
  if (!isElement(element)) {
    return null;
  }

  const explicitRole =
    element.getAttribute('data-message-author-role') ||
    element.getAttribute('data-message-role');
  if (explicitRole !== null) {
    const role = explicitRole.toLowerCase();
    return role === 'user' || role === 'assistant' ? role : null;
  }

  // For example: "fallback-turn-0:2:assistant"
  const unitKey =
    element.getAttribute('data-chatgpt-search-unit-key') ||
    element.getAttribute('data-content-search-unit-key') ||
    '';
  const match = /:(user|assistant)$/.exec(unitKey);
  if (match) {
    return match[1];
  }

  if (element.hasAttribute('data-user-message-bubble')) {
    return 'user';
  }

  // Answers that only consist of images have no search unit key
  if (element.hasAttribute('data-response-body')) {
    return 'assistant';
  }

  return null;
}

/**
 * Whether an element is page chrome (buttons, labels for screen readers, ...)
 * rather than a part of the conversation. Formulas need to be handled before
 * calling this function, because KaTeX hides its visual output from screen
 * readers.
 */
function shouldIgnoreElement(element) {
  return (
    IGNORED_ELEMENTS.includes(getTagName(element)) ||
    element.matches(SELECTORS.IGNORED)
  );
}

module.exports = {
  isElement,
  getTagName,
  getMessageRole,
  shouldIgnoreElement,
};
