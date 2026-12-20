import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

const loadDependency = createRequire(import.meta.url);

// Exercise the actual TS sources without adding a test-runner dependency.
function loadTs(relativePath, imports = {}) {
  const filename = new URL(`../${relativePath}`, import.meta.url);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const loadedModule = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(
    (id) => imports[id] || loadDependency(id), loadedModule, loadedModule.exports,
  );
  return loadedModule.exports;
}
const rules = loadTs('lib/bespoke-busboards.ts');
const route = loadTs('app/api/bespoke-request/route.ts', { '@/lib/bespoke-busboards': rules });

for (const format of ['3U', '6U', '7U', '9U']) {
  for (const slots of [14, 20]) {
    const minimum = format === '3U' ? (slots === 14 ? 84 : 104) : (slots === 14 ? 72 : 84);
    test(`${format}: ${slots} slots require ${minimum} HP`, () => {
      assert.equal(rules.busboardAvailable(format, minimum - 2, slots), false);
      assert.equal(rules.busboardAvailable(format, minimum, slots), true);
      assert.equal(rules.busboardAvailable(format, minimum + 2, slots), true);
    });
  }
}
test('price, quantity limit and removal of incompatible boards', () => {
  assert.equal(rules.busboardPrice({14:1,20:0}),40);
  assert.equal(rules.busboardPrice({14:0,20:1}),45);
  assert.equal(rules.busboardPrice({14:1,20:1}),85);
  assert.deepEqual(rules.normalizeBusboards('6U',82,{14:1,20:1}),{14:1,20:0});
  assert.deepEqual(rules.normalizeBusboards('3U',82,{14:1,20:1}),{14:0,20:0});
  assert.deepEqual(rules.normalizeBusboards('6U',104,{14:3,20:3}),{14:3,20:1});
});
test('API rejects incompatible boards before sending and includes both types in email', async () => {
  const originalFetch = global.fetch;
  const messages=[];
  global.fetch = async (_url, options) => {
    messages.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ok:true}),{status:200});
  };
  const send = configuration => route.POST(new Request('http://localhost/api/bespoke-request', {
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email:'qa@example.com',estimatedPrice:400,configuration}),
  }));
  try {
    for (const [format,hp,slots] of [['6U',82,20],['6U',70,14],['3U',102,20],['3U',82,14]]) {
      const config={format,hp,powerSupply:true,busboards14:0,busboards20:0};config[`busboards${slots}`]=1;
      assert.equal((await send(config)).status,400);
    }
    assert.equal((await send({format:'6U',hp:104,powerSupply:false,busboards14:1,busboards20:0})).status,400);
    assert.equal((await send({format:'6U',hp:104,powerSupply:true,busboards14:4,busboards20:1})).status,400);
    assert.equal(messages.length,0);
    for (const format of ['3U','6U','7U','9U']) {
      assert.equal((await send({format,hp:104,powerSupply:true,busboards:2,busboards14:1,busboards20:1,tolex:'Gator Cognac — Gloss',finishCategory:'Faux Skins'})).status,200);
    }
    assert.equal(messages.length,4);
    assert.match(messages[0].message,/Covering category: Faux Skins/);
    assert.match(messages[0].message,/Covering finish: Gator Cognac — Gloss/);
    assert.match(messages[0].message,/Bus boards \(14 slots\): 1/);
    assert.match(messages[0].message,/Bus boards \(20 slots\): 1/);
    // Existing payloads used busboards for 20-slot boards only.
    assert.equal((await send({format:'6U',hp:84,powerSupply:true,busboards:1})).status,200);
    assert.match(messages[4].message,/Bus boards \(20 slots\): 1/);
  } finally { global.fetch=originalFetch; }
});
