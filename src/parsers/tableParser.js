const { parseInlineChildren } = require('./inlineParser');

function parseTableCell(node) {
  return parseInlineChildren(node)
    .trim()
    .replace(/\|/g, '\\|')
    .replace(/\s*\n\s*/g, '<br>');
}

function buildTableRow(cells) {
  return `| ${cells.join(' | ')} |\n`;
}

function parseTable(node) {
  const rows = Array.from(node.querySelectorAll('tr'))
    .filter((row) => row.closest('table') === node)
    .map((row) =>
      Array.from(row.children)
        .filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
        .map(parseTableCell),
    )
    .filter((cells) => cells.length > 0);

  if (rows.length === 0) {
    return '';
  }

  // Markdown tables always need a header row
  const [headerCells, ...bodyRows] = rows;
  return (
    buildTableRow(headerCells) +
    buildTableRow(headerCells.map(() => '---')) +
    bodyRows.map(buildTableRow).join('')
  );
}

module.exports = {
  parseTable,
};
