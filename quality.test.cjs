'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
test('Alle Spiele sind eindeutig und liefern passende Aufgaben',()=>{
  const ctx=vm.createContext({window:{}});
  for(const f of ['data.js','games.js']) vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx);
  const {GAMES,CATEGORIES}=ctx.window.LERN_APP;
  assert.equal(GAMES.length,82);
  assert.equal(new Set(GAMES.map(g=>g.id)).size,GAMES.length);
  for(const game of GAMES){
    assert.ok(CATEGORIES.some(cat=>cat.id===game.cat),game.id);
    if(game.kind==='memory') continue;
    for(const key of ['mini','schlau','gross','profi']) for(let i=0;i<20;i++){
      const t=game.make({factor:1+i%10,prof:{key}});
      if(game.kind==='trace'){ assert.ok(t.strokes.length && t.char); continue; }
      if(game.kind==='build'){ assert.ok(t.word && t.emoji); continue; }
      if(game.kind==='catch'){ assert.ok(game.maxStars>0); continue; }
      assert.ok(t.question?.trim(),game.id);
      if(game.kind==='shop') assert.equal(t.list.reduce((n,p)=>n+p.qty*p.priceCents,0),t.totalCents);
      else if(game.kind==='puzzle') assert.ok(t.cols*t.rows>=4);
      else if(game.kind==='order') assert.deepEqual(t.steps.map(x=>x.text).sort(),t.order.slice().sort());
      else {
        const choices=t.options.map(o=>String(o.value??o.text??o));
        assert.ok(choices.length>=2,game.id);
        assert.equal(choices.filter(x=>x===String(t.answer)).length,1,game.id);
        assert.equal(new Set(choices).size,choices.length,game.id);
      }
    }
  }
});
