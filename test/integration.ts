// Integration test: plugin code + Obsidian stub + real mutagen.
// Run: npm run test:integration (needs mutagen in PATH).
import { execFileSync } from "child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { FileSystemAdapter, Menu, Modal, Notice } from "obsidian";
import MutagenSyncPlugin from "../src/main";

// Fake browser window: the plugin listens for beforeunload and closes the window itself.
let windowClosed = false;
(globalThis as any).window = { setTimeout, clearTimeout, close: () => { windowClosed = true; } };

// Own daemon, so the user's one is not touched. Short path: unix socket limit.
const root = mkdtempSync("/tmp/msi-");
process.env.MUTAGEN_DATA_DIRECTORY = join(root, "data");
const vault = join(root, "vault");
const remote = join(root, "remote");
mkdirSync(join(vault, ".obsidian/plugins/mutagen-sync"), { recursive: true });
mkdirSync(remote);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const mutagen = (...args: string[]) => execFileSync("mutagen", args, { cwd: vault, stdio: "pipe" }).toString();

let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
	const ok = actual === expected;
	if (!ok) failed++;
	console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${actual}${ok ? "" : ` (expected ${expected})`}`);
}

async function waitState(p: any, expected: string, ms = 10_000) {
	const end = Date.now() + ms;
	while (Date.now() < end && p.state !== expected) await sleep(100);
	return p.state;
}

const titles = (m: Menu) => m.items.map((i) => i.title).join(" | ");

async function clickMenu(p: any): Promise<Menu> {
	await p.domHandlers.click({});
	return Menu.last!;
}

async function main() {
	mutagen("daemon", "start");
	let layoutReady: () => void = () => {};
	const app = {
		vault: { adapter: new FileSystemAdapter(vault), on: () => ({}) },
		workspace: { onLayoutReady: (cb: () => void) => (layoutReady = cb) },
	};
	const p: any = new MutagenSyncPlugin(app as any, {} as any);
	await p.onload();
	p.settings.configTemplate = `sync:\n\tvault:\n\t\talpha: "."\n\t\tbeta: "${remote}"\n`;
	layoutReady();
	await p.refresh();
	check("no config", p.state, "noconfig");
	check("dot state without config", p.statusItems[0].dataset.state, "noconfig");

	let menu = await clickMenu(p);
	check("menu without config", titles(menu), "No mutagen config - click to create | Create mutagen.yml | Plugin settings…");
	await menu.items.find((i) => i.title === "Create mutagen.yml")!.click!();
	check("after Create", p.state, "stopped");
	p.domHandlers.contextmenu({ preventDefault() {} });
	await sleep(1000);
	check("right click when stopped: nothing", p.state, "stopped");

	menu = await clickMenu(p);
	check("menu when stopped", titles(menu), "Project not started | Details… | Start | Start in terminal | Plugin settings…");
	const start = menu.items.find((i) => i.title === "Start")!;
	await start.click!();
	check("after Start", await waitState(p, "running"), "running");
	check("monitor running", p.monitor !== null, true);

	mutagen("project", "pause");
	check("pause from terminal via monitor", await waitState(p, "paused"), "paused");
	await sleep(1500);
	check("still paused after more monitor updates", p.state, "paused");

	menu = await clickMenu(p);
	check("menu when paused", titles(menu), "Sync paused | vault: paused | Details… | Resume | Plugin settings…");
	const resume = menu.items.find((i) => i.title === "Resume")!;
	await resume.click!();
	check("after Resume", await waitState(p, "running"), "running");
	menu = await clickMenu(p);
	check("menu when running", titles(menu), "Sync running | vault: watching | Details… | Pause | Plugin settings…");

	// Right click toggles pause / resume only.
	const rightClick = () => p.domHandlers.contextmenu({ preventDefault() {} });
	rightClick();
	check("right click when running: paused", await waitState(p, "paused"), "paused");
	rightClick();
	check("right click when paused: resumed", await waitState(p, "running"), "running");

	// Closing the vault while syncing.
	const closeEvent = () => {
		const evt: any = { prevented: false, preventDefault() { this.prevented = true; } };
		p.domHandlers.beforeunload(evt);
		return evt;
	};

	check("close: default is pause without asking", p.settings.onClose, "pause");
	p.settings.onClose = "nothing";
	check("close, keep syncing: not blocked", closeEvent().prevented, false);
	check("close, keep syncing: state", p.state, "running");

	p.settings.onClose = "ask";
	Modal.last = null;
	let evt = closeEvent();
	check("close, ask: close blocked", evt.prevented, true);
	check("close, ask: prompt shown", Modal.last !== null, true);
	(Modal.last as any).choice = "cancel";
	Modal.last!.close();
	await sleep(200);
	check("close, ask, cancel: window stays", windowClosed, false);

	Modal.last = null;
	closeEvent();
	(Modal.last as any).choice = "pause";
	Modal.last!.close();
	check("close, ask, pause: paused", await waitState(p, "paused"), "paused");
	await sleep(200);
	check("close, ask, pause: window closed", windowClosed, true);

	mutagen("project", "resume");
	p.allowClose = false;
	check("resumed for next case", await waitState(p, "running"), "running");
	p.settings.onClose = "pause";
	evt = closeEvent();
	check("close, pause silently: not blocked", evt.prevented, false);
	check("close, pause silently: paused", await waitState(p, "paused"), "paused");

	// Custom command: runs through the shell in the vault root, output goes to a notice.
	p.settings.customCommand = "echo one > custom.txt && echo two";
	menu = await clickMenu(p);
	await menu.items.find((i) => i.title === "Run: echo one > custom.txt && echo two")!.click!();
	check("custom command ran in vault root", readFileSync(join(vault, "custom.txt"), "utf8"), "one\n");
	check("custom command output in notice", Notice.all[Notice.all.length - 1], "echo one > custom.txt && echo two: done\ntwo");
	p.settings.customCommand = "exit 3";
	menu = await clickMenu(p);
	await menu.items.find((i) => i.title === "Run: exit 3")!.click!();
	check("custom command failure in notice", Notice.all[Notice.all.length - 1].startsWith("exit 3: failed"), true);
	p.settings.customCommand = "  ";
	menu = await clickMenu(p);
	check("empty custom command hidden", titles(menu).includes("Run:"), false);

	// Mutagen reports "watching" and no error here, but nothing is copied.
	const config = (mode: string, beta: string) =>
		writeFileSync(join(vault, "mutagen.yml"), `sync:\n  vault:\n    mode: "${mode}"\n    alpha: "."\n    beta: "${beta}"\n`);
	const restart = async (mode: string, beta: string) => {
		mutagen("project", "terminate");
		config(mode, beta);
		await p.refresh();
		menu = await clickMenu(p);
		await menu.items.find((i) => i.title === "Start")!.click!();
	};
	const deep = join(root, "no/such/folder");
	await restart("two-way-safe", deep);
	check("missing parent folder: error", await waitState(p, "error"), "error");
	menu = await clickMenu(p);
	check("missing parent folder: menu", titles(menu).startsWith("Sync error | vault: watching, problems: 1 | Details… | Pause"), true);
	mkdirSync(join(root, "no/such"), { recursive: true });
	writeFileSync(join(vault, "new.md"), "new\n");
	check("parent folder created: running", await waitState(p, "running", 20_000), "running");
	check("parent folder created: copied", readFileSync(join(deep, "new.md"), "utf8"), "new\n");

	mutagen("project", "pause");
	writeFileSync(join(vault, "new.md"), "vault\n");
	writeFileSync(join(deep, "new.md"), "server\n");
	check("paused before conflict", await waitState(p, "paused"), "paused");
	mutagen("project", "resume");
	check("conflict: error", await waitState(p, "error"), "error");
	menu = await clickMenu(p);
	check("conflict: menu", titles(menu).includes("vault: watching, conflicts: 1"), true);
	rmSync(join(deep, "new.md"));
	check("conflict resolved: running", await waitState(p, "running", 25_000), "running");
	check("conflict resolved: vault copy kept", readFileSync(join(deep, "new.md"), "utf8"), "vault\n");

	p.onunload();
	check("monitor stopped", p.monitor, null);
}

main()
	.catch((e) => { failed++; console.error(e); })
	.finally(() => {
		try { mutagen("project", "terminate"); } catch {}
		try { mutagen("daemon", "stop"); } catch {}
		rmSync(root, { recursive: true, force: true });
		console.log(failed ? `FAILED: ${failed}` : "ALL OK");
		process.exit(failed ? 1 : 0);
	});
