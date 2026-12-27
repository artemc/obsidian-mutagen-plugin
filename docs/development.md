# Development

[Back to the README](../README.md)

You need Node.js 20 or later.

```sh
npm install
npm run dev               # rebuild main.js on changes, without checking types
npm run build             # check types and build main.js
npm run test:integration  # run the plugin against a real mutagen; it must be in PATH
```

To try a build, copy `main.js`, `manifest.json` and `styles.css` to
`<vault>/.obsidian/plugins/mutagen-sync/` and reload Obsidian.

## Releasing

For maintainers:

```sh
npm version patch        # also updates manifest.json and versions.json
git push --follow-tags
```

GitHub Actions builds the plugin and attaches `main.js`, `manifest.json` and `styles.css` to the release.
