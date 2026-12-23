const { SELECTORS } = require('../constants');

function getLatex(element) {
  // Since late 2026, ChatGPT keeps the LaTeX source on a wrapper element
  const source = element.getAttribute('data-math-source');
  if (source !== null && source.trim().length > 0) {
    return source.trim();
  }

  const annotation = element.querySelector(
    'annotation[encoding="application/x-tex"]',
  );
  return annotation ? annotation.textContent.trim() : '';
}

function isDisplayMath(element) {
  const displayAttribute = element.getAttribute('data-math-display');
  if (displayAttribute !== null) {
    return displayAttribute !== 'false';
  }

  return (
    element.classList.contains('katex-display') ||
    element.querySelector('.katex-display, math[display="block"]') !== null
  );
}

/**
 * Convert a formula to markdown.
 *
 * @param {Element} element
 * @returns {string | null} `null` if `element` isn't a formula
 */
function parseMath(element) {
  if (!element.matches(SELECTORS.MATH)) {
    return null;
  }

  const latex = getLatex(element);
  if (latex.length === 0) {
    // The source isn't available. An approximation is better than nothing.
    const visual = element.querySelector('.katex-html') || element;
    return visual.textContent.trim();
  }

  return isDisplayMath(element) ? `\n\n$$\n${latex}\n$$\n\n` : `$${latex}$`;
}

module.exports = {
  parseMath,
};
