const getHorizontalRules = require('../utils/getHorizontalRules');
const { getTagName } = require('./elementDetector');
const { parseInlineChildren } = require('./inlineParser');

function buildHeaderForRole(role) {
  if (role === 'user') {
    return getHorizontalRules() + `\n\n# _Question_\n\n`;
  }

  if (role === 'assistant') {
    return `\n\n# _Answer_\n\n`;
  }

  return '';
}

function stripWrappingFormatting(text) {
  let result = text.trim();
  let changed = true;
  const wrappers = [
    ['**', '**'],
    ['__', '__'],
    ['*', '*'],
    ['_', '_'],
  ];

  while (changed) {
    changed = false;
    for (const [start, end] of wrappers) {
      if (
        result.startsWith(start) &&
        result.endsWith(end) &&
        result.length > start.length + end.length
      ) {
        result = result.slice(start.length, result.length - end.length).trim();
        changed = true;
      }
    }
  }

  return result;
}

function removeBoldFormatting(text) {
  let previous = null;
  let result = text;

  while (previous !== result) {
    previous = result;
    result = result.replace(/\*\*(.*?)\*\*/g, '$1');
  }

  previous = null;
  while (previous !== result) {
    previous = result;
    result = result.replace(/__(.*?)__/g, '$1');
  }

  return result;
}

function parseHeader(node) {
  const headerLevel = parseInt(getTagName(node).charAt(1), 10);
  let content = stripWrappingFormatting(
    parseInlineChildren(node).trim().replace(/\n+/g, ' '),
  );
  if (headerLevel >= 2) {
    content = removeBoldFormatting(content);
  }
  return '#'.repeat(headerLevel) + ' ' + content;
}

module.exports = {
  buildHeaderForRole,
  parseHeader,
};
