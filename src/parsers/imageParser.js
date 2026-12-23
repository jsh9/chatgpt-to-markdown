const { shouldIgnoreElement } = require('./elementDetector');

function isDecorativeImage(node) {
  if (shouldIgnoreElement(node) || /favicon/i.test(getSource(node))) {
    return true;
  }

  // Icons next to the text of a link
  const link = node.closest('a');
  return link !== null && link.textContent.trim().length > 0;
}

function getSource(node) {
  return node.getAttribute('src') || '';
}

function getDescription(node) {
  const alt = (node.getAttribute('alt') || '').replace(/\s+/g, ' ').trim();
  // ChatGPT uses the URL as the description of images from the web
  return alt.length === 0 || /^https?:\/\//.test(alt)
    ? 'Image'
    : alt.replace(/[[\]]/g, '\\$&');
}

function parseImage(node) {
  const source = getSource(node);
  if (source.length === 0 || isDecorativeImage(node)) {
    return '';
  }

  const description = getDescription(node);
  // These URLs are only valid within the current page
  if (/^(blob|data):/.test(source)) {
    return description === 'Image' ? '[Image]' : `[Image: ${description}]`;
  }

  return `![${description}](${source.replace(/\s/g, '%20')})`;
}

/**
 * Convert an element that only consists of images, plus labels that don't make
 * sense without the images (e.g., the total number of images). The same image
 * may be there several times, e.g., as a thumbnail.
 */
function parseImageGroup(node) {
  const seenSources = new Set();
  const images = [];

  node.querySelectorAll('img').forEach((image) => {
    const source = getSource(image);
    const markdown = parseImage(image);
    if (markdown.length > 0 && !seenSources.has(source)) {
      seenSources.add(source);
      images.push(markdown);
    }
  });

  return images.join('\n\n');
}

module.exports = {
  parseImage,
  parseImageGroup,
};
