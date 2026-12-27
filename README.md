# <img src="docs/icon.png" width="40" align="top" alt=""> Mutagen Sync

**See whether your Obsidian vault is syncing with your server, and pause or resume it with a click.**

[Mutagen](https://mutagen.io) keeps a folder the same on two computers, over SSH. If your vault lives on
your own server too, this plugin adds a dot to the status bar of Obsidian: its color shows the state of the sync,
and its menu controls it. After the setup you do not need a terminal for that.

For Obsidian on a computer; phones and tablets are not supported.

<p><picture>
  <source media="(max-width: 600px)" srcset="docs/mutagen-sync-narrow.webp">
  <img src="docs/mutagen-sync.webp" alt="The dot in the status bar is yellow: sync is paused. Click it and choose Resume. The dot turns green, and its tooltip says Mutagen: Sync running">
</picture></p>

## What the dot says

- **Green**: sync is on. It does not promise that every file is already copied: click the dot, and the menu
  says what Mutagen is doing, such as *scanning*, *connecting* or *watching* for new changes.
- **Yellow**: sync is paused.
- **Red**: Mutagen reports an error. Click the dot to read it.
- **Grey**: sync is not set up or not started, or Mutagen is not available. The menu says which.

## Your files

- **If a file was changed on both sides, the version in your vault wins** and the one on the server is lost.
  To keep both and decide yourself, choose the other mode in step 5 below.
- **Deletions go both ways**: a note deleted on one side is deleted on the other. Sync is not a backup.
- **Sync is paused when you close the vault, and stays paused when you open it again**, until you click **Resume**.
  If you also edit notes on the server, set *When closing the vault while syncing* to **Keep syncing**.
- Git folders and the window layout of Obsidian are not synced.

## Quick start

You need a server that you can log in to over SSH, with a key: when sync
resumes, there is nothing to ask you for a password. [No key yet?](docs/guide.md#ssh-with-a-password)

1. [Install Mutagen](https://mutagen.io/documentation/introduction/installation).
   With Homebrew: `brew install mutagen-io/mutagen/mutagen`
   On Linux the plugin may need [the full path](docs/guide.md#problems) to it.
2. Start its background process, the daemon, which does the syncing: `mutagen daemon start`.
   After a restart of the computer it has to be started again: choose **Start daemon in terminal** in the menu of the dot, or [make it start by itself](docs/guide.md#the-mutagen-daemon).
3. The plugin is not in the Obsidian catalog yet, so it is installed through another plugin.
   Install [BRAT](https://github.com/tfthacker/obsidian42-brat) from **Community plugins**, in its settings
   add the beta plugin `artemc/obsidian-mutagen-plugin`, and check that **Mutagen Sync** is enabled.
4. Make a copy of your vault, as before any new sync.
5. In the settings of Mutagen Sync, find **Config template** and change two things:
   - `user@host:/path/to/vault`: your server and a new folder on it. The folder above it must exist.
   - `two-way-resolved`, where the vault wins: replace it with `two-way-safe` to keep both versions of a file
     that was changed on both sides. [About the modes](docs/guide.md#the-config)
6. Click the grey dot and choose **Create mutagen.yml**, the config file. Click the dot again and choose **Start**.

The dot turns green. Check that your notes have appeared on the server.
They have not? See [Problems](docs/guide.md#problems).

Already have a `mutagen.yml` in the root of the vault? Skip step 5 and just choose **Start**.

Without BRAT: put `main.js`, `manifest.json` and `styles.css` from the
[latest release](https://github.com/artemc/obsidian-mutagen-plugin/releases/latest) into
`<vault>/.obsidian/plugins/mutagen-sync/` and enable the plugin.

## What you can do

- **Pause or resume at once**: right-click the dot.
- **See the details**: *Details…* shows both folders, how many files they have and what Mutagen is doing.
- **Run your own command** in the vault from the same menu. **Change or clear the default one**: it is meant for a vault
  that is a Git repository, and it can drop commits that you have not pushed.
  [Set it up](docs/guide.md#your-own-command)

## What it does not do

- It does not sync by itself: Mutagen does, and you install it separately.
- It does not start the Mutagen daemon by itself, only when you choose it in the menu.

## More

- [Guide](docs/guide.md): the config, SSH passwords, the daemon, settings, problems
- [Development](docs/development.md): build from source, tests, releases

Found a problem? [Open an issue](https://github.com/artemc/obsidian-mutagen-plugin/issues).

## License

MIT. Mutagen is a separate project with its own license; this plugin is not affiliated with it.

The background in the picture is a
[photo by Joseph Barrientos](https://unsplash.com/photos/xcC5ozHk_N8)
on [Unsplash](https://unsplash.com/license).
