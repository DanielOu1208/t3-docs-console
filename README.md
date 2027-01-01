# T3 Docs console

An unofficial custom frontend that disguises the T3 Code desktop app as a Google Docs tab.

![An agent editing a document, with its steps as margin comments and one suggestion waiting for an answer](images/suggestion.png)

- Each thread is a document. Your messages are headings, and the agent writes the page under them.
- The agent is an anonymous animal. Its steps show up as comments in the margin, with its to-do list in a small card below them.
- Approvals are suggestions: ✓ accepts, ✗ declines.
- The toolbar formats your message, picks the model and switches between **Editing** (full access) and **Suggesting** (asks first).
- Files, changes, the terminal and the browser open from the icons on the right.

Someone walking past sees a document. Someone reading it sees Anonymous Capybara running your tests.

## Look busy

Press **⌘.** (Ctrl+. on Linux) or click the logo. The window turns into a real-looking planning document, and your agents keep working. Do it again to come back.

![The planning document that covers the window](images/look-busy.png)

It replaces only the window's contents. Your threads, agents and settings stay as they are, and the app keeps its own name and icon in the Dock.

## Install

You need macOS or Linux, about 6 GB of free space, and the T3 Code desktop app on the version in [t3code-version](t3code-version). Check yours in **About T3 Code**.

> A custom frontend runs with the desktop app's permissions. It can read your conversations and run commands, so install one only if you trust its code.

1. Install [Vite+](https://viteplus.dev/guide/), then open a new terminal.

   ```sh
   curl -fsSL https://vite.plus | bash
   ```

2. Get this repo and run the installer. It downloads T3 Code's source, adds the theme and builds it, which takes a few minutes. It asks once for your name.

   ```sh
   git clone https://github.com/DanielOu1208/t3-docs-console.git
   cd t3-docs-console
   ./install.sh
   ```

3. In T3 Code, open **View → Use Custom Frontend…**, paste the path the installer printed, and choose **Trust and Use**.

To go back, choose **View → Restore Bundled Frontend**.

To change your name, edit `name.txt` and run `./install.sh` again.

## When T3 Code updates

The theme has to match the installed app. Once this repo supports the new version, run `git pull` and `./install.sh`. Until then, go back to the bundled frontend if something looks broken.

## How it works

- [docs/](docs) holds the theme: its components, styles and fonts.
- [t3code.patch](t3code.patch) holds the small edits that connect it to T3 Code's web app.
- [install.sh](install.sh) puts both on top of T3 Code's source and builds it.

There are also [Lucky Star](https://github.com/DanielOu1208/lucky-star-console) and [Neon Genesis Evangelion](https://github.com/DanielOu1208/nerv-console) versions.

## Credits and licenses

The code is under the [MIT License](LICENSE). The fonts keep their own licenses, and the copies sit next to them in [docs/fonts](docs/fonts): Google Sans and Roboto Mono under the SIL Open Font License, and a subset of Material Symbols under the Apache License 2.0.

This is a parody. It is based on the [T3 Code](https://github.com/pingdotgg/t3code) source code but is not affiliated with, endorsed by or maintained by T3 Tools, Inc. or Google. Google Docs is a trademark of Google LLC.
