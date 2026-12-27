# Guide

[Back to the README](../README.md)

## The config

The plugin works with a [Mutagen project](https://mutagen.io/documentation/orchestration/projects):
a file `mutagen.yml` in the root of the vault. If there is none, the menu of the dot offers to create it
from **Config template** in the settings:

```yaml
sync:
  defaults:
    mode: "two-way-safe"
    ignore:
      vcs: true
      paths:
        - ".obsidian/workspace*.json"
  vault:
    alpha: "."
    beta: "user@host:/path/to/vault"
```

- `alpha` is your vault, `beta` is the folder on the server.
- `mode` decides what happens when a file was changed on both sides. With `two-way-safe` Mutagen keeps both
  versions where they are and reports a conflict: the dot turns red, the menu shows how many conflicts there are, and
  **Details…** shows more. To resolve one, copy what you need and delete the file on the side that should lose.
  With `two-way-resolved` there are no conflicts: the version from the vault replaces the one on the server.
  Plugin versions before 0.1.13 had this mode in the template. [All modes](https://mutagen.io/documentation/synchronization/)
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
the same note on both sides, or you get a conflict; with `two-way-resolved` only the version from the vault is left.

## Your own command

Type a shell command in **Custom command** in the settings, for example `git pull` if the vault is also a Git
repository. The menu then has the item *Run: ...*. The command runs in the root of the vault, and a notice shows its
output. It has two minutes and cannot ask questions. An empty field hides the item.

## Other settings

| Setting | What it does |
|---|---|
| Mutagen path | A name or a full path. A name is looked up in `PATH`, `~/.local/bin`, `~/go/bin`, `/usr/local/bin`, `/opt/homebrew/bin` and `/home/linuxbrew/.linuxbrew/bin` |
| Project file | The name of the config, `mutagen.yml` by default |
| Watch status in background | On: the dot changes at once, through one `mutagen sync monitor` process. Off: it is updated when you open the menu, after commands and when the config changes |
| Terminal command | The terminal for *Start in terminal*. Empty: Terminal on macOS, `x-terminal-emulator` on Linux, `cmd` on Windows. Example: `kitty sh -c {command}` |
| Debug log | Writes Mutagen calls and state changes to `debug.log` in the plugin folder. Off by default |

## Problems

| What you see | What to do |
|---|---|
| mutagen not available | Check that `mutagen version` works in a terminal, then set the full path in **Mutagen path** |
| Mutagen daemon not running | Choose **Start daemon in terminal**, or see [above](#the-mutagen-daemon) |
| SSH seems to ask for a password | See [SSH with a password](#ssh-with-a-password) |
| *problems* in the menu | Choose **Details…** to read them. If nothing is copied at all, the usual reason is that the folder above the one in `beta` does not exist on the server |
| *conflicts* in the menu | Files were changed on both sides, see [above](#the-config) |
| Could not open a terminal | Set **Terminal command** |

For anything else turn on **Debug log**, repeat the action and look at `debug.log`.
Before you attach it to an issue, remove server names and paths from it.
