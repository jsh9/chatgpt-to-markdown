const getHorizontalRules = require('./getHorizontalRules');

function cleanUpString(inputString) {
  return cleanUpLines(removeLeadingHorizontalRule(inputString)).trim() + '\n';
}

function removeLeadingHorizontalRule(inputString) {
  const horizontalRule = getHorizontalRules();
  return inputString.startsWith(horizontalRule)
    ? inputString.substring(horizontalRule.length)
    : inputString;
}

/**
 * Trim each line and remove redundant empty lines, but don't touch code blocks.
 */
function cleanUpLines(inputString) {
  const outputLines = [];
  let openFence = null; // the "```" of the code block that we're in

  for (const line of inputString.split('\n')) {
    const fence = /^`{3,}/.exec(line);

    if (openFence !== null) {
      outputLines.push(line);
      // The closing fence is as long as the opening fence, with nothing after
      if (line.trimEnd() === openFence) {
        openFence = null;
      }
    } else if (fence !== null) {
      outputLines.push(line.trimEnd());
      openFence = fence[0];
    } else {
      const trimmed = trimLine(line);
      const previous = outputLines[outputLines.length - 1];
      if (trimmed.length > 0 || previous !== '') {
        outputLines.push(trimmed);
      }
    }
  }

  return outputLines.join('\n');
}

function trimLine(line) {
  const rightTrimmed = line.trimEnd();

  // The indentation is only meaningful for lists and block quotes
  return /^\s*([-*]\s|\d+\.\s|>)/.test(rightTrimmed)
    ? rightTrimmed
    : rightTrimmed.trimStart();
}

module.exports = cleanUpString;
