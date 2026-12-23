const CONSTANTS = require('../constants');

function getSpaces(level) {
  if (level === undefined) {
    throw new Error('Please pass in `level` to `getSpaces()`');
  }

  // Multiply the level by 3 to get the number of spaces
  // We use 3 instead of 2 or 4 here, because:
  //    * 2 only sufficient for adding a level for unordered list
  //      (for ordered list, we need at least 3)
  //    # 4 is too much because it sometimes creates a quoted code block
  const numSpaces = level * CONSTANTS.SPACES_PER_LEVEL;

  // Create a new string with the specified number of spaces
  return ' '.repeat(numSpaces);
}

function getListItems(node) {
  return Array.from(node.children).filter((child) => child.tagName === 'LI');
}

function parseOrderedList(node, level, parseNodeFn) {
  const spaces = getSpaces(level);
  const items = getListItems(node).map(
    (item, i) =>
      `${spaces}${node.start + i}. ${parseNodeFn(item, level + 1)}\n`,
  );
  return '\n' + items.join('') + '\n';
}

function parseUnorderedList(node, level, parseNodeFn) {
  const spaces = getSpaces(level);
  const items = getListItems(node).map(
    (item) => `${spaces}- ${parseNodeFn(item, level + 1)}\n`,
  );
  return '\n' + items.join('') + '\n';
}

/** Convert the definitions of the footnotes at the end of a message. */
function parseFootnotes(node, parseNodeFn) {
  return Array.from(node.querySelectorAll('ol > li'))
    .map((item, i) => {
      const match = /fn-(.+)$/.exec(item.id);
      const label = match ? match[1] : i + 1;
      return `[^${label}]: ${parseNodeFn(item, 0).trim()}\n\n`;
    })
    .join('');
}

module.exports = {
  parseOrderedList,
  parseUnorderedList,
  parseFootnotes,
};
