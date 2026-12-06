// Desktop bridge regression: loads the real page with a stubbed Tauri v2 runtime.
// Node.js 22+ and Chrome/Chromium are required.
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {existsSync, mkdtempSync, readFileSync, rmSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const chromePath = process.env.CHROME_PATH || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].find(existsSync);
assert.ok(chromePath, 'Set CHROME_PATH to your Chrome/Chromium executable.');

const fixture = process.env.BOTW_TEST_SAVE || path.join(root, 'zelda-botw/game_data.sav');
const fixtureBytes = readFileSync(fixture);
const fixtureBase64 = fixtureBytes.toString('base64');
const profile = mkdtempSync(path.join(tmpdir(), 'botw-desktop-test-'));
const openedPath = '/tmp/botw-opened.sav';
const saveAsPath = '/tmp/botw-save-as.sav';

const stub = `
window.__TAURI_INTERNALS__ = {};
window.__TAURI__ = {
    core: {
        invoke: function(command, args){
            (window.__INVOKES__ = window.__INVOKES__ || []).push({command: command, args: args});
            if(command==='read_save_capture') return Promise.resolve(window.__NO_CAPTURE__ ? null : Array.from(Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII='), c=>c.charCodeAt(0))));
            return Promise.resolve('/tmp/botw-opened.sav.bak');
        }
    },
    dialog: {
        open: function(){
            return Promise.resolve(window.__OPEN_CANCELLED__ ? null : ${JSON.stringify(openedPath)});
        },
        save: function(){ return Promise.resolve(${JSON.stringify(saveAsPath)}); },
        confirm: function(){ return Promise.resolve(true); },
        message: function(message, options){
            (window.__MESSAGES__ = window.__MESSAGES__ || []).push({message: message, options: options});
            return Promise.resolve();
        }
    },
    fs: {
        readFile: function(filePath){
            window.__READ_PATH__ = filePath;
            return Promise.resolve(window.__FIXTURE_BYTES__);
        },
        writeFile: function(filePath, bytes, options){
            (window.__WRITES__ = window.__WRITES__ || []).push({
                path: filePath,
                length: bytes.length,
                options: options
            });
            return Promise.resolve();
        },
        copyFile: function(from, to){
            (window.__COPIES__ = window.__COPIES__ || []).push([from, to]);
            return Promise.resolve();
        }
    },
    opener: {
        openUrl: function(url){
            (window.__OPENED_URLS__ = window.__OPENED_URLS__ || []).push(url);
            return Promise.resolve();
        }
    },
    webview: {
        getCurrentWebview: function(){
            return {onDragDropEvent: function(){}};
        }
    }
};
window.__FIXTURE_BYTES__ = Uint8Array.from(atob(${JSON.stringify(fixtureBase64)}), function(c){ return c.charCodeAt(0); });
`;

const chrome = spawn(chromePath, [
    '--headless', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--force-device-scale-factor=1',
    '--window-size=1024,768', '--user-data-dir=' + profile, 'about:blank'
], {stdio: ['ignore', 'ignore', 'pipe']});
let socket;
const uncaught = [];
const deadline = setTimeout(() => {
    console.error('Desktop bridge test timed out.');
    chrome.kill();
    process.exitCode = 1;
}, 45000);

async function main(){
    const endpoint = await new Promise((resolve, reject) => {
        let stderr = '';
        chrome.stderr.on('data', data => {
            stderr += data;
            const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
            if(match) resolve(match[1]);
        });
        chrome.once('error', reject);
        chrome.once('exit', code => reject(new Error('Chrome exited: ' + code)));
    });
    const host = endpoint.replace(/^ws:/, 'http:').split('/devtools/')[0];
    const targets = await (await fetch(host + '/json/list')).json();
    socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
    await new Promise(resolve => socket.addEventListener('open', resolve, {once: true}));

    let sequence = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if(message.id){
            const request = pending.get(message.id);
            pending.delete(message.id);
            message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result);
        }
        if(message.method === 'Runtime.exceptionThrown') uncaught.push(message.params.exceptionDetails);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const id = ++sequence;
        pending.set(id, {resolve, reject});
        socket.send(JSON.stringify({id, method, params}));
    });
    const evaluate = async expression => {
        const result = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
        if(result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
        return result.result.value;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', {source: stub});

    const url = pathToFileURL(path.join(root, 'zelda-botw/index.html')).href;
    await send('Page.navigate', {url});
    let ready = false;
    for(let i = 0; i < 150; i++){
        ready = await evaluate('location.href===' + JSON.stringify(url) + ' && document.readyState==="complete" && !!window.__BOTW_DESKTOP__');
        if(ready) break;
        await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.ok(ready, 'Desktop bridge did not activate.');

    // Open through the native picker stub and wait for the editor.
    await evaluate('window.__BOTW_DESKTOP__.open()');
    assert.equal(await evaluate('window.__BOTW_DESKTOP__.getPath()'), openedPath);
    assert.equal(await evaluate('window.__READ_PATH__'), openedPath);
    assert.equal(await evaluate('getComputedStyle(document.getElementById("the-editor")).display'), 'block', 'Editor should be visible after open.');
    assert.equal(await evaluate('document.querySelectorAll(".item-number").length > 0'), true, 'Items should load.');
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('.nav-actions > button')).map(button=>button.getAttribute('data-tooltip'))`),['关闭','保存','另存为'],'Desktop action icons keep hover tooltips');
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('.nav-actions > button')).map(button=>button.textContent.trim())`),['','',''],'Desktop actions are icon-only');
    assert.equal(await evaluate(`document.getElementById('desktop-save-as').classList.contains('icon-only')`),true,'Save-as uses the icon-only action style');
    await evaluate('new Promise(resolve=>setTimeout(resolve,100))');
    assert.equal(await evaluate('!document.getElementById("save-capture").hidden'), true, 'Sibling screenshot is shown.');
    assert.ok((await evaluate('window.__INVOKES__')).some(entry => entry.command==='read_save_capture' && entry.args.path===openedPath), 'Capture lookup uses the opened save path.');

    // Modify a value, then overwrite the opened file.
    await evaluate('document.getElementById("number-rupees").value="4242"');
    await evaluate('window.__BOTW_DESKTOP__.save(false)');
    const firstWrite = (await evaluate('window.__WRITES__'))[0];
    assert.equal(firstWrite.path, openedPath);
    assert.equal(firstWrite.length, fixtureBytes.length);
    assert.deepEqual(firstWrite.options, {create: true, truncate: true});
    const backup = (await evaluate('window.__INVOKES__')).find(entry => entry.command === 'backup_file');
    assert.ok(backup, 'Overwriting the opened file must create a backup.');
    assert.equal(backup.args.path, openedPath);

    // Save-as writes a new file and becomes the new target.
    await evaluate('window.__BOTW_DESKTOP__.save(true)');
    const writes = await evaluate('window.__WRITES__');
    assert.equal(writes.length, 2);
    assert.equal(writes[1].path, saveAsPath);
    assert.equal(writes[1].length, fixtureBytes.length);
    assert.equal(await evaluate('window.__BOTW_DESKTOP__.getPath()'), saveAsPath);
    const invokesAfterSaveAs = await evaluate('window.__INVOKES__');
    assert.equal(invokesAfterSaveAs.filter(entry => entry.command === 'backup_file').length, 1, 'Save-as must not back up a new path.');

    await evaluate('BOTWMap.saveTrackFile(new Uint8Array([1,2,3,4]).buffer,"trackblock00.sav")');
    const trackerWrite=(await evaluate('window.__WRITES__')).at(-1);
    assert.equal(trackerWrite.path,saveAsPath,'Footprint export uses native save dialog');
    assert.equal(trackerWrite.length,4,'Footprint export writes the selected bytes');

    // Cancelling open keeps the current path; closing clears it.
    await evaluate('window.__OPEN_CANCELLED__=true');
    await evaluate('window.__BOTW_DESKTOP__.open()');
    assert.equal(await evaluate('window.__BOTW_DESKTOP__.getPath()'), saveAsPath);
    await evaluate('closeFile()');
    assert.equal(await evaluate('window.__BOTW_DESKTOP__.getPath()'), null);
    assert.equal(await evaluate('document.getElementById("save-capture").hidden'), true, 'Closing clears the screenshot.');

    // External links are handed to the system opener.
    await evaluate('document.querySelector("#tab-about a[href^=\\"https://github.com\\"]").click()');
    const openedUrls = await evaluate('window.__OPENED_URLS__');
    assert.ok(openedUrls && openedUrls.length === 1 && /^https?:/.test(openedUrls[0]), 'External links must use the opener.');

    assert.deepEqual(uncaught, [], 'No uncaught JavaScript errors');
    console.log('PASS desktop-bridge', path.basename(fixture), JSON.stringify({
        writes: writes.length,
        bytes: fixtureBytes.length,
        backup: true,
        saveAs: true
    }));
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
}).finally(() => {
    clearTimeout(deadline);
    if(socket) socket.close();
    chrome.kill();
    chrome.once('exit', () => rmSync(profile, {recursive: true, force: true}));
});
