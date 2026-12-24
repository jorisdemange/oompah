// Choosing a folder with the computer's own window. A web page is never told where a folder is; this server can ask.
import os from 'node:os';
import { spawn } from 'node:child_process';

// macOS: the open panel, kept above other windows (a plain `choose folder` can open behind the browser)
const MAC = `ObjC.import('AppKit');
function run([title, button, from]) {
  const app = $.NSApplication.sharedApplication, p = $.NSOpenPanel.openPanel; app.setActivationPolicy(1);
  p.canChooseFiles = false; p.canChooseDirectories = true; p.canCreateDirectories = true; p.allowsMultipleSelection = false;
  p.message = title; p.prompt = button; p.directoryURL = $.NSURL.fileURLWithPath(from); p.level = 8;
  app.activateIgnoringOtherApps(true); return p.runModal == 1 ? ObjC.unwrap(p.URL.path) : '';
}`;
// what comes from the page goes in as arguments or environment, never as part of a script
const WIN = `Add-Type -AssemblyName System.Windows.Forms; [Console]::OutputEncoding = [Text.Encoding]::UTF8
$d = New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description = $env:OOMPAH_TITLE; $d.SelectedPath = $env:OOMPAH_FROM
$top = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }
if ($d.ShowDialog($top) -eq 'OK') { [Console]::Out.Write($d.SelectedPath) }`;

const ways = (title, button, from) => process.env.OOMPAH_PICKER ? [[process.execPath, [process.env.OOMPAH_PICKER, title, button, from]]] // for tests: a script that prints a folder
  : process.platform === 'darwin' ? [['osascript', ['-l', 'JavaScript', '-e', MAC, title, button, from]]]
  : process.platform === 'win32' ? [['powershell', ['-NoProfile', '-STA', '-Command', WIN]]]
  : [['zenity', ['--file-selection', '--directory', `--title=${title}`, `--filename=${from}/`]], ['kdialog', ['--title', title, '--getexistingdirectory', from]]];

let open = null; // one window at a time: asking again replaces it
/** The folder chosen, '' if the window was closed, null if this computer has no such window. */
export async function pickFolder({ title, button, from = os.homedir() }) {
  if (open) open.kill();
  for (const [cmd, args] of ways(title, button, from)) {
    const got = await new Promise((ok) => {
      const c = open = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, env: { ...process.env, OOMPAH_TITLE: title, OOMPAH_FROM: from } }); let out = '';
      c.stdout.setEncoding('utf8'); c.stdout.on('data', (d) => { out += d; });
      c.on('error', () => ok(null)); c.on('close', () => { if (open === c) open = null; ok(out.replace(/\r?\n$/, '')); });
    });
    if (got !== null) return got;
  }
  return null;
}
export const closePicker = () => { if (open) open.kill(); };
