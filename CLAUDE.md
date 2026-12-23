# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Build
```bash
npm run build
```
Builds the extension using webpack in production mode. Creates minified scripts in the `dist` folder.

### Testing
```bash
npm test
# or directly
npx jest
```
Runs unit tests using Jest with JSDOM environment for DOM testing.

### Code Formatting
```bash
npm run auto-format
```
Auto-formats JavaScript files in `src/` and `tests/` directories using Prettier.

### Install Dependencies
```bash
npm install
```

## Architecture

This is a Chrome/Edge browser extension that converts ChatGPT conversation pages to markdown format. The codebase follows a modular architecture with separation of concerns.

### Core Components

- **Main Entry Point**: `src/chatGptToMarkdown.js` - The main content script that extracts ChatGPT messages and converts them to markdown
- **Conversation Collector**: `src/utils/collectConversation.js` - Scrolls through the conversation, because ChatGPT only renders the turns close to the visible part of the page
- **Turn Store**: `src/utils/turnStore.js` - Puts together the whole conversation from the snapshots that the collector takes
- **Message Finder**: `src/utils/findMessages.js` - Finds the messages in the DOM
- **Element Parser**: `src/utils/parseElements.js` - Converts messages to markdown, with a header for each question and answer
- **Progress Overlay**: `src/utils/progressOverlay.js` - Shows the progress and a "cancel" button while scrolling
- **Node Parser**: `src/utils/parseNode.js` - Main orchestrator for converting DOM nodes to markdown
- **File Saver**: `src/utils/consoleSave.js` - Handles downloading the generated markdown file
- **Background Script**: `background.js` - Chrome extension background service worker

### Modular Parser Architecture

The parsing logic is organized into specialized modules under `src/parsers/`:

- **Element Detector**: `src/parsers/elementDetector.js` - Functions to detect who wrote a message, and page chrome to ignore
- **Header Parser**: `src/parsers/headerParser.js` - Handles message headers and markdown headers
- **Inline Parser**: `src/parsers/inlineParser.js` - Handles everything within a line of text, such as links and bold text
- **Image Parser**: `src/parsers/imageParser.js` - Handles images and image galleries
- **KaTeX Parser**: `src/parsers/katexParser.js` - Processes mathematical equations in KaTeX format
- **List Parser**: `src/parsers/listParser.js` - Handles ordered and unordered lists
- **Code Parser**: `src/parsers/codeParser.js` - Processes inline code and code blocks
- **Table Parser**: `src/parsers/tableParser.js` - Converts HTML tables to markdown
- **Block Quote Parser**: `src/parsers/blockQuoteParser.js` - Handles blockquote elements

### Shared Constants and Utilities

- **Constants**: `src/constants.js` - Central location for configuration values, element lists, and all the CSS selectors that depend on ChatGPT's DOM. If ChatGPT changes its page, start here.
- **Utilities**: `src/utils/` - Shared utility functions for string processing and cleaning

### Extension Structure

- **Manifest**: `manifest.json` - Chrome Extension Manifest v3 configuration
- **Webpack Config**: `webpack.config.js` - Builds content scripts for production
- **Icon Assets**: `icon_drawing_scripts/` - Extension icon files

### Testing

- **Test Files**: Located in `tests/` directory
- **Test Cases**: `tests/utils/test_cases/` contains HTML/markdown pairs for validation
- **Main Tests**:
  - `tests/utils/parseElements.test.js` - Tests element parsing logic
  - `tests/utils/collectConversation.test.js` - Tests scrolling, with a simulation of how ChatGPT renders conversations
  - `tests/utils/blockQuoteUtils.test.js` - Tests block quote handling

### Key Features

- Detects ChatGPT messages via `data-*` attributes, for the current DOM (`[data-turn-key]`, since September 2026) and the previous one (`[data-message-author-role]`)
- Collects long conversations by scrolling, and warns the user if something could not be read
- Handles various markdown elements: headers, lists, tables, code blocks, block quotes
- Supports keyboard shortcut: Alt+Shift+5 (Option+Shift+5 on macOS)
- Downloads conversations as `.md` files to user's Downloads folder

### Version Consistency

The codebase requires version consistency between `package.json` and `manifest.json`. The CI pipeline checks this automatically via `.github/workflows/check_package_and_manifest_versions.sh`.