const CONSTANTS = {
  HORIZONTAL_RULE: '----------\n\n',
  // Elements that flow within a line of text, i.e., that must not be followed
  // by a blank line in the markdown output.
  INLINE_ELEMENTS: [
    'A',
    'ABBR',
    'B',
    'BR',
    'BUTTON',
    'CITE',
    'CODE',
    'DEL',
    'EM',
    'FONT',
    'I',
    'IMG',
    'INPUT',
    'INS',
    'KBD',
    'LABEL',
    'MARK',
    'Q',
    'S',
    'SAMP',
    'SMALL',
    'SPAN',
    'STRIKE',
    'STRONG',
    'SUB',
    'SUP',
    'U',
    'VAR',
  ],
  // Elements that never carry any conversation content
  IGNORED_ELEMENTS: [
    'NOSCRIPT',
    'SCRIPT',
    'SELECT',
    'STYLE',
    'SVG',
    'TEMPLATE',
    'TEXTAREA',
    'TIME',
  ],
  HEADER_ELEMENTS: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'],
  SPACES_PER_LEVEL: 3,

  // All the assumptions about ChatGPT's DOM live here. ChatGPT's class names
  // are mostly build hashes (e.g., "Paragraph-kKnbIo"), so prefer attributes.
  SELECTORS: {
    // One turn of the conversation. Turns are mounted and unmounted as the
    // user scrolls.
    //  - `data-turn-key`: since September 2026; holds a question + its answer
    //  - the others: 2025 to mid-2026; holds either a question or an answer
    TURN: [
      '[data-turn-key]',
      '[data-turn-id-container]',
      '[data-turn-id]',
      '[data-testid^="conversation-turn-"]',
    ].join(', '),

    // Candidates for a message; see `getMessageRole()` for the actual role
    MESSAGE: [
      '[data-chatgpt-search-unit-key]',
      '[data-content-search-unit-key]',
      '[data-response-body]',
      '[data-user-message-bubble]',
      '[data-message-role]',
      '[data-message-author-role]',
    ].join(', '),

    THREAD_SCROLLER: '.thread-scroll-container',

    // Page chrome that lives inside of a message
    IGNORED: [
      '[hidden]',
      '[aria-hidden="true"]',
      '.sr-only',
      '[data-markdown-copy="exclude"]',
      '[data-markdown-text-tone="tertiary"]',
      '[data-footnote-backref]',
      '.turn-action-controls',
      '[role="separator"]',
      '[role="tooltip"]',
    ].join(', '),

    CODE_BLOCK: [
      'pre',
      '[data-markdown-copy="code-block"]',
      '[data-code-block]',
      '.cm-editor',
    ].join(', '),
    CODE_PREVIEW: '[data-code-block-preview], [data-code-block-preview-pane]',
    INLINE_CODE: 'code, [data-markdown-copy="inline-code"]',

    MATH: '[data-math-source], .katex-display, .katex',

    IMAGE_GROUP: [
      '[data-testid="generated-image-gallery"]',
      '[class*="imagegen-image"]',
      '[class*="search-image"]',
    ].join(', '),
  },
};

module.exports = CONSTANTS;
