import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../lib/bespoke-finishes.ts', import.meta.url), 'utf8');
const loadedModule = {exports:{}};
new Function('module','exports',ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(loadedModule,loadedModule.exports);
const { finishOptions, finishCategories, finishLabel } = loadedModule.exports;

test('all finish categories have the expected options and unique IDs', () => {
  assert.deepEqual(finishCategories.map(c=>c.label),['Tolex','Faux Skins','Japanese Patterns']);
  assert.equal(finishOptions.length,13);
  assert.equal(new Set(finishOptions.map(o=>o.id)).size,13);
  assert.equal(finishOptions.filter(o=>o.category==='tolex').length,7);
  assert.equal(finishOptions.filter(o=>o.category==='faux-skins').length,5);
  assert.equal(finishOptions.filter(o=>o.category==='japanese-patterns').length,1);
});
test('requested finishes retain their stated surface, without inventing unspecified surfaces', () => {
  for(const [id,surface] of [['gator-cognac','Gloss'],['gator-black','Gloss'],['snake','Matte']]) {
    const option=finishOptions.find(o=>o.id===id);
    assert.equal(option.surface,surface);assert.match(finishLabel(option),new RegExp(surface));
  }
  for(const id of ['wine-taurus','black-elephant','japanese-waves']) {
    assert.equal(finishOptions.find(o=>o.id===id).surface,undefined);
  }
});
test('every texture exists as a non-empty local asset', () => {
  for(const option of finishOptions) {
    const asset=new URL(`../public${option.texture}`,import.meta.url);
    assert.ok(fs.statSync(asset).size>0,option.texture);
  }
});
