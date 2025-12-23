#!/usr/bin/env node
const assert = require('assert');

function parseTags(text) {
  return (text || '')
    .split(/[,#]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function test(name, fn) {
  try {
    fn();
    console.log('\u2714', name);
  } catch (e) {
    console.error('\u2716', name);
    console.error(e.message || e);
    process.exitCode = 1;
  }
}

test('parses comma separated', () => {
  assert.deepStrictEqual(parseTags('a,b,c'), ['a', 'b', 'c']);
});

test('parses hashtags and commas', () => {
  assert.deepStrictEqual(parseTags('#a #b,#c'), ['a', 'b', 'c']);
});

test('trims and ignores empty entries', () => {
  assert.deepStrictEqual(parseTags('  a , , #b  '), ['a', 'b']);
});

console.log('All tag tests passed');
