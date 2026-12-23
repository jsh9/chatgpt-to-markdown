# chatgpt-to-markdown

This is a Chrome and Edge extension to download the ChatGPT Q&A page into a markdown file.

## 1. Key Features

- **🧮 Perfect Math Formula Parsing**: Advanced KaTeX support that correctly handles mathematical equations - even fixes ChatGPT's own math formula parsing bugs
- **📋 Complex Markdown Support**:
  - Tables with complex cell content
  - Nested lists (ordered and unordered)
  - Multi-level blockquotes
  - Code blocks with syntax highlighting preservation
  - Inline code formatting
- **🎯 Smart Content Detection**: Automatically identifies and properly formats different types of ChatGPT content
- **⚡ One-Click Export**: Simple keyboard shortcut (`Alt+Shift+5`) or toolbar button click
- **🔧 Robust Processing**: Handles edge cases and maintains formatting integrity across different ChatGPT UI updates

## 2. Installation

To install it from the Chrome Web Store, go to this URL: https://chrome.google.com/webstore/detail/chatgpt-to-markdown/ajogklnjecgpjfalkokkencdlbnhiohb

(Extensions on the Chrome Web Store can also be directly installed to Edge too.)

Alternatively, if you'd like to use this extension in the developer mode, following the steps below to install it:

1. Download this extension. You can choose either options:
    * Download the latest stable release from the [Releases](https://github.com/jsh9/chatgpt-to-markdown/releases) page
    * Clone this repository (which may contain newer-than-stable features). [Here](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository) is how to clone a Github repository.

2. Manually load the downloaded/cloned files into the browser:
    * [Chrome](https://developer.chrome.com/docs/extensions/mv3/getstarted/development-basics/#load-unpacked)
    * [Edge](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/getting-started/extension-sideloading)

## 3. How to use

Navigate to ChatGPT, and to the conversation that you'd like to save as markdown.

Then click on the icon of this extension, or use the following keyboard shortcut:
- Windows and Linux: `Alt + Shift + 5`
- macOS: `Option + Shift + 5`

A markdown file will automatically be saved to your `Downloads` folder.

ChatGPT only loads and renders the messages that are close to the visible part of the page. Therefore, this extension scrolls through the whole conversation before it saves the file. This may take a while for long conversations. Please keep the tab open and visible in the meantime.

### 3.1. Privacy

This extension only reads the page that you're looking at, and only when you click on its icon (or use the keyboard shortcut). It doesn't send any data anywhere.

### 3.2. Known limitations

- Images that ChatGPT generates are exported as a placeholder (such as `[Image: ...]`) if their URLs are only valid within the current page
- Attached files, and content in embedded frames (such as deep research reports), are not exported

## 4. Local debugging and testing (for developers)

You can clone this repository, make small tweaks to it (if you code Javascript) as you'd like.

### 4.1. Building the project

To install and lock the dependencies, run:

```bash
npm install
```

To build the code, run:

```bash
npm run build
```

### 4.2. Testing

To run unit tests, first install dependencies, and then:

```bash
npx jest
```

### 4.3 Auto-format code

Run this command in the terminal:

```bash
npm run auto-format
```

And then check the file diffs.

### 4.4. CI/CD

Every pull request will trigger a CI/CD pipeline run, the steps of which are defined in [`./.github/workflows/pipeline.yml`](./.github/workflows/pipeline.yml).

The pipeline automatically checks for the following:
- The package version (in `package.json`) is consistent with the locked-down version (in `package-lock.json`)
- Versions in `manifest.json` and `package.json` are consistent
- The unit tests can all pass
- The minified script in `dist` is up to date with the code in `src`
- The code sytles are correct (running [Prettier](https://prettier.io/) does not product any file diff)

## 5. Acknowledgement

- The core code is adapted from code files in https://github.com/ryanschiang/chatgpt-export
  + The original license is included on the top of the files, if they are partially or fully from the original repository
- ChatGPT helped draw the icon of this extension
  + The folder [icon_drawing_scripts](./icon_drawing_scripts/) contains the chat transcript, the Python script for drawing the icon, and all draft icons
