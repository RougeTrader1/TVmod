const assert = require("assert");
const vm = require("vm");
const fs = require("fs");
const handlers = {};
const listen = (name, cb) => { handlers[name] = cb; };
const bar = {
  addEventListener: listen, setAttribute() {}, style: {},
  focus() { document.activeElement = bar; },
  getBoundingClientRect() { return { left: 10, width: 100 }; }
};
let playing = 0;
const video = {
  addEventListener: listen, duration: 200, readyState: 3, seekable: {length: 1},
  onplaying() { playing++; }
};
const button = { focus() { document.activeElement = button; } };
const elements = {
  "overlay-video": video, "overlay-player": {classList: {contains: () => true}},
  "overlay-status": {textContent: "Loading stream"}, "overlay-playpause": button,
  "overlay-controls": {contains: el => el === button}
};
const document = {
  activeElement: button, querySelector: () => bar, getElementById: id => elements[id]
};
vm.runInNewContext(fs.readFileSync(require.resolve("../player-fixes.js"), "utf8"),
  {document, window: {addEventListener: listen}, setTimeout: fn => fn()});
const key = keyCode => handlers.keydown({keyCode});
key(38);
assert.strictEqual(document.activeElement, bar);
handlers.click({clientX: 60});
assert.strictEqual(video.currentTime, 100);
key(37);
assert.strictEqual(video.currentTime, 70);
key(39);
assert.strictEqual(video.currentTime, 100);
key(40);
assert.strictEqual(document.activeElement, button);
video.seekable.length = 0;
handlers.click({clientX: 20});
assert.strictEqual(video.currentTime, 100);
video.seekable.length = 1;
function tick(t) { video.currentTime = t; handlers.timeupdate(); }
tick(0); tick(0); tick(10);
assert.strictEqual(playing, 0);
tick(10.25); tick(10.5);
assert.strictEqual(playing, 1);
console.log("Seek and playback recovery tests passed.");
