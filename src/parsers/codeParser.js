const { SELECTORS } = require('../constants');
const { isElement, getTagName } = require('./elementDetector');

// Names that ChatGPT displays => names that markdown renderers understand
const LANGUAGE_ALIASES = {
  'c++': 'cpp',
  'c#': 'csharp',
  'f#': 'fsharp',
  'objective-c': 'objectivec',
  'plain text': 'text',
  plaintext: 'text',
};

/** Get the text of a node, taking line breaks (<br>) into account. */
function getTextWithLineBreaks(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }

  if (!isElement(node)) {
    return '';
  }

  if (getTagName(node) === 'BR') {
    return '\n';
  }

  return Array.from(node.childNodes).map(getTextWithLineBreaks).join('');
}

function longestBacktickRun(text) {
  const runs = text.match(/`+/g) || [];
  return Math.max(0, ...runs.map((run) => run.length));
}

function parseInlineCode(node) {
  const code = node.textContent;
  if (code.length === 0) {
    return '';
  }

  const maxRun = longestBacktickRun(code);
  if (maxRun === 0) {
    return '`' + code + '`';
  }

  const fence = '`'.repeat(maxRun + 1);
  return `${fence} ${code} ${fence}`;
}

/** Get the element that holds the source code of a code block. */
function findCodeSource(block) {
  return block.matches('.cm-content')
    ? block
    : block.querySelector('.cm-content') ||
        block.querySelector('code') ||
        block.querySelector('[data-code-block-source]');
}

/** Get the full source code that ChatGPT's own "copy" button would copy. */
function getCopyText(block) {
  const holder = block.hasAttribute('data-markdown-copy-text')
    ? block
    : block.querySelector('[data-markdown-copy-text]');
  return holder ? holder.getAttribute('data-markdown-copy-text') : '';
}

function getCode(block, source) {
  const copyText = getCopyText(block);
  if (copyText) {
    return copyText;
  }

  if (!source) {
    return getTextWithLineBreaks(block);
  }

  const lines = Array.from(source.querySelectorAll('.cm-line'));
  if (lines.length > 0) {
    return lines.map((line) => line.textContent).join('\n');
  }

  return getTextWithLineBreaks(source);
}

/** Find the first piece of text in the header of a code block. */
function findHeaderText(node, source) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent.trim();
  }

  if (
    !isElement(node) ||
    node === source ||
    ['BUTTON', 'SVG'].includes(getTagName(node)) ||
    node.matches(SELECTORS.CODE_PREVIEW)
  ) {
    return '';
  }

  for (const child of Array.from(node.childNodes)) {
    const text = findHeaderText(child, source);
    if (text.length > 0) {
      return text;
    }
  }

  return '';
}

function getLanguage(block, source) {
  let language = '';

  if (source) {
    const match = /\blanguage-([^\s]+)/.exec(source.getAttribute('class'));
    language =
      source.getAttribute('data-language') ||
      (match && match[1]) ||
      findHeaderText(block, source);
  }

  language = language.trim().toLowerCase();
  language = LANGUAGE_ALIASES[language] || language.replace(/\s+/g, '-');
  return /^[\w+#.-]{1,30}$/.test(language) ? language : '';
}

function parseCodeBlock(block) {
  const source = findCodeSource(block);
  const code = getCode(block, source)
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/^\n+/, '')
    .trimEnd();

  // The fence must be longer than any other fence within the code
  const fence = '`'.repeat(Math.max(3, longestBacktickRun(code) + 1));
  return `${fence}${getLanguage(block, source)}\n${code}\n${fence}\n`;
}

/**
 * Whether some lines of a code block can't be read. ChatGPT only renders the
 * visible lines of long code blocks, and leaves a "gap" for all the others.
 */
function isTruncatedCodeBlock(block) {
  return !getCopyText(block) && block.querySelector('.cm-gap') !== null;
}

module.exports = {
  parseInlineCode,
  parseCodeBlock,
  isTruncatedCodeBlock,
};
