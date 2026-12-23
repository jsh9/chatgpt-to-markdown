/*
A part of this file is adapted from: https://github.com/ryanschiang/chatgpt-export/blob/b5edd91ff21c07653570d57f06370ea6cdb4ef9f/src/exportMarkdown.js

The original code repository has MIT license. Below is the original license:

Copyright 2023 Ryan Chiang

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

*/

const { SELECTORS, INLINE_ELEMENTS, HEADER_ELEMENTS } = require('../constants');
const getHorizontalRules = require('./getHorizontalRules');
const {
  isElement,
  getTagName,
  shouldIgnoreElement,
} = require('../parsers/elementDetector');
const { parseBlockQuote } = require('../parsers/blockQuoteParser');
const { parseCodeBlock } = require('../parsers/codeParser');
const { parseHeader } = require('../parsers/headerParser');
const { parseImageGroup } = require('../parsers/imageParser');
const { parseInline } = require('../parsers/inlineParser');
const { parseMath } = require('../parsers/katexParser');
const {
  parseOrderedList,
  parseUnorderedList,
  parseFootnotes,
} = require('../parsers/listParser');
const { parseTable } = require('../parsers/tableParser');

/**
 * Convert a node and all its descendants to markdown.
 *
 * @param {Node} node
 * @param {number} level - The nesting level of lists
 * @returns {string}
 */
function parseNode(node, level) {
  if (node.nodeType === Node.TEXT_NODE) {
    return parseTextNode(node);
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

  if (isInlineElement(node)) {
    return parseInline(node);
  }

  if (getTagName(node) === 'LI') {
    // Whether there are empty lines between list items depends on their content
    return parseChildNodes(node, level);
  }

  return parseBlock(node, level) + '\n\n';
}

function isInlineElement(element) {
  return (
    INLINE_ELEMENTS.includes(getTagName(element)) &&
    // Some wrappers are <span> elements, too
    element.querySelector('p, ul, ol, table, blockquote, pre') === null
  );
}

function parseBlock(node, level) {
  if (node.matches(SELECTORS.CODE_BLOCK)) {
    return parseCodeBlock(node);
  }

  // The markdown that ChatGPT's own "copy" button would copy
  if (node.getAttribute('data-markdown-copy-text')) {
    return node.getAttribute('data-markdown-copy-text');
  }

  if (node.matches(SELECTORS.IMAGE_GROUP)) {
    return parseImageGroup(node);
  }

  if (node.hasAttribute('data-footnotes')) {
    return parseFootnotes(node, parseNode);
  }

  const tag = getTagName(node);

  if (HEADER_ELEMENTS.includes(tag)) {
    return parseHeader(node);
  }

  switch (tag) {
    case 'P':
      return parseInline(node).trim();
    case 'OL':
      return parseOrderedList(node, level, parseNode);
    case 'UL':
      return parseUnorderedList(node, level, parseNode);
    case 'BLOCKQUOTE':
      return parseBlockQuote(node, level, parseNode);
    case 'TABLE':
      return parseTable(node);
    case 'HR':
      return getHorizontalRules();
    default:
      // <div>, and everything that we don't know about: it's better to
      // export the content without any formatting than to not export it at all
      return parseChildNodes(node, level);
  }
}

function parseChildNodes(node, level) {
  let markdown = '';

  node.childNodes.forEach((childNode) => {
    const childMarkdown = parseNode(childNode, level);
    const followsText = markdown.length > 0 && !markdown.endsWith('\n');

    if (
      followsText &&
      isElement(childNode) &&
      !isInlineElement(childNode) &&
      childMarkdown.trim().length > 0 &&
      !childMarkdown.startsWith('\n')
    ) {
      markdown += '\n\n';
    }

    markdown += childMarkdown;
  });

  return markdown;
}

function parseTextNode(textNode) {
  const text = textNode.textContent.replace(/\u00a0/g, ' ');

  if (!/\n/.test(text)) {
    if (text.trim().length === 0) {
      return isBetweenInlineElements(textNode) ? ' ' : '';
    }
    // Keep (only) the spaces between this text and its neighbors
    return text.replace(/^\s+|\s+$/g, ' ');
  }

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

function isBetweenInlineElements({ previousSibling, nextSibling }) {
  return [previousSibling, nextSibling].every(
    (sibling) => isElement(sibling) && isInlineElement(sibling),
  );
}

module.exports = parseNode;
