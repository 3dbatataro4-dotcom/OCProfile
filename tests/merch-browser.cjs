/* Run against preview-server.js. Optional: OC_PREVIEW_URL, OC_BROWSER_PATH,
   OC_TEST_OUTPUT. Browser tests use isolated storage and block remote services. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
  const output=process.env.OC_TEST_OUTPUT||'/workspace/merch-validation';await fs.mkdir(output,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.OC_BROWSER_PATH||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block',acceptDownloads:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|Shader|WebGL|GL_INVALID/.test(m.text()))errors.push(m.text());});
    page.on('dialog',d=>d.accept());await page.route('https://**/*',r=>r.abort());
    await page.goto(process.env.OC_PREVIEW_URL||'http://127.0.0.1:3000',{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{localStorage.setItem('oc_merch_quality','low');OCApps.openDrawer();});
    await page.getByRole('button',{name:'開啟周邊收藏盒',exact:true}).click();
    const app=page.locator('#ocMerchBox');await page.waitForFunction(()=>document.getElementById('mcLoading').hidden);await page.waitForFunction(()=>document.getElementById('mcQualityStatus').textContent.includes('件藏品'));
    assert.equal(await app.locator('[data-type=oval]').getAttribute('aria-pressed'),'true');assert.equal(await app.locator('canvas').count(),1);assert.ok(await app.locator('#mcError').isHidden());
    const art=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=560;const x=c.getContext('2d');x.fillStyle='#1b4850';x.fillRect(0,0,400,560);x.fillStyle='#f0d59a';x.beginPath();x.arc(200,230,120,0,Math.PI*2);x.fill();x.fillStyle='#fff6dc';x.font='28px serif';x.textAlign='center';x.fillText('MY LITTLE UNIVERSE',200,440);return c.toDataURL('image/png').split(',')[1];});
    await app.locator('#mcArtFile').setInputFiles({name:'own-art.png',mimeType:'image/png',buffer:Buffer.from(art,'base64')});
    await page.waitForFunction(()=>document.getElementById('mcStatus').textContent.includes('尚未'));
    await app.locator('#mcName').fill('我的橢圓雙閃');await app.locator('#mcName').press('Tab');await app.locator('[data-material=holo-stars]').click();
    await app.locator('.mc-savebar [data-mc=save]').click();
    const first=await page.evaluate(()=>structuredClone(mediaLibrary.find(r=>r.kind==='merch-item')));assert.equal(first.name,'我的橢圓雙閃');assert.match(first.art,/^data:image\/webp/);assert.equal(first.material,'holo-stars');
    await app.locator('[data-view=collection]').click();await app.locator('#mcSearch').fill('沒有這個收藏');assert.ok(await app.locator('#mcArchiveList [data-mc=item]').isHidden());await app.locator('#mcSearch').fill('橢圓');assert.ok(await app.locator('#mcArchiveList [data-mc=item]').isVisible());await app.locator('[data-view=workshop]').click();
    console.log('PASS: drawer launch, oval badge, local artwork upload, material change and save.');

    await app.locator('[data-view=scene]').click();await app.locator(`[data-mc=item][data-id="${first.id}"]`).click();await app.locator('[data-mc=duplicate]').click();
    assert.equal(await app.locator('.mc-scene-row').count(),2);
    await app.locator('[data-param=rx]').evaluate(el=>{el.value='32';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await app.locator('[data-param=x]').evaluate(el=>{el.value='1.1';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await app.locator('[data-light=warm]').click();await app.locator('.mc-savebar [data-mc=save]').click();
    const saved=await page.evaluate(()=>structuredClone(mediaLibrary.find(r=>r.kind==='merch-scene')));assert.equal(saved.placements.length,2);assert.equal(saved.light,'warm');assert.ok(Math.abs(saved.placements[1].rx-32*Math.PI/180)<.001);assert.equal(saved.placements[1].x,1.1);
    await page.waitForTimeout(700);const downloadPromise=page.waitForEvent('download');await app.locator('#mcPhoto').click();const download=await downloadPromise;await download.saveAs(path.join(output,'photo.png'));const png=await fs.readFile(path.join(output,'photo.png'));assert.equal(png.toString('ascii',1,4),'PNG');assert.ok(png.readUInt32BE(16)>500);
    const backupPromise=page.waitForEvent('download');await app.locator('[data-mc=export]').click();const backup=await backupPromise;const backupPath=path.join(output,'collection.json');await backup.saveAs(backupPath);const backupData=JSON.parse(await fs.readFile(backupPath,'utf8'));assert.equal(backupData.items[0].art,first.art);assert.equal(backupData.scene.placements.length,2);
    await app.locator('#mcImportFile').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"format":"other"}')});await page.waitForFunction(()=>document.getElementById('mcErrorText').textContent.includes('匯入失敗'));assert.equal(await page.evaluate(()=>mediaLibrary.filter(r=>r.kind==='merch-item').length),1);
    await app.locator('#mcImportFile').setInputFiles(backupPath);await page.waitForFunction(()=>document.getElementById('mcToast').textContent.includes('已匯入'));assert.equal(await page.evaluate(()=>mediaLibrary.filter(r=>r.kind==='merch-item').length),1);assert.equal(await app.locator('.mc-scene-row').count(),2);
    console.log('PASS: repeated instances, transforms, saved scene, PNG capture, backup round-trip and invalid import recovery.');

    await app.locator('[data-mc=demo-scene]').click();await page.waitForTimeout(700);await app.locator('[data-mc=admire]').click();await page.screenshot({path:path.join(output,'scene-desktop.png')});await app.locator('[data-mc=admire]').click();
    await app.locator('[data-view=workshop]').click();
    for(const category of ['徽章','紙品','壓克力']){
      await app.locator(`[data-category="${category}"]`).click();const ids=await app.locator('[data-mc=type]').evaluateAll(nodes=>nodes.map(n=>n.dataset.type));
      for(const id of ids){await app.locator(`[data-type="${id}"]`).click();await page.waitForTimeout(140);assert.ok(await app.locator('#mcError').isHidden(),id);if(id==='polaroid')await page.waitForFunction(()=>{const c=document.querySelector('#mcStage canvas'),gl=c.getContext('webgl2'),p=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,p);let colored=0;for(let i=0;i<p.length;i+=16)if(p[i+1]>p[i]*1.15&&p[i+2]>p[i]*1.05)colored++;return colored>100;});}
    }
    await app.locator('[data-category="徽章"]').click();await app.locator('[data-type=oval]').click();await app.locator('.mc-savebar [data-mc=save]').click();
    for(const q of ['medium','high','low']){await app.locator('#mcQuality').selectOption(q);await page.waitForFunction(()=>document.getElementById('mcLoading').hidden);await page.waitForTimeout(300);assert.equal(await app.locator('canvas').count(),1);assert.ok(await app.locator('#mcError').isHidden());}
    console.log('PASS: all 16 product geometries and all three quality tiers.');

    for(const theme of ['light','dark']){
      await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
      for(const width of [320,360,390,430,760,1024,1440]){
        await page.setViewportSize({width,height:width<=430?844:1000});
        assert.ok(await app.evaluate(el=>el.scrollWidth<=el.clientWidth+1),`${width}/${theme} root overflow`);
        const buttons=app.locator('.mc-header button');for(let i=0;i<await buttons.count();i++){const r=await buttons.nth(i).boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width+1,`${width}/${theme} header clipped`);}
        if(width<=760){
          await app.locator('#mcLeftPanelButton').click();assert.ok(await app.locator('#mcLeft').isVisible());const scroll=app.locator('#mcLeft');await scroll.evaluate(el=>el.scrollTop=100);const categoryButton=app.locator('[data-category="紙品"]');await categoryButton.scrollIntoViewIfNeeded();const before=await scroll.evaluate(el=>el.scrollTop);await categoryButton.click();assert.ok(Math.abs(await scroll.evaluate(el=>el.scrollTop)-before)<2);await app.locator('#mcLeft [data-mc=panel-close]').click();
          await app.locator('#mcRightPanelButton').click();assert.ok(await app.locator('#mcRight').isVisible());assert.ok(await app.locator('#mcRight').evaluate(el=>el.scrollWidth<=el.clientWidth+1));await app.locator('#mcRight').evaluate(el=>el.scrollTop=120);const rightScroll=await app.locator('#mcRight').evaluate(el=>el.scrollTop);await app.locator('[data-param=whiteInk]').evaluate(el=>{el.value='.6';el.dispatchEvent(new Event('input',{bubbles:true}));});assert.ok(Math.abs(await app.locator('#mcRight').evaluate(el=>el.scrollTop)-rightScroll)<2);await app.locator('#mcRight [data-mc=panel-close]').click();
        }
        if(width===390)await page.screenshot({path:path.join(output,`mobile-${theme}.png`)});
      }
    }
    await page.setViewportSize({width:1440,height:1000});await app.locator('[data-category="徽章"]').click();await app.locator('[data-type=oval]').click();await app.locator('.mc-savebar [data-mc=save]').click();await page.screenshot({path:path.join(output,'workshop-desktop.png')});
    await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>OCMerch.open());await page.waitForFunction(()=>document.getElementById('mcLoading').hidden);assert.equal(await page.locator('#mcName').inputValue(),'雙閃橢圓徽章');assert.ok(await page.evaluate(()=>mediaLibrary.find(r=>r.kind==='merch-item').art.length>0));await page.locator('#ocMerchBox [data-view=scene]').click();assert.equal(await page.locator('.mc-scene-row').count(),2);
    await page.evaluate(()=>history.back());await page.waitForFunction(()=>window.OCMerch&&!OCMerch.isOpen);assert.ok(page.url().startsWith(process.env.OC_PREVIEW_URL||'http://127.0.0.1:3000'));assert.equal(await page.locator('#mcStage canvas').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS: 320–1440px light/dark layouts, mobile sheets, preserved panel scroll, reload persistence, browser back cleanup; no JavaScript or shader errors.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
