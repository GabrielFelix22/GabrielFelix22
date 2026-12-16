import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {summarize,percentage} from './metrics.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n)));
test('approved config and 80x80 avatar',()=>{const cfg=read('config.json');assert.equal(cfg.name,'GABRIEL FELIX');assert.equal(cfg.stack.length,25);assert.equal(cfg.projects.length,3);assert.equal(cfg.links.length,4);assert.equal(read('avatar.json').length,6400);assert.ok(read('avatar.json').every(v=>Number.isInteger(v)&&v>=-1&&v<=15))});
test('streak does not reset until today ends, and gaps reset streak',()=>{assert.deepEqual(summarize([{date:'2026-01-01',count:4},{date:'2026-01-02',count:1},{date:'2026-01-04',count:2}],'2026-01-05'),{current:1,longest:2,longestStart:'2026-01-01',longestEnd:'2026-01-02'})});
test('language distribution sums to 100',()=>{assert.equal(percentage({A:9,B:7,C:4,D:3,E:2,F:2,G:1,H:1}).reduce((n,x)=>n+x.percent,0),100);assert.deepEqual(percentage({}),[])});
test('cards exist in both themes, with reduced motion and no external resources',()=>{const files=fs.readdirSync(path.join(dir,'cards'));assert.equal(files.length,50);for(const f of files){const s=fs.readFileSync(path.join(dir,'cards',f),'utf8');assert.ok(s.startsWith('<svg'));assert.ok(s.includes('prefers-reduced-motion'));assert.ok(!/<script|<foreignObject|href="https?:/i.test(s));assert.ok(s.includes('</svg>'))}});
test('mobile-first picture fallbacks and responsive source files',()=>{
  const readme=fs.readFileSync(path.join(dir,'../README.md'),'utf8');
  for(const name of ['header-v3','about','stack','stats','languages','calendar','footer','project-0','project-1','project-2']){
    assert.ok(readme.includes('src="profile/cards/mobile-'+name+'-dark.svg"'));
    assert.ok(readme.includes('srcset="profile/cards/'+name+'-dark.svg"'));
    for(const theme of ['dark','light']){
      const svg=fs.readFileSync(path.join(dir,'cards','mobile-'+name+'-'+theme+'.svg'),'utf8');
      assert.ok(svg.includes('viewBox="0 0 640 '));
    }
  }
  assert.ok(readme.includes('(min-width: 800px)'));
});
