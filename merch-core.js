/* Collection data and geometry helpers. No renderer or network required. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OCMerchCore=api;})(typeof window==='undefined'?globalThis:window,()=>{
  'use strict';
  const types=[
    ['oval','雙閃橢圓徽章','徽章','oval',50,70,'曲面金屬 · 雙層閃底'],
    ['round','雙閃圓形徽章','徽章','round',58,58,'經典鼓面 · 金屬卷邊'],
    ['square','雙閃方形徽章','徽章','square',58,58,'圓角方形 · 微鼓面'],
    ['rectangle','雙閃長條徽章','徽章','rect',44,70,'長條曲面 · 金屬背板'],
    ['slim','雙閃細長徽章','徽章','rect',25,70,'細長比例 · 曲面印刷'],
    ['heart','雙閃愛心徽章','徽章','heart',58,53,'愛心輪廓 · 連續卷邊'],
    ['capsule','雙閃膠囊徽章','徽章','capsule',40,70,'膠囊輪廓 · 弧形包邊'],
    ['cat','雙閃貓耳徽章','徽章','cat',58,54,'貓耳造型 · 微鼓表面'],
    ['flower','花形徽章','徽章','flower',58,58,'六瓣輪廓 · 金屬底胚'],
    ['polaroid','拍立得','紙品','card',64,89,'厚相紙 · 留白邊框'],
    ['card','收藏卡','紙品','card',63,88,'雙面卡紙 · 可選覆膜'],
    ['shikishi','迷你色紙','紙品','square',100,100,'硬質紙板 · 金色切邊'],
    ['ticket','紀念票根','紙品','rect',55,120,'纖維紙 · 修長票型'],
    ['film','三聯膠片','紙品','rect',50,140,'三格相片 · 半透片基'],
    ['acrylic','壓克力立牌','壓克力','rect',60,90,'拋光板材 · 獨立底座'],
    ['charm','壓克力吊飾','壓克力','capsule',45,65,'透亮切面 · 金屬吊環']
  ].map(([id,name,category,shape,width,height,description])=>({id,name,category,shape,width,height,description}));
  const materials=[
    ['glitter-gold','亮金蔥','#c9a34b',1,.36,.78],['glitter-silver','銀蔥','#c3c9cc',1,.32,.85],
    ['glitter-blue','藍蔥','#2758a8',1,.35,.72],['glitter-pink','幻彩粉','#dfa9bf',1,.34,.55],
    ['glitter-green','幻彩綠','#9fcbaa',1,.33,.6],['glitter-black','黑蔥','#282936',1,.3,.82],
    ['shards','玻璃碎','#a9ccc4',2,.24,.78],['holo','素面鐳射','#c9d1d8',3,.16,.88],
    ['holo-dot','鐳射小圓點','#b9c6c4',4,.22,.82],['holo-stars','鐳射星星','#c1bfd0',5,.22,.78],
    ['holo-grid','鐳射方格','#bccbd0',6,.22,.8],['holo-flame','鐳射火焰','#b5c2d1',7,.2,.8],
    ['holo-rice','鐳射稻草紋','#b2c1c8',8,.3,.8],['holo-mosaic','鐳射馬賽克','#bec0cf',2,.24,.85],
    ['brushed-gold','拉絲玫瑰金','#bd957d',8,.36,.85],['brushed-silver','拉絲銀蔥','#b8c1c4',8,.38,.85],
    ['gold','亮金','#cba65a',0,.19,.95],['silver','亮銀','#bfc8d0',0,.2,.95],
    ['pearl','珍珠白','#efe4da',9,.32,.28],['porcelain','白瓷','#f3eee6',0,.2,.08],
    ['linen','荔枝皮紋','#e4d7c6',10,.72,.05],['matte','棉卡紙','#e8ddcd',11,.86,0],
    ['satin','珠光相紙','#e6d9da',9,.45,.15],['gloss','亮膜相紙','#ece6df',0,.18,.08],
    ['transparent','高透壓克力','#dce8ec',0,.12,.05],['frosted','磨砂壓克力','#c5d9d5',11,.6,.05]
  ].map(([id,name,color,pattern,roughness,metalness])=>({id,name,color,pattern,roughness,metalness}));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(Number(v))?Number(v):a));
  const uid=prefix=>prefix+'_'+(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
  const type=id=>types.find(t=>t.id===id)||types[0],material=id=>materials.find(m=>m.id===id)||materials[0];
  function normalize(row={}){const t=type(row.type);return {id:String(row.id||uid('merch')),kind:'merch-item',version:1,name:String(row.name||t.name).slice(0,80),type:t.id,material:material(row.material||(t.category==='紙品'?'satin':t.category==='壓克力'?'transparent':'glitter-gold')).id,width:clamp(row.width??t.width,20,160),height:clamp(row.height??t.height,20,180),art:safeArt(row.art),backArt:safeArt(row.backArt),artScale:clamp(row.artScale??1,.4,3),artX:clamp(row.artX??0,-1,1),artY:clamp(row.artY??0,-1,1),artRotation:clamp(row.artRotation??0,-180,180),whiteInk:clamp(row.whiteInk??.45,0,1),sparkle:clamp(row.sparkle??.7,0,1),gloss:clamp(row.gloss??.8,0,1),characterId:String(row.characterId||''),design:Math.round(clamp(row.design??0,0,2)),updatedAt:row.updatedAt||''};}
  function safeArt(value){return typeof value==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value)&&value.length<4500000?value:'';}
  function instance(itemId,index=0){return {id:uid('placement'),itemId:String(itemId),x:(index%3-1)*1.7,y:0,z:Math.floor(index/3)*.4,rx:0,ry:0,rz:(index%2?-.08:.08),scale:1};}
  function placement(row,ids){if(!row||!ids.has(String(row.itemId)))return null;return {id:String(row.id||uid('placement')),itemId:String(row.itemId),x:clamp(row.x??0,-6,6),y:clamp(row.y??0,-3,4),z:clamp(row.z??0,-4,4),rx:clamp(row.rx??0,-Math.PI,Math.PI),ry:clamp(row.ry??0,-Math.PI,Math.PI),rz:clamp(row.rz??0,-Math.PI,Math.PI),scale:clamp(row.scale??1,.3,2.5)};}
  function arrange(entries){const columns=Math.min(3,entries.length),rows=Math.ceil(entries.length/columns);return entries.map((e,i)=>({...e,x:((i%columns)-(columns-1)/2)*1.7,y:((rows-1)/2-Math.floor(i/columns))*1.7,z:Math.floor(i/columns)*-.6,rx:0,ry:0,rz:i%2?.07:-.07,scale:1}));}
  // A radial outline lets every ring share UVs, avoiding a seam on domed badges.
  function outline(shape,angle){let x=Math.cos(angle),y=Math.sin(angle);if(['square','rect','card'].includes(shape)){const exponent=shape==='card'?24:6;const r=1/Math.pow(Math.pow(Math.abs(x),exponent)+Math.pow(Math.abs(y),exponent),1/exponent);x*=r;y*=r;}else if(shape==='capsule'){const r=1/Math.pow(Math.pow(Math.abs(x),3)+Math.pow(Math.abs(y),3),1/3);x*=r;y*=r;}else if(shape==='heart'){const a=angle+Math.PI/2;const px=16*Math.pow(Math.sin(a),3),py=13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a);x=-px/17;y=(py+2)/17;}else if(shape==='flower'){const r=.88+.12*Math.cos(6*angle);x*=r;y*=r;}else if(shape==='cat'){const r=1+.24*Math.exp(-Math.pow((angle-.78)/.16,2))+.24*Math.exp(-Math.pow((angle-2.36)/.16,2));x*=r;y*=r;}return [x,y];}
  return {types,materials,clamp,uid,type,material,normalize,instance,placement,arrange,outline,safeArt};
});
