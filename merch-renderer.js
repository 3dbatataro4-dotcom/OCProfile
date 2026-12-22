import * as T from './vendor/three/three.module.min.js';
import {OrbitControls} from './vendor/three/OrbitControls.js';
import {RoomEnvironment} from './vendor/three/RoomEnvironment.js';
const C=window.OCMerchCore;
const presets={low:{dpr:1,segments:64,rings:12,texture:512,shadow:false},medium:{dpr:1.5,segments:96,rings:18,texture:1024,shadow:false},high:{dpr:2,segments:128,rings:24,texture:1536,shadow:true}};
const textureCache=new Map();
function loadImage(src){if(!textureCache.has(src))textureCache.set(src,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{textureCache.delete(src);reject(new Error('圖稿讀取失敗，請重新上傳。'));};image.src=src;}));return textureCache.get(src);}
export function releaseImages(){textureCache.clear();}
function sampleArt(ctx,size,design){
  const colors=[['#102f3b','#b8cbb5','#dfc18c'],['#402b48','#d4b8cb','#e8d1a2'],['#233f50','#98bacb','#e2d8ba']][design];
  const g=ctx.createLinearGradient(0,0,size,size);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.fillRect(0,0,size,size);
  ctx.strokeStyle=colors[2];ctx.lineWidth=size*.002;ctx.beginPath();ctx.arc(size*.5,size*.46,size*.31,0,Math.PI*2);ctx.stroke();
  ctx.save();ctx.translate(size*.5,size*.46);ctx.rotate(-.3);ctx.scale(1,.5);ctx.beginPath();ctx.ellipse(0,0,size*.42,size*.19,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  const moon=ctx.createRadialGradient(size*.44,size*.32,size*.01,size*.5,size*.41,size*.2);moon.addColorStop(0,'#f6ecd0');moon.addColorStop(.6,colors[2]);moon.addColorStop(1,'#9f8970');ctx.fillStyle=moon;ctx.beginPath();ctx.arc(size*.5,size*.4,size*.16,0,Math.PI*2);ctx.fill();
  for(let i=0;i<54;i++){const x=((i*173+43)%997)/997*size,y=((i*277+29)%991)/991*size;ctx.fillStyle=i%3?'#ffffff99':colors[2];ctx.beginPath();ctx.arc(x,y,size*(i%7===0?.003:.0012),0,Math.PI*2);ctx.fill();}
  ctx.textAlign='center';ctx.fillStyle='#f5eddb';ctx.font=`${size*.071}px Georgia`;ctx.fillText(['LUNE','RÊVERIE','CELESTIAL'][design],size*.5,size*.73);ctx.font=`${size*.015}px sans-serif`;ctx.fillText('A LITTLE UNIVERSE OF YOUR OWN',size*.5,size*.785);
}
async function artwork(item,quality,back=false){
  const t=C.type(item.type),maxSize=presets[quality].texture,size=Math.max(1,Math.round(maxSize*Math.min(1,item.width/item.height))),canvas=document.createElement('canvas');canvas.width=size;canvas.height=Math.max(1,Math.round(maxSize*Math.min(1,item.height/item.width)));const h=canvas.height,ctx=canvas.getContext('2d');
  ctx.fillStyle=t.category==='紙品'?'#f5f0e6':C.material(item.material).color;ctx.fillRect(0,0,size,h);
  if(back&&!item.backArt){ctx.fillStyle=t.category==='紙品'?'#ece6dc':'#bfc5c7';ctx.fillRect(0,0,size,h);ctx.fillStyle='#7a7972';ctx.font=`${size*.055}px Georgia`;ctx.textAlign='center';ctx.fillText('PRIVATE COLLECTION',size*.5,h*.51);ctx.font=`${size*.026}px sans-serif`;ctx.fillText('OC · '+item.name.slice(0,24),size*.5,h*.56);}
  else{
    const margin=t.id==='polaroid'?size*.075:t.id==='film'?size*.11:0,bottom=t.id==='polaroid'?h*.19:margin;
    ctx.save();ctx.beginPath();ctx.rect(margin,margin,size-2*margin,h-margin-bottom);ctx.clip();
    ctx.translate(size*.5+item.artX*size*.5,h*.5+item.artY*h*.5);ctx.rotate(item.artRotation*Math.PI/180);ctx.scale(item.artScale,item.artScale);ctx.translate(-size*.5,-h*.5);
    const src=back?item.backArt:item.art;
    if(src){const img=await loadImage(src),scale=Math.max((size-2*margin)/img.width,(h-margin-bottom)/img.height);ctx.drawImage(img,(size-img.width*scale)/2,(h-img.height*scale-bottom+margin)/2,img.width*scale,img.height*scale);}
    else{ctx.save();ctx.scale(1,h/size);sampleArt(ctx,size,item.design);ctx.restore();}ctx.restore();
    if(t.id==='polaroid'){ctx.fillStyle='#797167';ctx.font=`italic ${size*.037}px Georgia`;ctx.textAlign='center';ctx.fillText(item.name.slice(0,24),size*.5,h*.925);}
    if(t.id==='film'){ctx.fillStyle='#e9e5da';ctx.fillRect(0,h*.33,size,h*.025);ctx.fillRect(0,h*.66,size,h*.025);for(let i=0;i<14;i++){ctx.fillStyle='#9a9282';ctx.fillRect(size*.025,h*(i+.3)/14,size*.035,h*.028);ctx.fillRect(size*.94,h*(i+.3)/14,size*.035,h*.028);}}
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=quality==='high'?4:2;return map;
}
function dome(shape,w,h,depth,segments,rings){
  const pos=[],uv=[],indices=[];
  for(let r=0;r<=rings;r++){const f=Math.max(.00001,r/rings);for(let i=0;i<=segments;i++){const [x,y]=C.outline(shape,i/segments*Math.PI*2);pos.push(x*w*.5*f,y*h*.5*f,depth*Math.pow(Math.max(0,1-f*f),.65));uv.push(.5+x*f*.5,.5+y*f*.5);}}
  for(let r=0;r<rings;r++)for(let i=0;i<segments;i++){const a=r*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function outlineShape(shape,w,h,segments){const s=new T.Shape();for(let i=0;i<=segments;i++){const [x,y]=C.outline(shape,i/segments*Math.PI*2);if(!i)s.moveTo(x*w*.5,y*h*.5);else s.lineTo(x*w*.5,y*h*.5);}s.closePath();return s;}
function finish(map,item,quality,back=false){
  const m=C.material(item.material),paper=C.type(item.type).category==='紙品';
  const material=new T.MeshPhysicalMaterial({map,roughness:back?.48:m.roughness,metalness:back?.6:m.metalness*(1-item.whiteInk*.75),clearcoat:item.gloss,clearcoatRoughness:.09+(1-item.gloss)*.4,iridescence:!back&&m.pattern>=3&&m.pattern<=7?.45*(1-item.whiteInk):0,iridescenceIOR:1.36,iridescenceThicknessRange:[170,520],side:T.FrontSide});
  if(!back)material.onBeforeCompile=shader=>{
    shader.uniforms.mPattern={value:m.pattern};shader.uniforms.mSparkle={value:item.sparkle};shader.uniforms.mInk={value:item.whiteInk};shader.uniforms.mDensity={value:quality==='low'?90:135};
    shader.vertexShader='varying vec2 vMerchUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMerchUV=uv;');
    shader.fragmentShader=`varying vec2 vMerchUV;
uniform float mPattern,mSparkle,mInk,mDensity;
float mHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 mRainbow(float f){return .5+.5*cos(6.28318*(f+vec3(0.,.33,.67)));}
`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec2 mu=vMerchUV;
vec3 mView=normalize(vViewPosition);
float mFacing=dot(normalize(vNormal),mView);
float mAngle=mView.x*.7+mView.y*.5+(1.-abs(mFacing))*.8;
vec2 cell=floor(mu*mDensity);float noise=mHash(cell);
float coverage=1.-mInk*.86;
vec3 rainbow=mRainbow(mAngle+mu.x*.9+mu.y*.28);
float fac=0.;vec3 tint=rainbow;
if(mPattern>0.5&&mPattern<1.5){float glint=pow(max(0.,cos(noise*6.283+mAngle*9.)),20.);float disk=1.-smoothstep(.12,.5,length(fract(mu*mDensity)-.5));float aa=clamp(1.-max(fwidth(mu.x),fwidth(mu.y))*mDensity*.7,0.,1.);fac=glint*disk*aa*.85;}
else if(mPattern<2.5&&mPattern>1.5){vec2 c=floor(mu*26.);float n=mHash(c);fac=.2+.5*pow(max(0.,cos(n*7.+mAngle*8.)),8.);tint=mRainbow(n+mAngle);}
else if(mPattern<7.5&&mPattern>2.5){fac=.3;
if(mPattern>3.5&&mPattern<4.5)fac*=(1.-smoothstep(.25,.35,length(fract(mu*32.)-.5)));
if(mPattern>4.5&&mPattern<5.5){vec2 p=fract(mu*18.)-.5;float a=atan(p.y,p.x);fac*=1.-smoothstep(.12,.17,length(p)-.05*cos(a*5.));}
if(mPattern>5.5&&mPattern<6.5){vec2 p=fract(mu*22.);fac*=smoothstep(.035,.065,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));}
if(mPattern>6.5){tint=mRainbow(mAngle+sin(mu.y*24.+sin(mu.x*8.)*3.)*.2);fac=.35;}}
else if(mPattern<8.5&&mPattern>7.5){float lines=.5+.5*sin(mu.x*1100.+sin(mu.y*50.)*2.);fac=lines*.12;tint=vec3(.95,.88,.72);}
else if(mPattern<9.5&&mPattern>8.5){fac=.12+.12*sin(mu.x*23.+sin(mu.y*16.)+mAngle*3.);tint=mRainbow(mAngle*.3+mu.y*.2);}
else if(mPattern>9.5){fac=mHash(floor(mu*600.))*.1;tint=vec3(.58);}
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.65+tint*.65,clamp(fac*mSparkle*coverage,0.,.65));
`);
  };
  material.customProgramCacheKey=()=>`merch-v1-${back?'back':'front'}`;
  return material;
}
function dispose(object){const maps=new Set();object.traverse(o=>{o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]).filter(Boolean)){for(const key of ['map','alphaMap'])if(m[key])maps.add(m[key]);m.dispose();}});maps.forEach(t=>t.dispose());}
async function makeItem(item,quality){
  const group=new T.Group(),t=C.type(item.type),p=presets[quality],w=item.width/40,h=item.height/40,badge=t.category==='徽章',acrylic=t.category==='壓克力',thick=badge?.065:acrylic?.075:t.id==='shikishi'?.055:.013,bulge=badge?Math.min(w,h)*.052:0;
  const [front,back]=await Promise.all([artwork(item,quality),artwork(item,quality,true)]);
  const outline=outlineShape(t.shape,w,h,p.segments),bodyGeo=new T.ExtrudeGeometry(outline,{depth:thick,bevelEnabled:true,bevelSegments:quality==='low'?2:4,steps:1,bevelSize:badge?.018:acrylic?.012:.004,bevelThickness:badge?.018:.005,curveSegments:24});bodyGeo.translate(0,0,-thick);
  const bodyMat=new T.MeshPhysicalMaterial({color:badge?'#b9bec0':acrylic?'#bcd3d7':t.id==='shikishi'?'#b69a62':'#e1d6c2',metalness:badge?.96:.05,roughness:acrylic?.14:.32,clearcoat:1,transmission:acrylic&&quality!=='low'?.55:0,transparent:acrylic,opacity:acrylic?.72:1,thickness:.1});
  const body=new T.Mesh(bodyGeo,bodyMat);body.castShadow=true;group.add(body);
  const face=new T.Mesh(dome(t.shape,w*.989,h*.989,bulge,p.segments,p.rings),finish(front,item,quality));face.position.z=badge?.022:.009;face.castShadow=true;group.add(face);
  const rear=new T.Mesh(dome(t.shape,w*.96,h*.96,0,p.segments,1),finish(back,item,quality,true));rear.rotation.y=Math.PI;rear.position.z=-thick-(badge?.022:.009);group.add(rear);
  if(badge){const metal=new T.MeshStandardMaterial({color:'#b3bdc4',metalness:1,roughness:.25});const pin=new T.Mesh(new T.CylinderGeometry(.014,.014,w*.62,8),metal);pin.rotation.z=Math.PI/2;pin.position.set(0,0,-thick-.08);group.add(pin);for(const x of [-w*.31,w*.31]){const bracket=new T.Mesh(new T.BoxGeometry(.08,.16,.075),metal);bracket.position.set(x,0,-thick-.055);group.add(bracket);}}
  if(t.id==='acrylic'){const base=new T.Mesh(new T.CylinderGeometry(w*.62,w*.62,.045,48),bodyMat.clone());base.scale.z=.45;base.position.set(0,-h*.5-.025,0);group.add(base);}
  if(t.id==='charm'){const ring=new T.Mesh(new T.TorusGeometry(.15,.018,8,32),new T.MeshStandardMaterial({color:'#c8bc99',metalness:1,roughness:.2}));ring.position.set(0,h*.5+.08,0);group.add(ring);}
  group.userData.itemId=item.id;return group;
}
function shadowTexture(){const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(22,13,8,.3)');g.addColorStop(1,'rgba(22,13,8,0)');c.fillStyle=g;c.fillRect(0,0,128,128);return new T.CanvasTexture(canvas);}
export class MerchStage{
  constructor(host,{quality='medium',onSelect=()=>{},onMove=()=>{},onError=()=>{},onStats=()=>{}}={}){
    this.host=host;this.quality=quality;this.onSelect=onSelect;this.onMove=onMove;this.onError=onError;this.onStats=onStats;this.entries=[];this.nodes=[];this.active=true;this.generation=0;this.frame=0;this.selected='';this.moveMode=false;
    this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:quality==='low'?'low-power':'default'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,presets[quality].dpr));this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;this.renderer.shadowMap.enabled=presets[quality].shadow;this.renderer.shadowMap.type=T.PCFSoftShadowMap;host.appendChild(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','周邊 3D 預覽，可拖曳旋轉、雙指縮放');
    this.scene=new T.Scene();this.scene.background=new T.Color('#e4dcd0');this.scene.fog=new T.Fog('#e4dcd0',7,20);
    this.camera=new T.PerspectiveCamera(36,1,.1,80);this.camera.position.set(1.4,.85,4.5);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(0,0,0);this.controls.enableDamping=true;this.controls.dampingFactor=.12;this.controls.minDistance=2;this.controls.maxDistance=23;this.controls.maxPolarAngle=Math.PI*.94;this.controls.addEventListener('change',()=>this.invalidate());this.controls.addEventListener('start',()=>this.invalidate());
    this.pmrem=new T.PMREMGenerator(this.renderer);const room=new RoomEnvironment();this.environment=this.pmrem.fromScene(room,.04,.1,100,{size:quality==='low'?64:quality==='medium'?128:256});room.dispose();this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.9;
    this.key=new T.DirectionalLight('#fff0dc',1.8);this.key.position.set(-3,5,6);this.key.castShadow=presets[quality].shadow;this.key.shadow.mapSize.set(1024,1024);this.key.shadow.normalBias=.025;this.scene.add(this.key);this.scene.add(new T.HemisphereLight('#f9f5e8','#8b735e',.9));const rim=new T.DirectionalLight('#dceaff',1.3);rim.position.set(4,2,-2);this.scene.add(rim);
    this.floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:'#e4dcd0',roughness:.88,metalness:0}));this.floor.rotation.x=-Math.PI/2;this.floor.position.y=-2.1;this.floor.receiveShadow=true;this.scene.add(this.floor);
    this.objectRoot=new T.Group();this.scene.add(this.objectRoot);this.shadows=new T.Group();this.scene.add(this.shadows);this.shadowMap=shadowTexture();
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);this.visibleHandler=()=>{if(!document.hidden)this.invalidate();};document.addEventListener('visibilitychange',this.visibleHandler);
    this.contextLost=e=>{e.preventDefault();cancelAnimationFrame(this.frame);this.frame=0;this.onError('3D 畫面暫停了，正在等待顯示晶片恢復。可切換省電畫質後重試。');};this.contextRestored=()=>{this.onError('');this.invalidate();};this.renderer.domElement.addEventListener('webglcontextlost',this.contextLost);this.renderer.domElement.addEventListener('webglcontextrestored',this.contextRestored);this.installPicking();this.resize();
  }
  resize(){
    const r=this.host.getBoundingClientRect();if(!r.width||!r.height)return;
    const previousAspect=this.camera.aspect;this.renderer.setSize(r.width,r.height,false);this.camera.aspect=r.width/r.height;
    if(this.nodes.length&&previousAspect!==this.camera.aspect){
      const half=T.MathUtils.degToRad(this.camera.fov)/2;
      const oldAngle=Math.atan(Math.tan(half)*Math.min(previousAspect,1)),newAngle=Math.atan(Math.tan(half)*Math.min(this.camera.aspect,1));
      const offset=this.camera.position.clone().sub(this.controls.target),distance=C.clamp(offset.length()*Math.sin(oldAngle)/Math.sin(newAngle),2,23);
      this.camera.position.copy(this.controls.target).add(offset.normalize().multiplyScalar(distance));
    }
    this.camera.updateProjectionMatrix();this.invalidate();
  }
  invalidate(){if(!this.active||document.hidden||this.frame)return;this.frame=requestAnimationFrame(()=>this.tick());}
  tick(){this.frame=0;if(!this.active||document.hidden)return;this.controls.update();this.renderer.render(this.scene,this.camera);this.onStats({calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles});if(this.auto&&!this.frame)this.frame=requestAnimationFrame(()=>this.tick());}
  async show(items,entries){const gen=++this.generation;const nodes=[];try{for(const entry of entries){const item=items.find(i=>i.id===entry.itemId);if(!item)continue;const object=await makeItem(item,this.quality);if(gen!==this.generation||!this.active){dispose(object);nodes.forEach(dispose);return;}object.userData.placementId=entry.id;nodes.push(object);}const fitNeeded=!this.nodes.length||this.nodes.length!==nodes.length||this.requestFit;this.nodes.forEach(dispose);this.objectRoot.clear();this.shadows.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});this.shadows.clear();this.nodes=nodes;this.entries=entries;nodes.forEach(o=>this.objectRoot.add(o));for(const o of nodes){const shadow=new T.Mesh(new T.PlaneGeometry(2.5,1.4),new T.MeshBasicMaterial({map:this.shadowMap,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-2.085;shadow.userData.placementId=o.userData.placementId;this.shadows.add(shadow);}this.updateTransforms(entries);if(fitNeeded){this.requestFit=false;this.reset();}this.onError('');this.invalidate();}catch(e){nodes.forEach(dispose);if(gen===this.generation)this.onError(e.message);throw e;}}
  updateTransforms(entries){this.entries=entries;for(const node of this.nodes){const e=entries.find(x=>x.id===node.userData.placementId);if(!e)continue;node.position.set(e.x,e.y,e.z);node.rotation.set(e.rx,e.ry,e.rz);node.scale.setScalar(e.scale);const s=this.shadows.children.find(x=>x.userData.placementId===e.id);if(s){s.position.x=e.x;s.position.z=e.z;s.scale.setScalar(e.scale);}}const bounds=new T.Box3().setFromObject(this.objectRoot);if(!bounds.isEmpty()){this.floor.position.y=bounds.min.y-.03;this.shadows.children.forEach(s=>s.position.y=bounds.min.y-.015);}this.invalidate();}
  select(id){this.selected=id;}
  setAuto(value){this.auto=value;this.controls.autoRotate=value;this.controls.autoRotateSpeed=.7;this.invalidate();}
  setLight(value){const styles={studio:['#e4dcd0','#fff0dc',1.12],warm:['#d4b99b','#ffd4a0',1.12],night:['#212d37','#b8d7ff',1.3],rose:['#e3cdd0','#ffe3ee',1.12]};const [bg,light,exposure]=styles[value]||styles.studio;this.scene.background.set(bg);this.scene.fog.color.set(bg);this.floor.material.color.set(bg).multiplyScalar(.74);this.key.color.set(light);this.renderer.toneMappingExposure=exposure;this.invalidate();}
  reset(top=false){
    const bounds=new T.Box3().setFromObject(this.objectRoot),center=new T.Vector3();
    if(bounds.isEmpty())bounds.setFromCenterAndSize(center,new T.Vector3(2,2,.1));
    bounds.getCenter(center);
    const direction=new T.Vector3(...(top?[0,1,1]:[.29,.17,1])).normalize();
    const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize(),up=new T.Vector3().crossVectors(direction,right).normalize();
    const v=T.MathUtils.degToRad(this.camera.fov)/2,h=Math.atan(Math.tan(v)*this.camera.aspect);let distance=2.5;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      const point=new T.Vector3(x,y,z).sub(center),depth=point.dot(direction);
      distance=Math.max(distance,depth+Math.abs(point.dot(right))/Math.tan(h),depth+Math.abs(point.dot(up))/Math.tan(v));
    }
    this.controls.target.copy(center);this.camera.position.copy(center).addScaledVector(direction,Math.min(22,distance*1.16));this.controls.update();this.invalidate();
  }
  cameraState(){return {position:this.camera.position.toArray(),target:this.controls.target.toArray(),aspect:this.camera.aspect};}
  restoreCamera(s){if(s&&[s.position,s.target].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))){this.camera.position.fromArray(s.position.map(v=>C.clamp(v,-23,23)));this.controls.target.fromArray(s.target.map(v=>C.clamp(v,-6,6)));if(Number.isFinite(s.aspect)&&s.aspect>0){const half=T.MathUtils.degToRad(this.camera.fov)/2,ratio=Math.sin(Math.atan(Math.tan(half)*Math.min(s.aspect,1)))/Math.sin(Math.atan(Math.tan(half)*Math.min(this.camera.aspect,1))),offset=this.camera.position.clone().sub(this.controls.target),distance=C.clamp(offset.length()*ratio,2,23);this.camera.position.copy(this.controls.target).add(offset.normalize().multiplyScalar(distance));}this.controls.update();this.invalidate();}}
  installPicking(){const canvas=this.renderer.domElement,ray=new T.Raycaster(),point=new T.Vector2();let down=null,drag=null;const plane=new T.Plane(),hit=new T.Vector3(),offset=new T.Vector3();
    const cast=e=>{const r=canvas.getBoundingClientRect();point.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(point,this.camera);};
    this.pointerDown=e=>{down={x:e.clientX,y:e.clientY};if(!this.moveMode)return;cast(e);const found=ray.intersectObjects(this.objectRoot.children,true)[0];let node=found?.object;while(node&&node.parent!==this.objectRoot)node=node.parent;if(!node)return;this.onSelect(node.userData.placementId);this.selected=node.userData.placementId;drag=node;const normal=new T.Vector3();this.camera.getWorldDirection(normal);plane.setFromNormalAndCoplanarPoint(normal,node.position);ray.ray.intersectPlane(plane,hit);offset.copy(node.position).sub(hit);this.controls.enabled=false;canvas.setPointerCapture(e.pointerId);};
    this.pointerMove=e=>{if(!drag)return;cast(e);if(ray.ray.intersectPlane(plane,hit)){const p=hit.add(offset);const entry=this.entries.find(x=>x.id===drag.userData.placementId);if(entry){entry.x=C.clamp(p.x,-6,6);entry.y=C.clamp(p.y,-3,4);entry.z=C.clamp(p.z,-4,4);this.updateTransforms(this.entries);this.onMove(entry,false);}}};
    this.pointerUp=e=>{if(drag){this.controls.enabled=true;this.onMove(this.entries.find(x=>x.id===drag.userData.placementId),true);drag=null;}else if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){cast(e);const found=ray.intersectObjects(this.objectRoot.children,true)[0];let node=found?.object;while(node&&node.parent!==this.objectRoot)node=node.parent;if(node)this.onSelect(node.userData.placementId);}down=null;};
    canvas.addEventListener('pointerdown',this.pointerDown);canvas.addEventListener('pointermove',this.pointerMove);canvas.addEventListener('pointerup',this.pointerUp);canvas.addEventListener('pointercancel',this.pointerUp);
  }
  async photo(){const size=new T.Vector2();this.renderer.getSize(size);const oldRatio=this.renderer.getPixelRatio(),scale=Math.min(2,2048/size.x,2048/size.y);try{this.renderer.setPixelRatio(scale);this.renderer.setSize(size.x,size.y,false);this.renderer.render(this.scene,this.camera);return await new Promise((resolve,reject)=>this.renderer.domElement.toBlob(blob=>blob?resolve(blob):reject(new Error('照片輸出失敗，請使用較低畫質重試。')),'image/png'));}finally{this.renderer.setPixelRatio(oldRatio);this.renderer.setSize(size.x,size.y,false);this.invalidate();}}
  destroy(){this.active=false;this.generation++;cancelAnimationFrame(this.frame);this.resizeObserver.disconnect();document.removeEventListener('visibilitychange',this.visibleHandler);this.controls.dispose();const canvas=this.renderer.domElement;canvas.removeEventListener('pointerdown',this.pointerDown);canvas.removeEventListener('pointermove',this.pointerMove);canvas.removeEventListener('pointerup',this.pointerUp);canvas.removeEventListener('pointercancel',this.pointerUp);canvas.removeEventListener('webglcontextlost',this.contextLost);canvas.removeEventListener('webglcontextrestored',this.contextRestored);dispose(this.objectRoot);this.shadows.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});this.shadowMap.dispose();this.floor.geometry.dispose();this.floor.material.dispose();this.key.shadow.map?.dispose();this.environment.dispose();this.pmrem.dispose();this.renderer.dispose();this.renderer.forceContextLoss();canvas.remove();}
}
