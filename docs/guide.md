# Guide

[Back to the README](../README.md)

## The config

The plugin works with a [Mutagen project](https://mutagen.io/documentation/orchestration/projects):
a file `mutagen.yml` in the root of the vault. If there is none, the menu of the dot offers to create it
from **Config template** in the settings:

```yaml
sync:
  defaults:
    mode: "two-way-resolved"
    ignore:
      vcs: true
      paths:
        - ".obsidian/workspace*.json"
  vault:
    alpha: "."
    beta: "user@host:/path/to/vault"
```

- `alpha` is your vault, `beta` is the folder on the server.
- `mode` decides what happens when a file was changed on both sides. With `two-way-resolved` the version
  from the vault replaces the one on the server. With `two-way-safe` Mutagen keeps both
  versions where they are and reports a conflict. The dot stays green, but the menu shows how many conflicts there are,
  and **Details…** shows more. To resolve one, copy what you need and delete the file on the side that should lose.
  [All modes](https://mutagen.io/documentation/synchronization/)
- `vcs: true` leaves out Git folders, `paths` leaves out the window layout of Obsidian.
  The rest of `.obsidian` is synced, with the settings of your plugins and any keys that they keep there.

Obsidian does not show `mutagen.yml` in the file list. After it is created, change it in a text editor.
Changing the template does not change a file that already exists.

Mutagen reads the file only when a project starts. To apply a change, run in the root of the vault:

```sh
mutagen project terminate
mutagen project start
```

## SSH with a password

The plugin runs Mutagen without a terminal, so nothing can ask you for a password. **Start** then fails
right away and tells you why. You can:

- set up a key, so that starting and reconnecting never ask: `ssh-copy-id user@host`.
  If the key has a passphrase, keep it in ssh-agent or in the macOS Keychain;
- or choose **Start in terminal** in the menu and type the password there. This is only for the first start:
  **Resume** cannot ask for a password, so for everyday use set up a key.

## The Mutagen daemon

Mutagen syncs in a background process, the daemon. The plugin does not start it by itself: a daemon started
from Obsidian keeps running after Obsidian closes, and the system then shows Obsidian as running in the background.

- **macOS and Windows**: let it start at every login. The daemon must be stopped while you do this:

  ```sh
  mutagen daemon stop
  mutagen daemon register
  mutagen daemon start
  ```

- **Linux**: Mutagen has no `register` command there. Add `mutagen daemon start` to the programs that your
  desktop starts at login, with the full path to `mutagen` (`command -v mutagen` prints it).
- **Any system**: when the menu says *Mutagen daemon not running*, choose **Start daemon in terminal**.

The daemon remembers your project. Once it runs, the dot shows the state from before the restart:
if it is yellow, choose **Resume**.

## Closing the vault

**When closing the vault while syncing** in the settings:

| Choice | What happens |
|---|---|
| Pause without asking | The project is paused. This is the default |
| Ask | A window asks whether to pause, close without pausing or stay |
| Keep syncing | Nothing is paused; Mutagen goes on without Obsidian |

A paused project stays paused when you open the vault again: choose **Resume**. While it is paused, do not edit
the same note on both sides: with `two-way-resolved`, after **Resume** only the version from the vault is left.

## Your own command

The menu has one item for a shell command of your own, *Run: ...*. It runs in the root of the vault, and a
notice shows its output. It has two minutes and cannot ask questions.

The default is `git fetch && git reset origin/main`, for a vault that is also a Git repository.
It moves your branch to what is on the remote and leaves your files as they are, but **commits that you have not
pushed drop out of the branch**. Set your own command in **Custom command**, or clear the field to hide the item.

## Other settings

| Setting | What it does |
|---|---|
| Mutagen path | A name or a full path. A name is looked up in `PATH`, `~/.local/bin`, `~/go/bin`, `/usr/local/bin` and `/opt/homebrew/bin` |
| Project file | The name of the config, `mutagen.yml` by default |
| Watch status in background | On: the dot changes at once, through one `mutagen sync monitor` process. Off: it is updated when you open the menu, after commands and when the config changes |
| Terminal command | The terminal for *Start in terminal*. Empty: Terminal on macOS, `x-terminal-emulator` on Linux, `cmd` on Windows. Example: `kitty sh -c {command}` |
| Debug log | Writes Mutagen calls and state changes to `debug.log` in the plugin folder. Off by default |

## Problems

| What you see | What to do |
|---|---|
| mutagen not available | Check that `mutagen version` works in a terminal, then set the full path in **Mutagen path**. With Homebrew on Linux it is usually `/home/linuxbrew/.linuxbrew/bin/mutagen` |
| Mutagen daemon not running | Choose **Start daemon in terminal**, or see [above](#the-mutagen-daemon) |
| SSH seems to ask for a password | See [SSH with a password](#ssh-with-a-password) |
| The dot is green, but nothing is copied | Choose **Details…** and look for *problems*. The usual reason: the folder above the one in `beta` does not exist on the server |
| Could not open a terminal | Set **Terminal command** |

For anything else turn on **Debug log**, repeat the action and look at `debug.log`.
Before you attach it to an issue, remove server names and paths from it.
