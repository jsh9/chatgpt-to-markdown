const { SELECTORS } = require('../constants');
const {
  isElement,
  getTagName,
  shouldIgnoreElement,
} = require('./elementDetector');
const { parseInlineCode } = require('./codeParser');
const { parseMath } = require('./katexParser');
const { parseImage, parseImageGroup } = require('./imageParser');

/** Convert an element within a line of text (e.g., a link) to markdown. */
function parseInline(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return parseInlineText(node);
  }

  if (!isElement(node)) {
    return '';
  }

  const math = parseMath(node);
  if (math !== null) {
    return math;
  }

  if (shouldIgnoreElement(node)) {
    return '';
  }

  if (node.matches(SELECTORS.INLINE_CODE)) {
    return parseInlineCode(node);
  }

  if (node.getAttribute('data-markdown-copy-text')) {
    return node.getAttribute('data-markdown-copy-text');
  }

  if (node.matches(SELECTORS.IMAGE_GROUP)) {
    return parseImageGroup(node);
  }

  switch (getTagName(node)) {
    case 'BR':
      return '\n';
    case 'STRONG':
    case 'B':
      return wrap(parseInlineChildren(node), '**');
    case 'EM':
    case 'I':
      return wrap(parseInlineChildren(node), '_');
    case 'DEL':
    case 'S':
    case 'STRIKE':
      return wrap(parseInlineChildren(node), '~~');
    case 'SUB':
      return `<sub>${parseInlineChildren(node)}</sub>`;
    case 'SUP':
      return parseSuperscript(node);
    case 'A':
      return parseLink(node);
    case 'IMG':
      return parseImage(node);
    case 'INPUT':
      return parseCheckbox(node);
    case 'BUTTON':
      return parseButton(node);
    case 'P':
    case 'LI':
    case 'DIV':
      // Block elements within a line of text, such as in a table cell
      return parseInlineChildren(node) + '\n';
    default:
      return parseInlineChildren(node);
  }
}

function parseInlineChildren(node) {
  return Array.from(node.childNodes).map(parseInline).join('');
}

function parseInlineText(textNode) {
  const text = textNode.textContent.replace(/\u00a0/g, ' ');
  const previous = textNode.previousSibling;

  // <br> already is a line break
  if (isElement(previous) && getTagName(previous) === 'BR') {
    return text.replace(/^[^\S\n]*\r?\n/, '');
  }

  return text;
}

/** Wrap a text with, e.g., "**"; spaces aren't allowed next to the markers. */
function wrap(text, marker) {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return text;
  }

  const [leadingSpaces] = /^\s*/.exec(text);
  const [trailingSpaces] = /\s*$/.exec(text);
  return leadingSpaces + marker + trimmed + marker + trailingSpaces;
}

function parseSuperscript(node) {
  const footnote = node.querySelector('[data-footnote-ref]');
  if (footnote) {
    return `[^${parseInlineChildren(footnote).trim()}]`;
  }

  return `<sup>${parseInlineChildren(node)}</sup>`;
}

function parseLink(node) {
  const text = parseInlineChildren(node);
  const href = node.getAttribute('href');

  if (!href || text.trim().length === 0) {
    return text;
  }

  const url = href
    .replace(/\s/g, '%20')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
  return `[${text.trim().replace(/\n+/g, ' ')}](${url})`;
}

function parseCheckbox(node) {
  // Outside of task lists, checkboxes are page chrome
  if (node.getAttribute('type') !== 'checkbox' || !node.closest('li')) {
    return '';
  }

  // Look at the attribute, because cloning may not preserve the property
  return node.hasAttribute('checked') || node.checked ? '[x]' : '[ ]';
}

function parseButton(node) {
  // Clickable words within a sentence, or the bubble of a user's message
  if (
    node.hasAttribute('data-user-message-bubble') ||
    node.closest('p, li, td, th, h1, h2, h3, h4, h5, h6')
  ) {
    return parseInlineChildren(node);
  }

  // Clicking on an image enlarges it. All other buttons are page chrome.
  return parseImageGroup(node);
}

module.exports = {
  parseInline,
  parseInlineChildren,
};
