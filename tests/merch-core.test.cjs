const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../merch-core.js');
const Cloud=require('../cloud-sync-core.js');

test('catalog includes curved oval and distinct paper/acrylic products with unique IDs',()=>{
  assert.equal(new Set(C.types.map(t=>t.id)).size,C.types.length);
  assert.equal(new Set(C.materials.map(t=>t.id)).size,C.materials.length);
  assert.equal(C.type('oval').shape,'oval');
  assert.equal(C.type('oval').category,'徽章');
  assert.ok(C.types.some(t=>t.id==='polaroid'&&t.category==='紙品'));
  assert.ok(C.types.some(t=>t.id==='acrylic'&&t.category==='壓克力'));
});
test('imported records discard unknown fields and clamp dimensions, print settings and image sources',()=>{
  const row=C.normalize({type:'unknown',width:Infinity,height:999,whiteInk:-2,sparkle:NaN,art:'https://example.com/image.png',backArt:'data:image/svg+xml,<svg onload="alert(1)"/>',onload:'bad',artScale:12});
  assert.equal(row.type,'oval');assert.equal(row.width,20);assert.equal(row.height,180);assert.equal(row.whiteInk,0);assert.equal(row.art,'');assert.equal(row.backArt,'');assert.equal(row.artScale,3);assert.ok(!('onload' in row));
});
test('radial outlines remain finite and closed for every product',()=>{
  for(const t of C.types){for(let i=0;i<=256;i++){const p=C.outline(t.shape,i/256*Math.PI*2);assert.ok(p.every(Number.isFinite),t.id);assert.ok(p.every(v=>Math.abs(v)<1.5),t.id);}const start=C.outline(t.shape,0),end=C.outline(t.shape,Math.PI*2);assert.ok(Math.hypot(start[0]-end[0],start[1]-end[1])<.001,t.id);}
});
test('scene imports remove dangling references and clamp all transforms',()=>{
  assert.equal(C.placement({itemId:'missing'},new Set(['a'])),null);
  const e=C.placement({itemId:'a',x:100,scale:-4,rx:20,z:NaN},new Set(['a']));
  assert.equal(e.x,6);assert.equal(e.scale,.3);assert.equal(e.rx,Math.PI);assert.equal(e.z,-4);
  assert.notEqual(C.instance('a').id,C.instance('a').id);
});
test('full workshop snapshots round-trip collection art and scene placements',()=>{
  const item=C.normalize({id:'own',name:'橢圓雙閃',art:'data:image/png;base64,aGVsbG8=',backArt:'data:image/webp;base64,aGVsbG8=',material:'holo-stars'});
  const scene={id:'__oc_merch_scene_v1__',kind:'merch-scene',placements:[C.instance(item.id)],light:'warm',camera:{position:[3,2,8],target:[0,0,0]}};
  const source=Cloud.source(Cloud.snapshot('workshop',{mediaLibrary:[item,scene]}));
  assert.deepEqual(source.mediaLibrary,[item,scene]);
});
test('arranging twelve objects stays within saved placement bounds without moving on reload',()=>{
  const entries=Array.from({length:12},(_,i)=>C.instance('item-'+i,i)),ids=new Set(entries.map(e=>e.itemId)),arranged=C.arrange(entries);
  assert.deepEqual(arranged.map(e=>C.placement(e,ids)),arranged);
  assert.deepEqual(C.arrange([]),[]);
  assert.ok(entries.every(e=>e.y===0),'arrangement must not mutate original placements');
});
