const { SELECTORS } = require('./constants');
const { isTruncatedCodeBlock } = require('./parsers/codeParser');
const collectConversation = require('./utils/collectConversation');
const consoleSave = require('./utils/consoleSave');
const createProgressOverlay = require('./utils/progressOverlay');
const findMessages = require('./utils/findMessages');
const parseElements = require('./utils/parseElements');

// Prevent running twice at the same time if the user clicks repeatedly
const RUNNING_FLAG = '__chatGptToMarkdownIsRunning';

async function exportConversation() {
  const overlay = createProgressOverlay();
  let conversation;

  try {
    conversation = await collectConversation({
      onProgress: overlay.update,
      isCancelled: overlay.isCancelled,
    });
  } finally {
    overlay.remove();
  }

  if (overlay.isCancelled()) {
    return;
  }

  const messages = conversation.turns.flatMap(findMessages);
  const markdown = parseElements(messages);

  if (markdown.trim().length === 0) {
    alert(
      'ChatGPT to Markdown: No messages found on this page.\n\n' +
        'If you do see messages, ChatGPT may have changed its page again. ' +
        'Please report it at https://github.com/jsh9/chatgpt-to-markdown/issues',
    );
    return;
  }

  consoleSave(console, 'md');
  console.save(markdown);

  const hasTruncatedCode = messages.some((message) =>
    Array.from(message.querySelectorAll(SELECTORS.CODE_BLOCK)).some(
      isTruncatedCodeBlock,
    ),
  );
  if (!conversation.isComplete || hasTruncatedCode) {
    alert(
      'ChatGPT to Markdown: The file was saved, but some parts of the ' +
        'conversation could not be read. Please check the file, or try again.',
    );
  }
}

(async function chatGptToMarkdown() {
  if (window[RUNNING_FLAG]) {
    return;
  }

  window[RUNNING_FLAG] = true;
  try {
    await exportConversation();
  } catch (error) {
    alert(`ChatGPT to Markdown: Something went wrong.\n\n${error}`);
    throw error;
  } finally {
    window[RUNNING_FLAG] = false;
  }
})();
