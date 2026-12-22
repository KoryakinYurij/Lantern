'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function build(sceneFile, outputFile) {
  const sources = [path.join(__dirname, 'engine.js'), sceneFile].map(file => {
    const source = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    // Parse as a classic script, the same format as the browser executes.
    new vm.Script(source, { filename: file });
    return source;
  });
  const shell = fs.readFileSync(path.join(__dirname, 'player.html'), 'utf8');
  const marker = '__LANTERN_SOURCES__';
  if (shell.split(marker).length !== 2) throw Error('player.html must have one source marker');
  // Keep the text out of HTML parsing without changing JS literals, template strings or comments.
  const payload = JSON.stringify(sources).replace(/</g, '\\u003c');
  const html = shell.replace(marker, () => payload);

  const handle = fs.openSync(outputFile, 'wx');
  try {
    fs.writeFileSync(handle, html, 'utf8');
  } finally {
    fs.closeSync(handle);
  }
  console.log(path.resolve(outputFile));
}

if (process.argv.length !== 4) {
  console.error('Usage: node kit/build.cjs <scene.js> <new-film.html>');
  process.exitCode = 2;
} else {
  try {
    build(...process.argv.slice(2));
  } catch (error) {
    console.error(`Lantern build: ${error.message}`);
    process.exitCode = 1;
  }
}
