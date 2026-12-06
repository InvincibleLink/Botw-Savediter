// Real Chromium regression checks; Node.js 22+ and Chrome/Chromium are required.
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {existsSync, mkdtempSync, readFileSync, rmSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');

const root = path.resolve(__dirname, '..');
const chromePath = process.env.CHROME_PATH || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].find(existsSync);
assert.ok(chromePath, 'Set CHROME_PATH to your Chrome/Chromium executable.');
const fixture = process.env.BOTW_TEST_SAVE || path.join(root, 'zelda-botw/game_data.sav');
const saveData = readFileSync(fixture).toString('base64');
const featureFixtures=['game_data_master_sword_150.sav','game_data_master_sword_180.sav','game_data_simple_no_extra_bag_cell.sav']
    .filter(name=>existsSync(path.join(root,'test',name)))
    .map(name=>({name,data:readFileSync(path.join(root,'test',name)).toString('base64')}));
const trackerPath=process.env.BOTW_TEST_TRACKER || path.join(root,'test','trackblock00.sav');
const trackerFixture=existsSync(trackerPath)?readFileSync(trackerPath).toString('base64'):null;
const footprintPath=path.join(root,'test/save/footprint-shrine-probes/15-shrines/game_data.sav');
const footprintFixture=existsSync(footprintPath)?readFileSync(footprintPath).toString('base64'):null;
const zeldaSavePath=path.join(root,'test/save/footprint-zelda/game_data.sav');
const zeldaSave=existsSync(zeldaSavePath)?readFileSync(zeldaSavePath).toString('base64'):null;
const isUserMaterialFixture=createHash('sha256').update(Buffer.from(saveData,'base64')).digest('hex')==='2b70a17412d68ddfeccef4dcf4caadd6247bf568e5f5a17dbbd66ab3011d60eb';
const profile = mkdtempSync(path.join(tmpdir(), 'botw-editor-test-'));
const chrome = spawn(chromePath, [
    '--headless', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--force-device-scale-factor=1',
    '--window-size=1024,768', '--user-data-dir='+profile, 'about:blank'
], {stdio:['ignore','ignore','pipe']});
let socket;
const uncaught = [];
const deadline = setTimeout(() => {
    console.error('Browser regression timed out.');
    chrome.kill();
    process.exitCode = 1;
}, 45000);

async function main(){
    const endpoint = await new Promise((resolve,reject) => {
        let stderr = '';
        chrome.stderr.on('data',data => {
            stderr += data;
            const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
            if(match) resolve(match[1]);
        });
        chrome.once('error',reject);
        chrome.once('exit',code => reject(new Error('Chrome exited: '+code)));
    });
    const host = endpoint.replace(/^ws:/,'http:').split('/devtools/')[0];
    const targets = await (await fetch(host+'/json/list')).json();
    socket = new WebSocket(targets.find(t => t.type==='page').webSocketDebuggerUrl);
    await new Promise(resolve => socket.addEventListener('open',resolve,{once:true}));
    let sequence = 0;
    const pending = new Map();
    socket.addEventListener('message',event => {
        const message = JSON.parse(event.data);
        if(message.id){
            const request = pending.get(message.id);
            pending.delete(message.id);
            message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result);
        }
        if(message.method==='Runtime.exceptionThrown') uncaught.push(message.params.exceptionDetails);
    });
    const send = (method,params={}) => new Promise((resolve,reject) => {
        const id = ++sequence;
        pending.set(id,{resolve,reject});
        socket.send(JSON.stringify({id,method,params}));
    });
    const evaluate = async expression => {
        const result = await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
        if(result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
        return result.result.value;
    };
    await send('Page.enable');
    await send('Runtime.enable');
    const url = pathToFileURL(path.join(root,'zelda-botw/index.html')).href;
    await send('Page.navigate',{url});
    let ready = false;
    for(let i=0;i<150;i++){
        ready = await evaluate('location.href==='+JSON.stringify(url)+' && document.readyState==="complete" && !!document.getElementById("file-load")');
        if(ready) break;
        await new Promise(resolve => setTimeout(resolve,20));
    }
    assert.ok(ready,'Editor did not finish loading.');
    const result = await evaluate('('+browserChecks.toString()+')('+JSON.stringify(saveData)+','+isUserMaterialFixture+')');
    const modifiers = await evaluate('('+modifierCompatibilityChecks.toString()+')('+JSON.stringify(saveData)+')');
    const equipmentSettings = await evaluate('('+equipmentSettingsChecks.toString()+')('+JSON.stringify(featureFixtures)+','+JSON.stringify(saveData)+')');
    const extras = await evaluate('('+extraFeatureChecks.toString()+')('+JSON.stringify(saveData)+')');
    const runes = await evaluate('('+runeChecks.toString()+')('+JSON.stringify(featureFixtures)+','+JSON.stringify(saveData)+')');
    const selectorFiltering = await evaluate('('+selectorFilteringChecks.toString()+')('+JSON.stringify(saveData)+')');
    const obliterator = await evaluate('('+obliteratorChecks.toString()+')('+JSON.stringify(featureFixtures)+','+JSON.stringify(saveData)+')');
    const durability = await evaluate('('+durabilityChecks.toString()+')('+JSON.stringify(featureFixtures)+','+JSON.stringify(saveData)+')');
    const expansion = await evaluate('('+expansionChecks.toString()+')('+JSON.stringify(featureFixtures)+','+JSON.stringify(saveData)+')');
    const foodPresets = await evaluate('('+foodPresetChecks.toString()+')('+JSON.stringify(featureFixtures)+','+JSON.stringify(saveData)+','+JSON.stringify(zeldaSave)+')');
    const footprint = await evaluate('('+footprintChecks.toString()+')('+JSON.stringify(footprintFixture)+','+JSON.stringify(saveData)+')');
    const map = await evaluate('('+mapChecks.toString()+')('+JSON.stringify(featureFixtures)+','+JSON.stringify(saveData)+','+JSON.stringify(trackerFixture)+')');
    const handle=await evaluate(`(()=>{document.getElementById('map-tools-handle').scrollIntoView({block:'center'});const r=document.getElementById('map-tools-handle').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
    const toolbarBefore=await evaluate(`(()=>{const r=document.getElementById('map-tools').getBoundingClientRect();return {left:r.left,top:r.top}})()`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:handle.x,y:handle.y,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:handle.x+80,y:handle.y+30,button:'left',buttons:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:handle.x+80,y:handle.y+30,button:'left',buttons:0,clickCount:1});
    const toolbarAfter=await evaluate(`(()=>{const r=document.getElementById('map-tools').getBoundingClientRect();return {left:r.left,top:r.top}})()`);
    assert.ok(toolbarAfter.left>toolbarBefore.left+50 && toolbarAfter.top>toolbarBefore.top+15,'The floating toolbar can be dragged: '+JSON.stringify({handle,toolbarBefore,toolbarAfter}));
    await evaluate(`document.getElementById('map-tools').style.left='10px';document.getElementById('map-tools').style.top='10px'`);
    if(process.env.BOTW_MAP_SCREENSHOT){await evaluate("showTab('map');document.querySelector('[data-map-tool=player]').click();document.getElementById('map-auto-height').checked=true;document.getElementById('map-auto-height').dispatchEvent(new Event('change'));window.scrollTo(0,0)");await new Promise(resolve=>setTimeout(resolve,300));const shot=await send('Page.captureScreenshot',{format:'png'});require('node:fs').writeFileSync(process.env.BOTW_MAP_SCREENSHOT,Buffer.from(shot.data,'base64'));}
    const fit=await evaluate(`new Promise(resolve=>requestAnimationFrame(()=>{showTab('map');document.querySelector('[data-map-tool=select]').click();document.getElementById('map-fit').click();window.scrollTo(0,0);requestAnimationFrame(()=>{const v=document.getElementById('map-viewport'),s=document.getElementById('map-surface'),r=v.getBoundingClientRect(),m=s.getBoundingClientRect();resolve({clientWidth:v.clientWidth,clientHeight:v.clientHeight,scrollWidth:v.scrollWidth,scrollHeight:v.scrollHeight,x:r.left+140,y:r.top+35,mapWidth:m.width,mapHeight:m.height})})}))`);
    assert.ok(fit.scrollWidth<=fit.clientWidth+1 && fit.scrollHeight<=fit.clientHeight+1,'The map fits the viewport without scrolling initially: '+JSON.stringify(fit));
    assert.ok(Math.abs(fit.mapWidth/fit.mapHeight-1.2)<0.001,'The map preserves its natural aspect ratio');
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:fit.x,y:fit.y,deltaX:0,deltaY:-600});
    const zoom=await evaluate(`new Promise(resolve=>requestAnimationFrame(()=>{const v=document.getElementById('map-viewport'),r=document.getElementById('map-surface').getBoundingClientRect();resolve({width:r.width,left:v.scrollLeft,top:v.scrollTop,scrollWidth:v.scrollWidth,scrollHeight:v.scrollHeight,clientWidth:v.clientWidth,clientHeight:v.clientHeight,pointX:(${fit.x}-r.left)/r.width,pointY:(${fit.y}-r.top)/r.height})}))`);
    assert.ok(zoom.width>fit.mapWidth,'Mouse wheel zooms the map');
    assert.ok(zoom.scrollWidth>zoom.clientWidth && zoom.scrollHeight>zoom.clientHeight,'Zooming beyond fit makes the map scrollable');
    assert.ok(Math.abs(zoom.pointX-140/fit.mapWidth)<0.01 && Math.abs(zoom.pointY-35/fit.mapHeight)<0.01,'Wheel zoom stays anchored at the pointer');
    await evaluate(`document.querySelector('[data-map-tool=player]').click()`);
    const dragPosition=await evaluate(`[getValue('pos-x'),getValue('pos-y'),getValue('pos-z')]`);
    const oldSelection=await evaluate(`document.getElementById('map-selection-name').textContent`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:fit.x,y:fit.y,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:fit.x-20,y:fit.y-20,button:'left',buttons:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:fit.x-20,y:fit.y-20,button:'left',buttons:0,clickCount:1});
    const dragged=await evaluate(`({left:document.getElementById('map-viewport').scrollLeft,top:document.getElementById('map-viewport').scrollTop,selected:document.getElementById('map-selection-name').textContent})`);
    assert.ok(dragged.left>zoom.left && dragged.top>zoom.top,'Dragging pans the zoomed map: '+JSON.stringify({zoom,dragged}));
    assert.equal(dragged.selected,oldSelection,'Dragging does not select a position');
    assert.deepEqual(await evaluate(`[getValue('pos-x'),getValue('pos-y'),getValue('pos-z')]`),dragPosition,'Dragging with Link tool does not relocate Link');
    await evaluate(`document.querySelector('[data-map-tool=select]').click();new Promise(resolve=>setTimeout(resolve,30))`);
    const visibleMarker=await evaluate(`(()=>{const vr=document.getElementById('map-viewport').getBoundingClientRect();for(const m of document.querySelectorAll('#map-markers .tower, #map-markers .shrine')){const r=m.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(x>vr.left && x<vr.right && y>vr.top && y<Math.min(vr.bottom,innerHeight) && document.elementFromPoint(x,y)===m)return {x,y,name:m.title};}return null})()`);
    assert.ok(visibleMarker,'A selectable map marker is visible');
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:visibleMarker.x,y:visibleMarker.y,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:visibleMarker.x,y:visibleMarker.y,button:'left',buttons:0,clickCount:1});
    assert.equal(await evaluate(`document.getElementById('map-selection-name').textContent`),visibleMarker.name,'A marker remains selectable after panning');
    await evaluate(`document.querySelector('[data-map-tool=player]').click()`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:visibleMarker.x,y:visibleMarker.y,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:visibleMarker.x,y:visibleMarker.y,button:'left',buttons:0,clickCount:1});
    assert.equal(await evaluate(`document.getElementById('map-selection-name').textContent`),'林克位置已设置','Clicking a marker with the Link tool places Link immediately');
    assert.equal(await evaluate(`document.getElementById('map-player-marker').hidden`),false,'The placed Link position is visible');
    const freePoint=await evaluate(`(()=>{const v=document.getElementById('map-viewport').getBoundingClientRect(),s=document.getElementById('map-surface').getBoundingClientRect();for(let y=v.top+15;y<Math.min(v.bottom,innerHeight)-15;y+=25)for(let x=v.left+15;x<v.right-15;x+=25)if(document.getElementById('map-surface').contains(document.elementFromPoint(x,y)) && !document.elementFromPoint(x,y).closest('.map-marker'))return {x,y,worldX:Math.round(-6000+(x-s.left)*12000/s.width),worldZ:Math.round(-5000+(y-s.top)*10000/s.height)};return null})()`);
    assert.ok(freePoint,'A blank map point can be selected');
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:freePoint.x,y:freePoint.y,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:freePoint.x,y:freePoint.y,button:'left',buttons:0,clickCount:1});
    assert.deepEqual(await evaluate(`[getValue('pos-x'),getValue('pos-z')]`),[freePoint.worldX,freePoint.worldZ],'Clicking a blank map location moves Link without entering coordinates');
    await evaluate(`document.querySelector('[data-map-tool=select]').click();document.getElementById('map-fit').click()`);
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
    const touch=await evaluate(`(()=>{const r=document.getElementById('map-viewport').getBoundingClientRect();return {x:r.left+85,y:r.top+85}})()`);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touch.x,y:touch.y,id:1},{x:touch.x+40,y:touch.y,id:2}]});
    await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:touch.x-20,y:touch.y,id:1},{x:touch.x+60,y:touch.y,id:2}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const pinchWidth=await evaluate(`document.getElementById('map-surface').getBoundingClientRect().width`);
    assert.ok(pinchWidth>fit.mapWidth,'A two-finger pinch zooms the map');
    await evaluate(`document.getElementById('map-fit').click();document.querySelector('[data-map-tool=player]').click()`);
    const touchPoint=await evaluate(`(()=>{const v=document.getElementById('map-viewport').getBoundingClientRect(),s=document.getElementById('map-surface').getBoundingClientRect();for(let y=v.top+15;y<Math.min(v.bottom,innerHeight)-15;y+=25)for(let x=v.left+15;x<v.right-15;x+=25)if(document.getElementById('map-surface').contains(document.elementFromPoint(x,y))&&!document.elementFromPoint(x,y).closest('.map-marker'))return {x,y,worldX:Math.round(-6000+(x-s.left)*12000/s.width),worldZ:Math.round(-5000+(y-s.top)*10000/s.height)};return null})()`);
    assert.ok(touchPoint,'A blank map point is available for touch');
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touchPoint.x,y:touchPoint.y,id:3}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.deepEqual(await evaluate(`[getValue('pos-x'),getValue('pos-z')]`),[touchPoint.worldX,touchPoint.worldZ],'Tapping with the Link tool sets the position');
    await send('Emulation.setTouchEmulationEnabled',{enabled:false});
    await evaluate(`document.getElementById('map-fit').click()`);
    const canvasPoint=await evaluate(`new Promise(resolve=>requestAnimationFrame(()=>{showTab('map');document.querySelector('[data-map-tool=draw]').click();document.getElementById('map-viewport').scrollTop=0;window.scrollTo(0,0);const r=document.getElementById('map-surface').getBoundingClientRect();resolve({x:r.left+140,y:r.top+20})}))`);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:canvasPoint.x,y:canvasPoint.y,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:canvasPoint.x+60,y:canvasPoint.y+40,button:'left',buttons:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:canvasPoint.x+60,y:canvasPoint.y+40,button:'left',buttons:0,clickCount:1});
    assert.ok((await evaluate(`document.getElementById('map-drawing-line').getAttribute('d')`)).includes('L'),'Pointer drag draws an actual footprint stroke');

    await evaluate(`setSaveCapture(new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII='),c=>c.charCodeAt(0))],{type:'image/png'}))`);
    for(const width of [1024,390]){
        await send('Emulation.setDeviceMetricsOverride',{width,height:768,deviceScaleFactor:1,mobile:false});
        const captureLayout=await evaluate(`new Promise(resolve=>setTimeout(()=>{const image=document.getElementById('save-capture').getBoundingClientRect(), logo=document.querySelector('.header-logo').getBoundingClientRect();resolve({left:image.left,right:image.right,top:image.top,logoRight:logo.right,logoBottom:logo.bottom,hidden:document.getElementById('save-capture').hidden,pageWidth:document.documentElement.scrollWidth})},100))`);
        assert.ok(!captureLayout.hidden && captureLayout.left>=0 && captureLayout.right<=width && captureLayout.pageWidth<=width,'Screenshot fits the viewport at '+width+'px');
        if(width===1024) assert.ok(captureLayout.left>=captureLayout.logoRight,'Screenshot is beside the title on desktop');
        else assert.ok(captureLayout.top>=captureLayout.logoBottom,'Screenshot is below the title on mobile');
    }
    await evaluate('setSaveCapture(null)');
    for(const width of [1024,721,480]){
        await send('Emulation.setDeviceMetricsOverride',{width,height:768,deviceScaleFactor:1,mobile:false});
        const homeWidth=await evaluate(`new Promise(resolve=>requestAnimationFrame(()=>{showTab('home');document.getElementById('scaling-details').open=true;resolve(document.documentElement.scrollWidth)}))`);
        assert.ok(homeWidth<=width,'Home page with scaling details expanded fits viewport at '+width+'px: '+homeWidth);
        await evaluate(`document.getElementById('scaling-details').open=false`);
        const layouts = await evaluate(`new Promise(resolve => requestAnimationFrame(() => {
            const result=['weapons','bows','shields','clothes','materials','food','other'].map(category => {
                showTab(category);window.scrollTo(0,0);
                const tab=document.getElementById('tab-'+category);
                const list=tab.querySelector('.equipment-list, .inventory-list');
                const number=list.querySelector('.item-number');
                const itemRow=number.closest('.row-items');
                return {category,titleTop:tab.querySelector('h3').getBoundingClientRect().top,headerBottom:document.getElementById('header').getBoundingClientRect().bottom,listWidth:list.clientWidth,listContent:list.scrollWidth,pageWidth:document.body.scrollWidth,numberLeft:number.getBoundingClientRect().left,numberRight:number.getBoundingClientRect().right,listLeft:list.getBoundingClientRect().left,rowLeft:itemRow.getBoundingClientRect().left,iconLeft:itemRow.querySelector('img').getBoundingClientRect().left};
            });
            resolve(result);
        }))`);
        for(const layout of layouts){
            assert.ok(layout.titleTop>=layout.headerBottom,'Page title is visible below the toolbar at '+width+'px: '+JSON.stringify(layout));
            assert.ok(layout.pageWidth<=width,'Only the list scrolls horizontally at '+width+'px');
            assert.ok(layout.numberLeft>=layout.listLeft && layout.numberRight<=layout.rowLeft && layout.numberRight<layout.iconLeft,'Item numbers are visible in the left gutter before the icon at '+width+'px');
            if(width<574) assert.ok(layout.listContent>layout.listWidth,'Narrow lists can scroll to the delete control');
        }
    }
    assert.deepEqual(uncaught,[],'No uncaught JavaScript errors');
    console.log('PASS',path.basename(fixture),JSON.stringify({...result,modifiers,equipmentSettings,extras,runes,selectorFiltering,obliterator,durability,expansion}));
}

async function foodPresetChecks(fixtures,originalBase64,zeldaBase64){
    let checks=0;const check=(v,m)=>{if(!v)throw new Error(m);checks++};
    const fresh=fixtures.find(f=>f.name==='game_data_simple_no_extra_bag_cell.sav');
    if(!fresh)return {checks,skipped:'early save unavailable'};
    const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    async function load(data){loadSavegameFiles([new File([data],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));}
    await load(decode(fresh.data));showTab('food');
    const initial=document.querySelectorAll('.item-number').length, initialFood=SavegameEditor._getFoodItemIndex(initial);
    const select=document.getElementById('select-food-preset');
    check(select.options.length===BOTW_FOOD_PRESETS.length,'Preset selector lists every recipe');
    check(select.querySelectorAll('optgroup').length>0,'Preset selector groups recipes by dish');
    const wmcIndices=BOTW_FOOD_PRESETS.map((recipe,index)=>({recipe,index})).filter(entry=>entry.recipe.group==='附魔素材（WMC）').map(entry=>entry.index);
    check(wmcIndices.length===2,'Both WMC recipes are present');
    const specialWmc=BOTW_FOOD_PRESETS.filter(recipe=>recipe.group==='特殊附魔料理（WMC）');
    check(specialWmc.length===4,'All four complete WMC dishes are present');
    const sniper=specialWmc.find(recipe=>recipe.name.includes('狙击')),spreader=specialWmc.find(recipe=>recipe.name.includes('散射')),shield=specialWmc.find(recipe=>recipe.name.includes('盾攻防')),friction=specialWmc.find(recipe=>recipe.name.includes('无摩擦'));
    check(sniper && sniper.item==='Item_Cook_B_01' && sniper.health===120 && JSON.stringify(sniper.ingredients)===JSON.stringify(['Item_PlantGet_A','Item_InsectGet_F','Item_InsectGet_F','Item_Enemy_52','Item_Roast_41']),'Sniper bow dish matches its ingredients and value');
    check(spreader && spreader.item==='Item_Cook_A_13' && spreader.health===120 && JSON.stringify(spreader.ingredients)===JSON.stringify(['BeeHome','Item_FishGet_I','Item_FishGet_I','Item_Enemy_48','Item_Roast_41']),'Spread bow dish matches its ingredients and value');
    check(shield && shield.item==='Item_Cook_B_06' && shield.health===120 && shield.ingredients.filter(id=>id==='Item_Meat_11').length===4,'Shield dish uses four gourmet meats and value 120');
    check(friction && friction.item==='Item_Cook_C_17' && friction.effect===13 && friction.level===1 && friction.health===0 && friction.time===660,'Frictionless shield elixir keeps its speed fields and zero value');
    select.value='0';SavegameEditor.renderFoodPresetPreview();
    check(document.getElementById('food-preset-preview').textContent.includes('售价'),'Preset preview shows the computed selling price');
    select.value=String(BOTW_FOOD_PRESETS.indexOf(sniper));SavegameEditor.renderFoodPresetPreview();
    check(document.getElementById('food-preset-preview').textContent.includes('附魔数值 +120'),'WMC preview explains the modifier');
    const batchSize=55;let batchStart=0;
    for(let p=0;p<BOTW_FOOD_PRESETS.length;p++){
        if(p&&p%batchSize===0){await load(decode(fresh.data));showTab('food');batchStart=p;}
        select.value=String(p);SavegameEditor.addFoodPreset();const recipe=BOTW_FOOD_PRESETS[p],i=initial+(p-batchStart),foodIndex=initialFood+(p-batchStart);
        check(SavegameEditor._loadItemName(i)===recipe.item,'Preset adds the specified dish');
        check(JSON.stringify(SavegameEditor._getFoodIngredients(i).map(x=>x.id))===JSON.stringify(recipe.ingredients),'Preset records each ingredient in order');
        const eff=SavegameEditor.Offsets.COOK_EFFECT0+foodIndex*16,hp=SavegameEditor.Offsets.COOK_HEALTH_TIME+foodIndex*16;
        check(tempFile.readF32(eff)===recipe.effect && tempFile.readF32(eff+8)===recipe.level,'Preset writes effect and level');
        check(tempFile.readF32(hp)===recipe.health && tempFile.readF32(hp+8)===recipe.time,'Preset writes recovery and duration');
        if(wmcIndices.includes(p)||recipe.group==='特殊附魔料理（WMC）')check(tempFile.readF32(SavegameEditor.Offsets.COOK_EFFECT1+foodIndex*16)===SavegameEditor._getFoodPresetPrice(recipe),'WMC recipe preserves its computed selling value');
    }
    await load(decode(fresh.data));showTab('food');
    for(const p of [0,1]){select.value=String(p);SavegameEditor.addFoodPreset();}
    SavegameEditor.save();const saved=tempFile._u8array.slice();await load(saved);showTab('food');
    check(SavegameEditor._getFoodIngredients(initial).length===5,'Preset ingredients survive reimport');
    check(tempFile.readF32(SavegameEditor.Offsets.COOK_HEALTH_TIME+initialFood*16+8)===1800,'Preset duration survives reimport');
    SavegameEditor.removeItem(initial);check(tempFile.readF32(SavegameEditor.Offsets.COOK_EFFECT0+initialFood*16)===11,'Deleting food compacts effect and recovery records');
    if(zeldaBase64){await load(decode(zeldaBase64));showTab('food');const index=document.querySelectorAll('.item-number').length;const bananaIndex=BOTW_FOOD_PRESETS.findIndex(recipe=>recipe.ingredients.includes('Item_Fruit_H'));select.value=String(bananaIndex);SavegameEditor.addFoodPreset();check(SavegameEditor._loadItemName(index)==='Item_Cook_B_02' && SavegameEditor._getFoodIngredients(index).length===5,'Preset works with the supplied footprint save');showTab('map');check(document.getElementById('map-track-current').textContent.includes('记录块 03') && document.getElementById('map-track-current').textContent.includes('记录段 6'),'The supplied save shows the current trackblock and segment');}
    await load(decode(originalBase64));return {checks};
}

async function mapChecks(fixtures, originalBase64, trackerBase64){
    let checks=0;const check=(v,m)=>{if(!v)throw new Error(m);checks++};
    const equal=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m+': '+JSON.stringify({actual:a,expected:b}));
    const fixture=fixtures.find(f=>f.name==='game_data_master_sword_150.sav');
    const bytes=Uint8Array.from(atob(fixture?fixture.data:originalBase64),c=>c.charCodeAt(0));
    loadSavegameFiles([new File([bytes],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));
    const alert=MarcDialogs.alert,messages=[];MarcDialogs.alert=m=>messages.push(m);
    try{
        showTab('map');
        const mapIcon=document.querySelector('#tab-button-map .tab-icon');check(!!mapIcon && getComputedStyle(mapIcon).backgroundImage.includes('map.svg'),'Map entry uses a real icon');
        const actionButtons=Array.from(document.querySelectorAll('.nav-actions > button')).slice(0,2);
        equal(actionButtons.map(x=>x.textContent.trim()),['',''],'Toolbar action buttons are icon-only');
        equal(actionButtons.map(x=>x.getAttribute('data-tooltip')),['关闭','保存'],'Toolbar icons keep hover tooltips');
        check(actionButtons.every(x=>x.classList.contains('icon-only') && x.getAttribute('aria-label')),'Toolbar icons expose accessible labels');
        const loadedClothesGroups=Array.from(document.querySelectorAll('#container-clothes .row-items')).map(row=>SavegameEditor._getClothesGroupName(SavegameEditor._loadItemName(Number(row.dataset.itemIndex))));
        equal(loadedClothesGroups.length,new Set(loadedClothesGroups).size,'Duplicate armor sets are collapsed when a save loads');
        await Promise.all(Array.from(document.querySelectorAll('#map-tiles img')).map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=resolve;img.onerror=resolve})));
        equal(document.querySelectorAll('#map-tiles img').length,30,'Map loads all local map tiles');
        check(Array.from(document.querySelectorAll('#map-tiles img')).every(img=>img.naturalWidth===256),'Map tiles decode from file URLs');
        equal(document.querySelectorAll('#map-markers .tower').length,15,'Map displays all towers');
        equal(document.querySelectorAll('#map-markers .shrine').length,136,'Map displays all shrines');
        const pos=document.getElementById('map-surface').getBoundingClientRect();
        document.getElementById('map-surface').dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,button:0,clientX:pos.left+pos.width/2,clientY:pos.top+pos.height/2,bubbles:true}));
        document.getElementById('map-surface').dispatchEvent(new PointerEvent('pointerup',{pointerId:1,button:0,clientX:pos.left+pos.width/2,clientY:pos.top+pos.height/2,bubbles:true}));
        equal(Number(document.getElementById('map-x').value),0,'Map center selects x=0');equal(Number(document.getElementById('map-z').value),0,'Map center selects z=0');
        const tool=name=>document.querySelector('[data-map-tool="'+name+'"]').click();
        tool('draw');check(!document.getElementById('map-footprint-actions').hidden && !!(document.getElementById('map-footprint-actions').compareDocumentPosition(document.getElementById('map-workspace'))&Node.DOCUMENT_POSITION_FOLLOWING),'Footprint file and export controls are visible above the map');
        const blockOffset=SavegameEditor._searchHash(1590235117),recordOffset=SavegameEditor._searchHash(2080151103);
        const block=blockOffset!==false?tempFile.readU32(blockOffset+4):null,record=recordOffset!==false?tempFile.readU32(recordOffset+4):null;
        const trackBytes=new Uint8Array(65536),trackView=new DataView(trackBytes.buffer);
        trackBytes[2]=1;trackView.setUint16(4,2,true);
        const encodeTrack=(x,z,warp)=>{const xb=x<0?8192-x:x,zb=z<0?4096-z:z;return (((warp?0x12:0x10)<<27)|(xb<<13)|zb)>>>0;};
        for(let i=0;i<300;i++)trackView.setUint32(80+i*4,encodeTrack(-100+i*2,-200+i),true);
        trackView.setUint32(64+1216+16,encodeTrack(200,300),true);trackView.setUint32(64+1216+20,encodeTrack(210,310),true);
        const trackTransfer=new DataTransfer();trackTransfer.items.add(new File([trackBytes],'trackblock'+(block!==null?'_hard'+String(block).padStart(2,'0'):'00')+'.sav'));
        const trackInput=document.getElementById('map-track-file');trackInput.files=trackTransfer.files;trackInput.dispatchEvent(new Event('change'));
        await new Promise(resolve=>setTimeout(resolve,100));
        if(block!==null&&record!==null&&record<48)equal(Number(document.getElementById('map-track-segment').value),record+1,'Matching trackblock selects the current save segment');
        check(document.getElementById('map-track-current').textContent.includes('记录块'),'Current trackblock is shown');
        check(document.getElementById('map-track-preview').textContent.includes('已加载 2 段') && document.getElementById('map-track-preview').textContent.includes('302 点'),'Track preview reports the loaded segments and points: '+document.getElementById('map-track-preview').textContent);
        document.getElementById('map-track-segment').value='1';document.getElementById('map-track-segment').dispatchEvent(new Event('input'));
        const firstTrack=document.getElementById('map-track-line').getAttribute('d');
        check(firstTrack.includes('M') && firstTrack.includes('L') && document.getElementById('map-track-other').getAttribute('d').includes('M'),'Selecting a recorded segment draws its path and dims the others');
        document.getElementById('map-track-segment').value='2';document.getElementById('map-track-segment').dispatchEvent(new Event('input'));
        const secondTrack=document.getElementById('map-track-line').getAttribute('d');
        check(secondTrack.includes('M') && secondTrack!==firstTrack,'Changing the segment redraws the highlighted track');
        if(block!==null&&record!==null&&record<48){
            const suffixTransfer=new DataTransfer();suffixTransfer.items.add(new File([trackBytes],'trackblock'+String(block).padStart(2,'0')+'-edited.sav'));
            trackInput.files=suffixTransfer.files;trackInput.dispatchEvent(new Event('change'));
            await new Promise(resolve=>setTimeout(resolve,100));
            equal(Number(document.getElementById('map-track-segment').value),record+1,'Edited copies still auto-select the saved segment');
        }
        const clearSource=new Uint8Array(65536),clearView=new DataView(clearSource.buffer);
        clearSource[0]=4;clearSource[1]=36;clearSource[2]=1;clearView.setUint16(4,2,true);clearView.setUint32(8,17,true);
        clearView.setUint32(64,111,true);clearView.setUint32(68,222,true);clearView.setUint32(64+1216,333,true);clearView.setUint32(64+1216+4,444,true);
        clearView.setUint32(80,encodeTrack(-100,-200),true);clearView.setUint32(84,encodeTrack(-90,-190),true);
        clearView.setUint32(64+1216+16,encodeTrack(200,300),true);clearView.setUint32(64+1216+20,encodeTrack(210,310),true);
        const clearedSegment=new Uint8Array(BOTWMap.clearTrackSegment(clearSource.buffer,0));
        check(clearedSegment[0]===4 && clearedSegment[1]===36 && clearedSegment[2]===1 && new DataView(clearedSegment.buffer).getUint16(4,true)===2,'Clearing a non-last segment keeps the file header');
        check(clearedSegment.slice(80,96).every(v=>v===0) && clearedSegment[64+1216+16]!==0,'Clearing a segment zeroes only its points');
        check(new DataView(clearedSegment.buffer).getUint32(64,true)===111 && new DataView(clearedSegment.buffer).getUint32(64+1216,true)===333,'Clearing a segment keeps segment timestamps');
        const clearedLast=new Uint8Array(BOTWMap.clearTrackSegment(clearSource.buffer,1));
        check(new DataView(clearedLast.buffer).getUint16(4,true)===0 && clearedLast[2]===1 && clearedLast[80]===clearSource[80] && clearedLast[80]!==0,'Clearing the last segment resets its count and keeps earlier segments');
        const clearedAllTrack=new Uint8Array(BOTWMap.clearTrackAll(clearSource.buffer));
        check(clearedAllTrack[2]===0 && new DataView(clearedAllTrack.buffer).getUint16(4,true)===0 && clearedAllTrack[80]===0 && clearedAllTrack[64+1216+16]===0,'Clearing all tracks resets the header and every segment');
        check(clearedAllTrack[0]===4 && clearedAllTrack[1]===36 && new DataView(clearedAllTrack.buffer).getUint32(8,true)===17,'Clearing all tracks keeps the file and track ids');
        check(new DataView(clearedAllTrack.buffer).getUint32(64,true)===111 && new DataView(clearedAllTrack.buffer).getUint32(64+1216,true)===333,'Clearing all tracks keeps segment timestamps');
        const clearedTransfer=new DataTransfer();clearedTransfer.items.add(new File([clearedAllTrack],'trackblock04-cleared.sav'));
        trackInput.files=clearedTransfer.files;trackInput.dispatchEvent(new Event('change'));
        await new Promise(resolve=>setTimeout(resolve,100));
        check(document.getElementById('map-track-preview').textContent.includes('已加载 0 段') && document.getElementById('map-track-preview').textContent.includes('Track ID 36'),'A cleared track file loads with no segments: '+document.getElementById('map-track-preview').textContent);
        check(document.getElementById('map-track-line').getAttribute('d')==='' && document.getElementById('map-track-other').getAttribute('d')==='','Cleared tracks draw nothing');
        const emptyTracks=new DataTransfer();trackInput.files=emptyTracks.files;trackInput.dispatchEvent(new Event('change'));
        check(document.getElementById('map-track-line').getAttribute('d')==='' && document.getElementById('map-track-other').getAttribute('d')==='' && document.getElementById('map-track-preview').textContent==='','Clearing the chosen file clears the track preview');
        tool('select');
        const clickWorld=(x,z)=>{const surface=document.getElementById('map-surface'),r=surface.getBoundingClientRect(),clientX=r.left+(x+6000)/12000*r.width,clientY=r.top+(z+5000)/10000*r.height;surface.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,button:0,clientX,clientY,bubbles:true}));surface.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,button:0,clientX,clientY,bubbles:true}));};
        const priorPlayer=[getValue('pos-x'),getValue('pos-y'),getValue('pos-z')];tool('player');
        equal(document.querySelector('[data-map-tool=player]').getAttribute('aria-pressed'),'true','Selected tool is visibly active');
        equal(document.getElementById('map-current-tool').textContent,'林克位置','Status bar identifies the active tool');
        const mapRect=document.getElementById('map-surface').getBoundingClientRect();document.getElementById('map-surface').dispatchEvent(new PointerEvent('pointermove',{clientX:mapRect.left+mapRect.width/2,clientY:mapRect.top+mapRect.height/2,bubbles:true}));
        check(document.getElementById('map-pointer-position').textContent.includes('X 0') && document.getElementById('map-pointer-position').textContent.includes('Z 0'),'Status bar tracks pointer coordinates');
        check(!document.getElementById('map-height-option').hidden && document.getElementById('map-footprint-actions').hidden,'Only the current tool options are shown');
        equal([getValue('pos-x'),getValue('pos-y'),getValue('pos-z')],priorPlayer,'Selecting the Link tool does not move Link before clicking');
        check(document.getElementById('map-auto-height').checked,'Automatic terrain height is enabled by default');
        clickWorld(-4022,-3712);check(getValue('pos-y')>=280 && getValue('pos-y')<=320,'Automatic height is consistent with the terrain at a known shrine');
        document.getElementById('map-auto-height').checked=false;document.getElementById('map-auto-height').dispatchEvent(new Event('change'));
        document.getElementById('map-y').value='250';const priorMessages=messages.length;clickWorld(1234,-1234);
        equal([getValue('pos-x'),getValue('pos-y'),getValue('pos-z')],[1234,250,-1234],'Clicking the map with Link tool sets the position');
        equal(messages.length,priorMessages,'Successful map placement does not interrupt with a dialog');
        check(!document.getElementById('map-player-marker').hidden,'Link position appears on the map');
        equal(getValue('pos-maptype'),'MainField','Map position sets overworld');
        let emptyPosition=null,coordIndex=0;iterateMapPinLocations((value,offset)=>{if(coordIndex++%3===0 && value===-100000 && emptyPosition===null)emptyPosition=offset;return true});
        const count=mapPinCount;tool('pin');check(!document.getElementById('map-pin-options').hidden && document.getElementById('map-height-option').hidden,'Marker tool exposes its type selector');
        if(emptyPosition!==null){tempFile.writeF32(emptyPosition,123);clickWorld(1234,-1234);equal(mapPinCount,count,'Mismatched map arrays do not add a marker');tempFile.writeF32(emptyPosition,-100000);}
        document.getElementById('map-pin-type').value='33';clickWorld(1234,-1234);equal(mapPinCount,count+1,'Clicking the map with the marker tool adds the selected icon');
        let medallionPinCount=0;iterateMapPins(value=>{if(value===42)medallionPinCount++;return true});
        equal(document.querySelectorAll('#map-markers .custom').length,mapPinCount-medallionPinCount,'Other map markers remain visible without duplicating the medallion');
        if(fixture){tool('warp');document.getElementById('map-y').value='250';clickWorld(1234,-1234);const offset=SavegameEditor._searchHash(0x51f28649);equal([0,1,2].map(i=>tempFile.readF32(offset+4+i*8)),[1234,250,-1234],'Clicking the map with the travel medallion tool sets its position');}

        const fresh=fixtures.find(f=>f.name==='game_data_simple_no_extra_bag_cell.sav');
        if(fresh){
            loadSavegameFiles([new File([Uint8Array.from(atob(fresh.data),c=>c.charCodeAt(0))],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));
            const owned=SavegameEditor._searchHash(0xb203afcd),warp=SavegameEditor._searchHash(0x51f28649);
            for(let i=SavegameEditor.Constants.MAX_ITEMS-1;i>=0;i--)if(SavegameEditor._loadItemName(i)==='Obj_WarpDLC')SavegameEditor.removeItem(i);
            tempFile.writeU32(owned+4,0);const before=[0,1,2].map(i=>tempFile.readU32(warp+4+i*8));
            check(owned!==false && tempFile.readU32(owned+4)===0,'New save lacks the travel medallion flag');
            showTab('map');tool('warp');document.getElementById('map-y').value='202';
            check(!Array.from({length:SavegameEditor.Constants.MAX_ITEMS},(_,i)=>SavegameEditor._loadItemName(i)).includes('Obj_WarpDLC'),'New fixture contains no medallion');
            clickWorld(101,303);equal([0,1,2].map(i=>tempFile.readU32(warp+4+i*8)),before,'Without the item, placement does not change coordinates');
            showTab('other');SavegameEditor.addItem();
            check(!!SavegameEditor.selectItem.querySelector('option[value="Obj_WarpDLC"]'),'Travel medallion is available in the important items selector');
            SavegameEditor.selectItem.value='Obj_WarpDLC';SavegameEditor._finishEditingItem();
            check(Array.from({length:SavegameEditor.Constants.MAX_ITEMS},(_,i)=>SavegameEditor._loadItemName(i)).includes('Obj_WarpDLC'),'The medallion was added through the item UI');
            equal(tempFile.readU32(owned+4),0,'Adding the item leaves the acquisition flag unchanged before placement');
            showTab('map');tool('warp');document.getElementById('map-y').value='202';clickWorld(101,303);
            equal(tempFile.readU32(owned+4),1,'Placing an owned medallion synchronizes its acquisition flag');
            equal([0,1,2].map(i=>tempFile.readF32(warp+4+i*8)),[101,202,303],'Newly added medallion receives the requested coordinates');
            SavegameEditor.save();const edited=tempFile._u8array.slice();loadSavegameFiles([new File([edited],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));
            equal(tempFile.readU32(SavegameEditor._searchHash(0xb203afcd)+4),1,'Medallion flag survives save and reload');
            equal([0,1,2].map(i=>tempFile.readF32(SavegameEditor._searchHash(0x51f28649)+4+i*8)),[101,202,303],'Medallion position survives save and reload');
            showTab('map');check(!document.getElementById('map-warp-marker').hidden && document.getElementById('map-warp-icon').src.includes('Other.png'),'Map uses the travel medallion item icon');
            addMapPin(42,[101,202,303]);loadMapPins();const otherPinCount=mapPinCount-1;
            tool('warp');document.getElementById('map-y').value='202';clickWorld(111,313);
            let warpPinIndex=-1,warpTypesIndex=0,warpPinValues=[];iterateMapPins(v=>{if(v===42)warpPinIndex=warpTypesIndex;warpTypesIndex++;return true});iterateMapPinLocations(v=>{warpPinValues.push(v);return true});
            equal(warpPinValues.slice(warpPinIndex*3,warpPinIndex*3+3),[111,202,313],'Moving the medallion updates its existing game map pin');
            showTab('other');let medallionIndex=Array.from({length:SavegameEditor.Constants.MAX_ITEMS},(_,i)=>SavegameEditor._loadItemName(i)).indexOf('Obj_WarpDLC');
            SavegameEditor.removeItem(medallionIndex);
            equal(tempFile.readU32(owned+4),0,'Removing medallion clears its acquisition flag');
            equal([0,1,2].map(i=>tempFile.readF32(warp+4+i*8)),[0,0,0],'Removing medallion clears its position');
            let remainingSpecial=0;iterateMapPins(v=>{if(v===42)remainingSpecial++;return true});equal(remainingSpecial,0,'Removing medallion removes its special map pin');equal(mapPinCount,otherPinCount,'Other map pins are preserved');
            showTab('map');check(document.getElementById('map-warp-marker').hidden,'Medallion marker disappears after deletion');
            SavegameEditor.save();const removed=tempFile._u8array.slice();loadSavegameFiles([new File([removed],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));
            check(!Array.from({length:SavegameEditor.Constants.MAX_ITEMS},(_,i)=>SavegameEditor._loadItemName(i)).includes('Obj_WarpDLC') && tempFile.readU32(owned+4)===0,'Deletion survives save and reload');
            loadSavegameFiles([new File([bytes],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));
        }

        showTab('horses');
        const horsesBefore=SavegameEditor._getHorseCount();
        if(horsesBefore<5){
            SavegameEditor.addHorse();
            equal(SavegameEditor._getHorseCount(),horsesBefore+1,'Adding a horse increases the registered horse count');
            check(!document.getElementById('row-horse'+horsesBefore).style.visibility || document.getElementById('row-horse'+horsesBefore).style.visibility==='visible','A newly added horse row becomes visible');
            check(!document.getElementById('horse-map-'+horsesBefore).hidden,'A registered horse exposes its map locator');
        }
        check(SavegameEditor._getHorseCount()>0,'Fixture provides at least one horse');
        const horseIndex=SavegameEditor._getActiveHorseIndex();
        check(horseIndex>=0,'An active horse is selected automatically');
        SavegameEditor.editHorseOnMap(horseIndex);
        equal(currentTab,'map','Horse locator opens the map');
        equal(document.querySelector('[data-map-tool=horse]').getAttribute('aria-pressed'),'true','Horse locator activates the horse tool');
        document.getElementById('map-auto-height').checked=false;
        document.getElementById('map-y').value='222';
        clickWorld(4321,-4321);
        equal(SavegameEditor._getHorsePosition(),[4321,222,-4321],'Clicking the map moves the active horse');
        check(!document.getElementById('map-horse-marker').hidden,'The horse marker is shown on the map');
        SavegameEditor.save();
        const horseSaved=tempFile._u8array.slice();
        loadSavegameFiles([new File([horseSaved],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));
        equal(SavegameEditor._getHorsePosition(),[4321,222,-4321],'Horse position survives save and reload');
        showTab('map');check(!document.getElementById('map-horse-marker').hidden,'Horse marker is restored after reload');
        document.getElementById('map-show-horses').checked=false;document.getElementById('map-show-horses').dispatchEvent(new Event('change'));
        check(document.getElementById('map-horse-marker').hidden,'Horse marker can be hidden');
        document.getElementById('map-show-horses').checked=true;document.getElementById('map-show-horses').dispatchEvent(new Event('change'));

        setValue('pos-x',1234);setValue('pos-y',250);setValue('pos-z',-1234);setValue('pos-maptype','MainField');setValue('pos-map',guessMainFieldGridInternal(1234,-1234));
        showTab('map');
        const shrineOpen=SavegameEditor._searchHash(BOTW_Data.SHRINE_OPEN[0]),shrineVisit=SavegameEditor._searchHash(BOTW_Data.LOCATION_GROUPS.shrines[0]);
        tempFile.writeU32(shrineOpen+4,0);tempFile.writeU32(shrineVisit+4,0);
        tool('activate');const marker=document.querySelector('#map-markers .shrine');marker.click();
        equal([tempFile.readU32(shrineOpen+4),tempFile.readU32(shrineVisit+4)],[1,1],'Opening one shrine updates its own activation and map records');
        const markerBox=document.querySelector('#map-markers .shrine').getBoundingClientRect();check(markerBox.width<30 && markerBox.height<30,'Map markers remain compact');
        SavegameEditor.save();const saved=tempFile._u8array.slice();loadSavegameFiles([new File([saved],'game_data.sav')]);await new Promise(resolve=>setTimeout(resolve,200));
        equal([getValue('pos-x'),getValue('pos-y'),getValue('pos-z')],[1234,250,-1234],'Map position survives save and reimport');
        const originalSaveAs=window.saveAs;let downloadedName='';window.saveAs=(blob,name)=>downloadedName=name;
        try{await BOTWMap.saveTrackFile(new Uint8Array([1,2]).buffer,'trackblock00.sav');}finally{window.saveAs=originalSaveAs;}
        equal(downloadedName,'trackblock00-edited.sav','Web export uses a separate filename');
        if(trackerBase64){
            const original=Uint8Array.from(atob(trackerBase64),c=>c.charCodeAt(0)),result=new Uint8Array(BOTWMap.patchTrack(original.buffer,0,[{x:-100,z:-200},{x:200,z:300}]));
            equal(result.length,original.length,'Footprint export preserves the trackblock size');
            let unrelated=0;for(let i=0;i<original.length;i++)if((i<80||i>=1280)&&original[i]!==result[i])unrelated++;
            equal(unrelated,0,'Footprint export preserves header, time and other segments');
            const v=new DataView(result.buffer),first=v.getUint32(80,true),last=v.getUint32(80+299*4,true);
            const decode=w=>{let z=w&8191,x=(w>>>13)&16383;if(x>8192)x=8192-x;if(z>4096)z=4096-z;return [x,z]};
            equal(decode(first),[-100,-200],'First painted footprint encodes coordinates');equal(decode(last),[200,300],'Last painted footprint encodes coordinates');
            const multi=new DataView(BOTWMap.patchTrack(original.buffer,0,[[{x:1,z:2},{x:10,z:20}],[{x:30,z:40},{x:50,z:60}]]));
            let breaks=0;for(let i=0;i<300;i++)if((multi.getUint32(80+i*4,true)>>>27)===0x12)breaks++;
            equal(breaks,1,'Separate painted strokes are separated by a warp event');

        }
        showTab('map');return {checks,realTracker:!!trackerBase64};
    }finally{MarcDialogs.alert=alert}
}

async function footprintChecks(probeBase64, originalBase64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++};
    const decode=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    async function load(bytes){
        loadSavegameFiles([new File([bytes],'game_data.sav')]);
        await new Promise(resolve=>setTimeout(resolve,200));
    }
    const bytes=decode(probeBase64 || originalBase64);
    await load(bytes);
    const offset=SavegameEditor.Offsets.FIRST_TOUCHDOWN;
    if(typeof offset!=='number')return {checks,skipped:'FirstTouchdown missing'};
    const field=document.getElementById('checkbox-footprint-mode');
    check(!field.disabled && field.checked===!!tempFile.readU32(offset),'Footprint checkbox reads the save state');
    SavegameEditor.save();const before=tempFile._u8array.slice();const wasChecked=field.checked;
    field.checked=!wasChecked;SavegameEditor.save();
    check(tempFile.readU32(offset)===(wasChecked?0:1),'Footprint state writes FirstTouchdown');
    const after=tempFile._u8array.slice();
    check(after.every((v,i)=>i>=offset && i<offset+4 || v===before[i]),'Footprint toggle leaves unrelated bytes unchanged');
    await load(after);
    check(document.getElementById('checkbox-footprint-mode').checked===!wasChecked,'Footprint state survives reload');
    const missing=after.slice();new DataView(missing.buffer).setUint32(offset-4,0,true);
    await load(missing);
    check(document.getElementById('checkbox-footprint-mode').disabled && document.getElementById('row-footprint-mode').style.display==='none','Missing flag is unavailable and clears stale state');
    SavegameEditor.save();
    check(new DataView(tempFile._u8array.buffer).getUint32(offset-4,true)===0,'Saving does not recreate a missing flag');
    await load(decode(originalBase64));
    return {checks,usedProbe:!!probeBase64};
}

async function expansionChecks(fixtures, originalBase64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++};
    const equal=(a,b,message)=>check(JSON.stringify(a)===JSON.stringify(b),message+': '+JSON.stringify({actual:a,expected:b}));
    const decode=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    async function load(bytes){
        loadSavegameFiles([new File([bytes],'game_data.sav')]);
        for(let attempt=0;attempt<200;attempt++){
            if(tempFile && tempFile._u8array){await new Promise(resolve=>setTimeout(resolve,50));return}
            await new Promise(resolve=>setTimeout(resolve,20));
        }
        throw new Error('Expansion fixture failed to load');
    }
    const field=hash=>{const offset=SavegameEditor._searchHash(hash);return offset===false?null:tempFile.readU32(offset+4)};
    const originals=fixtures.filter(item=>/game_data_master_sword_(150|180)\.sav$/.test(item.name));
    for(const item of originals){
        await load(decode(item.data));equal(BOTW_Data.MAP_TOWER_OPEN.map(field),Array(15).fill(1),'Both supplied saves have all towers open');
        equal(scalingScore(scalingEntries()),item.name.includes('_150')?8495:12675,'Real fixture scaling score matches the LevelSensor table');
        equal(scalingEntries().length,50,'All 50 scaling fields exist in the supplied save');
        equal(getLynelTargets().unknown,true,'Neither fixture contains the runtime mode field');
    }
    const fresh=fixtures.find(item=>item.name==='game_data_simple_no_extra_bag_cell.sav');
    if(!fresh){await load(decode(originalBase64));return {checks,skipped:'early-game fixture missing'}}
    await load(decode(fresh.data));
    const alert=MarcDialogs.alert, messages=[];MarcDialogs.alert=value=>messages.push(value);
    try{
        equal(BOTW_Data.MAP_TOWER_OPEN.map(field),Array(15).fill(0),'The early save has no open towers');
        const stableBefore=BOTW_Data.LOCATION_GROUPS.stables.map(field);
        const mapBefore=tempFile._u8array.slice();
        visitLocationGroup('towers');
        check(BOTW_Data.LOCATION_GROUPS.towers.every(hash=>field(hash)>0),'Visiting towers updates the tower location group');
        equal(BOTW_Data.LOCATION_GROUPS.stables.map(field),stableBefore,'Visiting towers leaves stables unchanged');
        openAllTowers();check(BOTW_Data.MAP_TOWER_OPEN.every(hash=>field(hash)===1),'Opening towers sets the 15 tower activation flags');
        check(messages.at(-1).includes('本次新开启 15') && messages.at(-1).includes('15 / 15'),'Tower message distinguishes added and total');
        openAllTowers();check(messages.at(-1).includes('本次新开启 0') && messages.at(-1).includes('15 / 15'),'Repeated tower action explains that all are already open');
        for(const hash of BOTW_Data.LOCATION_GROUPS.towers)tempFile.writeU32(SavegameEditor._searchHash(hash)+4,0);
        openAllTowers();check(BOTW_Data.LOCATION_GROUPS.towers.every(hash=>field(hash)>0),'Already lit towers also regain missing location records');

        const clearHash=4155100516, clearBefore=field(clearHash), enterHash=0x37baa29d, enterBefore=field(enterHash);
        openAllShrines();check(BOTW_Data.SHRINE_OPEN.every(hash=>field(hash)===1),'Opening shrines updates their separate open flags');
        check(BOTW_Data.LOCATION_GROUPS.shrines.every(hash=>field(hash)>0),'Opening shrine warps also makes their map locations visible');
        equal(messages.at(-1),'神庙传送点已开启（136 / 136）。','Shrine opening confirmation is concise');
        openAllShrines();equal(messages.at(-1),'神庙传送点已开启（136 / 136）。','Repeated shrine confirmation shows current state');
        for(const hash of BOTW_Data.LOCATION_GROUPS.shrines)tempFile.writeU32(SavegameEditor._searchHash(hash)+4,0);
        openAllShrines();check(BOTW_Data.LOCATION_GROUPS.shrines.every(hash=>field(hash)>0),'Existing open flags still repair missing discovery records');
        equal(field(enterHash),enterBefore,'Opening shrine warps does not mark shrines as entered');
        const savedSearch=SavegameEditor._searchHash;
        try{
            SavegameEditor._searchHash=function(hash){return BOTW_Data.MAP_TOWER_OPEN.includes(hash)?false:savedSearch.call(this,hash)};
            openAllTowers();check(messages.at(-1).includes('未找到') && messages.at(-1).includes('无法开启'),'Missing tower fields are reported as unavailable rather than already open');
        }finally{SavegameEditor._searchHash=savedSearch;}
        equal(field(clearHash),clearBefore,'Opening shrines does not complete their challenges');
        const mapOffsets=[...BOTW_Data.LOCATION_GROUPS.towers,...BOTW_Data.LOCATION_GROUPS.shrines,...BOTW_Data.MAP_TOWER_OPEN,...BOTW_Data.SHRINE_OPEN].map(hash=>SavegameEditor._searchHash(hash)).filter(offset=>offset!==false).map(offset=>offset+4);
        let mapUnrelated=0;
        for(let i=0;i<mapBefore.length;i++)if(mapBefore[i]!==tempFile._u8array[i] && !mapOffsets.some(offset=>i>=offset && i<offset+4))mapUnrelated++;
        equal(mapUnrelated,0,'Location operations preserve all unrelated save bytes');
        visitLocationGroup('towers');check(messages.at(-1).includes('本次新增访问 0') && messages.at(-1).includes('15 / 15'),'Repeated visit shows the existing total');
        const towerVisitOffsets=BOTW_Data.LOCATION_GROUPS.towers.map(hash=>SavegameEditor._searchHash(hash)+4);
        tempFile.writeU32(towerVisitOffsets[0],3);
        const visitBefore=tempFile._u8array.slice(),towerOpenBefore=BOTW_Data.MAP_TOWER_OPEN.map(field);
        clearLocationGroup('towers');check(BOTW_Data.LOCATION_GROUPS.towers.every(hash=>field(hash)===0),'Clearing visit removes all visit counts including values above one');
        check(messages.at(-1).includes('本次清除 15') && messages.at(-1).includes('0 / 15'),'Clear visit reports changed and remaining counts');
        equal(BOTW_Data.MAP_TOWER_OPEN.map(field),towerOpenBefore,'Clearing tower visits preserves tower activation');
        equal(BOTW_Data.LOCATION_GROUPS.stables.map(field),stableBefore,'Clearing tower visits preserves other location categories');
        let visitUnrelated=0;for(let i=0;i<visitBefore.length;i++)if(visitBefore[i]!==tempFile._u8array[i] && !towerVisitOffsets.some(offset=>i>=offset && i<offset+4))visitUnrelated++;
        equal(visitUnrelated,0,'Clearing tower visits preserves other bytes including map pins');
        clearLocationGroup('towers');check(messages.at(-1).includes('本次清除 0'),'Clearing visit twice is idempotent');
        SavegameEditor.save();await load(tempFile._u8array.slice());
        check(BOTW_Data.LOCATION_GROUPS.towers.every(hash=>field(hash)===0),'Cleared visits survive save and reimport');
        visitLocationGroup('towers');check(messages.at(-1).includes('本次新增访问 15'),'After clearing, all towers can be marked visited again');
        for(const group of ['towers','stables','towns','beasts','other','shrines'])check(!!document.querySelector('button[onclick="clearLocationGroup(\''+group+'\')"]'),'Every location category has a clear visit button');
        const beforeClose=tempFile._u8array.slice(),visitedBefore=BOTW_Data.LOCATION_GROUPS.towers.map(field);
        closeAllTowers();check(BOTW_Data.MAP_TOWER_OPEN.every(hash=>field(hash)===0),'Closing towers clears their map activation flags');
        check(messages.at(-1).includes('本次关闭 15') && messages.at(-1).includes('0 / 15'),'Tower closing reports changed and remaining counts');
        closeAllTowers();check(messages.at(-1).includes('本次关闭 0'),'Closing towers twice is idempotent');
        closeAllShrines();check(BOTW_Data.SHRINE_OPEN.every(hash=>field(hash)===0),'Closing shrines clears their warp flags');
        check(BOTW_Data.LOCATION_GROUPS.shrines.every(hash=>field(hash)>0),'Closing shrine warps preserves map discovery');
        check(messages.at(-1).includes('本次关闭 136') && messages.at(-1).includes('0 / 136'),'Shrine closing reports changed and remaining counts');
        equal(field(clearHash),clearBefore,'Closing shrine warp points preserves shrine completion');
        equal(BOTW_Data.LOCATION_GROUPS.towers.map(field),visitedBefore,'Closing towers preserves visit history');
        const closeOffsets=[...BOTW_Data.MAP_TOWER_OPEN,...BOTW_Data.SHRINE_OPEN].map(hash=>SavegameEditor._searchHash(hash)).filter(offset=>offset!==false).map(offset=>offset+4);
        let closeUnrelated=0;for(let i=0;i<beforeClose.length;i++)if(beforeClose[i]!==tempFile._u8array[i] && !closeOffsets.some(offset=>i>=offset && i<offset+4))closeUnrelated++;
        equal(closeUnrelated,0,'Closing map targets preserves all unrelated save bytes');
        try{
            SavegameEditor._searchHash=function(hash){return BOTW_Data.MAP_TOWER_OPEN.includes(hash)?false:savedSearch.call(this,hash)};
            closeAllTowers();check(messages.at(-1).includes('未找到') && messages.at(-1).includes('无法关闭'),'Missing tower fields are reported when closing');
        }finally{SavegameEditor._searchHash=savedSearch;}
        SavegameEditor.save();await load(tempFile._u8array.slice());
        check(BOTW_Data.MAP_TOWER_OPEN.concat(BOTW_Data.SHRINE_OPEN).every(hash=>field(hash)===0),'Closed flags survive saving and reimport');
        openAllTowers();openAllShrines();
        check(BOTW_Data.MAP_TOWER_OPEN.concat(BOTW_Data.SHRINE_OPEN).every(hash=>field(hash)===1),'Closed map targets can be reopened');
        check(BOTW_Data.LOCATION_GROUPS.shrines.length===136 && BOTW_Data.LOCATION_GROUPS.shrines.every(hash=>!!BOTW_Data.COORDS[hash]),'All 136 shrine locations have coordinates');
        const previousPins=mapPinCount;pinLocationGroup('stables');
        check(mapPinCount>previousPins && mapPinCount<=MAX_MAP_PINS,'Adding stable pins respects the map pin capacity');
        const afterPins=mapPinCount;pinLocationGroup('stables');
        equal(mapPinCount,afterPins,'Adding the same pins twice does not duplicate them');
        equal(BOTW_Data.LOCATION_GROUPS.stables.map(field),stableBefore,'Adding pins does not mark locations visited');
        const beforeRemove=mapPinCount;
        addMapPin(SavegameEditor.Constants.ICON_TYPES.LEAF,[4321,0,1234]);mapPinCount++;
        removeGroupPins('stables');
        equal(mapPinCount,1,'Removing stable pins preserves an unrelated pin and compacts slots');
        const preserved=[];iterateMapPins((v)=>{if(v!==0xffffffff)preserved.push(v);return true});
        equal(preserved,[SavegameEditor.Constants.ICON_TYPES.LEAF],'The unrelated pin survives');
        clearMapPins();
        for(const [set,clear,hashes] of [[defeatAllHinox,clearHinox,BOTW_Data.DEFEATED_HINOX],[defeatAllTalus,clearTalus,BOTW_Data.DEFEATED_TALUS],[defeatAllMolduga,clearMolduga,BOTW_Data.DEFEATED_MOLDUGA]]){
            set();clear();check(hashes.every(hash=>field(hash)===0),'Clearing boss flags reverses the corresponding operation');
        }
        unlockKoroks();clearKoroks();check(BOTW_Data.KOROKS.every(hash=>field(hash)===0),'Clearing Koroks resets their collection flags');
        const scoreEntries=scalingEntries();
        equal(document.querySelectorAll('#scaling-entries .scaling-entry').length,50,'Every scoring source is displayed');
        const entry=BOTW_Data.SCALING_FLAGS[0], countField=document.getElementById('scaling-count-0'), scoreBefore=scalingScore(scalingEntries());
        const offset=SavegameEditor._searchHash(entry.hash),oldCount=tempFile.readU32(offset+4);
        const nextCount=oldCount===3?4:3;countField.value=nextCount;countField.dispatchEvent(new Event('input',{bubbles:true}));
        equal(tempFile.readU32(offset+4),nextCount,'Editing an individual count writes its own field');
        equal(Number(document.getElementById('number-scaling-score').value),scoreBefore+(nextCount-oldCount)*entry.point,'Individual count updates total in real time');
        equal(countField.nextElementSibling.textContent,(nextCount*entry.point)+' 分','Individual contribution is updated');
        for(const max of [10,2,1]){
            const index=BOTW_Data.SCALING_FLAGS.findIndex(e=>e.max===max), source=BOTW_Data.SCALING_FLAGS[index], box=document.getElementById('scaling-count-'+index);
            check(box.parentElement.querySelector('label').textContent.includes('0～'+max),'Per-enemy count limit is visible');
            box.value=999;box.dispatchEvent(new Event('input',{bubbles:true}));
            equal(Number(box.value),max,'Input above limit clamps to '+max);
            equal(field(source.hash),max,'Clamped value is stored');
            equal(box.nextElementSibling.textContent,(max*source.point)+' 分','Contribution uses clamped count');
            equal(Number(document.getElementById('number-scaling-score').value),scalingScore(scalingEntries()),'Total uses clamped count');
            box.value=-1;box.dispatchEvent(new Event('input',{bubbles:true}));equal(Number(box.value),0,'Negative input clamps to zero');
            box.value=999;box.dispatchEvent(new Event('input',{bubbles:true}));
        }
        countField.value='';countField.dispatchEvent(new Event('input',{bubbles:true}));
        countField.dispatchEvent(new Event('change',{bubbles:true}));equal(Number(countField.value),entry.max,'Empty input restores last valid count');
        SavegameEditor.save();await load(tempFile._u8array.slice());
        equal(Number(document.getElementById('scaling-count-0').value),entry.max,'Clamped count survives save and reimport');
        const scalingSearch=SavegameEditor._searchHash;
        try{
            SavegameEditor._searchHash=function(hash){return hash===entry.hash?false:scalingSearch.call(this,hash)};loadScalingScore();
            check(document.getElementById('scaling-count-0').disabled,'Unavailable scaling fields are visible but cannot be edited');
        }finally{SavegameEditor._searchHash=scalingSearch;loadScalingScore();}
        const unrelatedHash=SavegameEditor.Offsets.RUPEES,unrelatedValue=tempFile.readU32(unrelatedHash);
        document.getElementById('number-scaling-score').value='1000';setScalingScore();
        equal(scalingScore(scalingEntries()),1000,'Setting hidden score updates real weighted counters');
        equal(Number(document.getElementById('scaling-count-0').value),tempFile.readU32(SavegameEditor._searchHash(BOTW_Data.SCALING_FLAGS[0].hash)+4),'Total score setting refreshes individual counts');
        equal(tempFile.readU32(unrelatedHash),unrelatedValue,'Setting hidden score preserves unrelated fields');
        SavegameEditor.save();await load(tempFile._u8array.slice());
        equal(scalingScore(scalingEntries()),1000,'Hidden score survives save and reimport');
        const masterBefore=BOTW_Data.LYNEL_MASTER.map(field);
        defeatAllLynels();check(BOTW_Data.LYNEL_COMMON.every(hash=>field(hash)===1),'Shared overworld Lynel flags are set');
        equal(BOTW_Data.LYNEL_MASTER.map(field),masterBefore,'Master-only Lynel is not changed when the mode cannot be determined');
        check(messages.some(message=>message.includes('存档未提供模式字段')),'Unknown mode is explained to the user');
        document.getElementById('select-lynel-mode').value='master';
        defeatAllLynels();check(BOTW_Data.LYNEL_MASTER.every(hash=>field(hash)===1),'Explicit Master Mode includes the exclusive Lynel');
        clearLynels();check(BOTW_Data.LYNEL_COMMON.concat(BOTW_Data.LYNEL_MASTER).every(hash=>field(hash)===0),'Clearing Lynels resets both mode variants');
        document.getElementById('select-lynel-mode').value='auto';
        const search=SavegameEditor._searchHash;const rupeesHash=SavegameEditor.Offsets.RUPEES-4;
        try{
            tempFile.writeU32(rupeesHash+4,1);
            SavegameEditor._searchHash=function(hash){return hash===1672255862?rupeesHash:search.call(this,hash)};
            check(getLynelTargets().hashes.length===BOTW_Data.LYNEL_COMMON.length+BOTW_Data.LYNEL_MASTER.length,'Known Master Mode includes its exclusive actor');
        }finally{SavegameEditor._searchHash=search}
        await load(decode(fresh.data));
        const duplicateZora=Array.from(document.querySelectorAll('#container-other .row-items')).filter(row=>SavegameEditor._getHeroSoulKind(SavegameEditor._loadItemName(Number(row.dataset.itemIndex)))==='Zora');
        if(duplicateZora.length>1){
            const selector=duplicateZora[0].querySelector('.hero-type'),before=selector.value;
            selector.value=before==='Obj_HeroSoul_Zora'?'Obj_DLC_HeroSoul_Zora':'Obj_HeroSoul_Zora';selector.dispatchEvent(new Event('change',{bubbles:true}));
            equal(selector.value,before,'Conflicting existing Champion duplicates are preserved and the switch is rejected');
        }
        let existingZora;
        while((existingZora=Array.from(document.querySelectorAll('#container-other .row-items')).find(row=>SavegameEditor._getHeroSoulKind(SavegameEditor._loadItemName(Number(row.dataset.itemIndex)))==='Zora')))
            SavegameEditor.removeItem(Number(existingZora.dataset.itemIndex));
        for(const category of ['food','other']){
            showTab(category);SavegameEditor.addItem();
            check(SavegameEditor.selectItem.isConnected && SavegameEditor.selectItem.querySelectorAll('optgroup').length===1 && SavegameEditor.selectItem.firstElementChild===SavegameEditor.selectItem.categories[category],'New '+category+' selector contains only its category');
            if(category==='other'){
                const i=currentEditingItem;SavegameEditor.selectItem.value='Obj_HeroSoul_Zora';SavegameEditor._finishEditingItem();
                let row=SavegameEditor._getRowFromItemNumber(i),selector=row.querySelector('.hero-type');
                check(!!selector && selector.options.length===2,'Champion power provides a two-version selector: '+SavegameEditor._loadItemName(i)+' / '+messages.at(-1));
                equal(field(SavegameEditor.Constants.HERO_SOUL_FLAGS.Zora[0]),1,'Adding a Champion power sets its acquisition flag');
                selector.value='Obj_DLC_HeroSoul_Zora';selector.dispatchEvent(new Event('change',{bubbles:true}));
                equal(SavegameEditor._loadItemName(i),'Obj_DLC_HeroSoul_Zora','Champion power switches to plus');
                equal(field(SavegameEditor.Constants.HERO_SOUL_FLAGS.Zora[1]),1,'Champion plus flag follows the selected version');
                SavegameEditor.save();await load(tempFile._u8array.slice());
                row=SavegameEditor._getRowFromItemNumber(i);selector=row.querySelector('.hero-type');
                equal(selector.value,'Obj_DLC_HeroSoul_Zora','Champion plus survives save and reimport');
                equal(field(SavegameEditor.Constants.HERO_SOUL_FLAGS.Zora[1]),1,'Champion plus flag survives reimport');
                check(SavegameEditor._getAvailableOtherIds(-1).indexOf('Obj_HeroSoul_Zora')===-1 && SavegameEditor._getAvailableOtherIds(-1).indexOf('Obj_DLC_HeroSoul_Zora')===-1,'The other version cannot be added as a duplicate');
                selector=row.querySelector('.hero-type');selector.value='Obj_HeroSoul_Zora';selector.dispatchEvent(new Event('change',{bubbles:true}));
                equal(field(SavegameEditor.Constants.HERO_SOUL_FLAGS.Zora[1]),0,'Switching to the basic power clears the plus flag');
                row.querySelector('.item-delete').click();
                equal(field(SavegameEditor.Constants.HERO_SOUL_FLAGS.Zora[0]),0,'Deleting the only Champion power clears its acquisition flag');
                equal(field(SavegameEditor.Constants.HERO_SOUL_FLAGS.Zora[1]),0,'Deleting the only Champion power clears its plus flag');
            }else SavegameEditor._finishEditingItem();
        }
        await load(decode(fresh.data));
        document.getElementById('number-rupees').value='4321';
        const existing=Array.from(document.querySelectorAll('.item-number')).map(span=>SavegameEditor._loadItemName(Number(span.textContent.slice(1))));
        SavegameEditor.addAllItems('clothes');
        check(document.querySelectorAll('#container-clothes .row-items').length===100,'Bulk armor respects the 100 item game limit');
        check(document.getElementById('add-all-clothes').textContent==='添加所有其他物品','Existing armor changes the bulk button label');
        SavegameEditor.addAllItems('materials');
        const materialRows=Array.from(document.querySelectorAll('#container-materials .row-items'));
        check(materialRows.length<=160 && materialRows.length>0,'Bulk materials respect the game limit');
        const keys=materialRows.map(row=>SavegameEditor._getMaterialTypeKey(SavegameEditor._loadItemName(Number(row.dataset.itemIndex))));
        equal(new Set(keys).size,keys.length,'Bulk materials do not introduce alias duplicates');
        equal(existing.map((_,i)=>SavegameEditor._loadItemName(i)),existing,'Bulk additions preserve existing items and order');
        equal(Number(document.getElementById('number-rupees').value),4321,'Bulk additions preserve unsaved edits');
        check(document.querySelectorAll('.item-number').length<=SavegameEditor.Constants.MAX_ITEMS,'Bulk additions respect total save capacity');
        const saved=tempFile._u8array.slice();SavegameEditor.save();await load(tempFile._u8array.slice());
        check(document.querySelectorAll('#container-clothes .row-items').length===100,'Bulk armor survives reimport');
        equal(document.querySelectorAll('#container-materials .row-items').length,materialRows.length,'Bulk materials survive reimport');
    }finally{MarcDialogs.alert=alert}
    await load(decode(originalBase64));
    return {checks};
}

async function durabilityChecks(fixtures, originalBase64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++};
    const equal=(a,b,message)=>check(JSON.stringify(a)===JSON.stringify(b),message+': '+JSON.stringify({actual:a,expected:b}));
    const decode=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    async function load(bytes){
        loadSavegameFiles([new File([bytes],'game_data.sav')]);
        for(let attempt=0;attempt<200;attempt++){
            if(tempFile && tempFile._u8array){await new Promise(resolve=>setTimeout(resolve,50));return}
            await new Promise(resolve=>setTimeout(resolve,20));
        }
        throw new Error('Durability fixture failed to load');
    }
    const input=i=>document.getElementById('number-item'+i);
    const raw=i=>tempFile.readU32(SavegameEditor._getItemQuantityOffset(i));
    const first=category=>{
        const row=Array.from(document.querySelectorAll('#container-'+category+' .row-items')).find(row=>SavegameEditor._isEquipment(SavegameEditor._loadItemName(Number(row.dataset.itemIndex))));
        if(!row)throw new Error('Missing '+category+' fixture');
        return Number(row.dataset.itemIndex);
    };
    const fresh=fixtures.find(item=>item.name==='game_data_simple_no_extra_bag_cell.sav');
    await load(decode(fresh?fresh.data:originalBase64));
    SavegameEditor.save();
    const indices=['weapons','bows','shields'].map(first);
    const initialRaw=[1,1001,0xffffffff];
    indices.forEach((i,index)=>tempFile.writeU32(SavegameEditor._getItemQuantityOffset(i),initialRaw[index]));
    const untouched=tempFile._u8array.slice();
    await load(untouched);
    equal(indices.map(i=>input(i).value),['0.01','10.01','42949672.95'],'Raw durability values are displayed divided by 100 without losing fractions or unusual values');
    SavegameEditor.save();
    equal(indices.map(raw),initialRaw,'Saving without edits preserves all raw durability values');
    let changed=0;
    for(let i=0;i<untouched.length;i++)if(tempFile._u8array[i]!==untouched[i])changed++;
    equal(changed,0,'Saving without edits preserves all unrelated bytes');
    const requested=['10','12.34','0.01'];
    indices.forEach((i,index)=>{input(i).value=requested[index];input(i).dispatchEvent(new Event('change',{bubbles:true}))});
    SavegameEditor.save();
    equal(indices.map(raw),[1000,1234,1],'Edited durability is stored in hundredths');
    await load(tempFile._u8array.slice());
    equal(indices.map(i=>input(i).value),requested,'Decimal durability survives save and reimport');
    const bow=indices[1];
    SavegameEditor.editItem2(bow,'NormalArrow');
    equal(input(bow).value,'1234','Converting equipment to an arrow preserves the raw value');
    SavegameEditor.editItem2(bow,'Weapon_Bow_001');
    equal(input(bow).value,'12.34','Converting back restores durability units');
    for(const category of ['weapons','bows','shields']){
        showTab(category);
        if(SavegameEditor._getEquipmentCount(category)>=SavegameEditor._getEquipmentCapacity(category)){
            const rows=Array.from(document.querySelectorAll('#container-'+category+' .row-items')).filter(row=>SavegameEditor._isEquipment(SavegameEditor._loadItemName(Number(row.dataset.itemIndex))));
            SavegameEditor.removeItem(Number(rows.at(-1).dataset.itemIndex));
        }
        SavegameEditor.addItem();
        const i=currentEditingItem;SavegameEditor._finishEditingItem();
        equal(input(i).value,'1','A newly added '+category+' item starts at one durability unit');
        SavegameEditor.save();equal(raw(i),100,'New equipment durability is stored as 100');
    }
    showTab('weapons');
    const source=first('weapons');
    input(source).value='12.34';input(source).dispatchEvent(new Event('change',{bubbles:true}));
    const previousCount=document.querySelectorAll('.item-number').length;
    SavegameEditor.copyItem(source);
    equal(input(previousCount).value,'12.34','Copy preserves fractional durability');
    SavegameEditor.save();equal(raw(previousCount),1234,'Copied fractional durability is saved correctly');
    let arrow=Array.from(document.querySelectorAll('#container-bows .row-items')).find(row=>SavegameEditor.Constants.ARROW_IDS.includes(SavegameEditor._loadItemName(Number(row.dataset.itemIndex))));
    if(!arrow){
        showTab('bows');SavegameEditor.addItem();const i=currentEditingItem;
        SavegameEditor.selectItem.value='NormalArrow';SavegameEditor._finishEditingItem();
        arrow=SavegameEditor._getRowFromItemNumber(i);
    }
    const arrowIndex=Number(arrow.dataset.itemIndex);input(arrowIndex).value='65536';SavegameEditor.save();equal(raw(arrowIndex),65536,'Arrow quantities remain unscaled');
    await load(decode(originalBase64));
    return {checks};
}

async function obliteratorChecks(fixtures, originalBase64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++};
    const equal=(a,b,message)=>check(JSON.stringify(a)===JSON.stringify(b),message+': '+JSON.stringify({actual:a,expected:b}));
    const decode=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    async function load(bytes){
        loadSavegameFiles([new File([bytes],'game_data.sav')]);
        for(let attempt=0;attempt<200;attempt++){
            if(tempFile && tempFile._u8array){await new Promise(resolve=>setTimeout(resolve,50));return}
            await new Promise(resolve=>setTimeout(resolve,20));
        }
        throw new Error('Obliterator fixture failed to load');
    }
    const rows=()=>Array.from(document.querySelectorAll('#container-weapons .row-items')).filter(row=>SavegameEditor._loadItemName(Number(row.dataset.itemIndex))==='Weapon_Sword_503');
    const fields=row=>{
        const i=Number(row.dataset.itemIndex);
        const slot=SavegameEditor._getItemModifierIndex(i,'weapons');
        return [SavegameEditor._loadItemName(i),tempFile.readU32(SavegameEditor._getItemQuantityOffset(i)),tempFile.readU32(SavegameEditor.Offsets.FLAGS_WEAPON+slot*8),tempFile.readU32(SavegameEditor.Offsets.FLAGSV_WEAPON+slot*8)];
    };
    const expected=[['Weapon_Sword_503',4000,445,120],['Weapon_Sword_503',100,445,120]];
    for(const fixture of fixtures.filter(item=>/game_data_master_sword_(150|180)\.sav$/.test(item.name))){
        await load(decode(fixture.data));
        equal(rows().map(fields),expected,'The two original 503 records match the preset data');
        check(rows().every(row=>!row.querySelector('.obliterator-presets')),'Imported 503 items have no preset controls');
        check(rows().every(row=>row.querySelector('.item-name').textContent.includes('剧情版 503')),'Imported 503 items have a distinct name');
        check(rows().every(row=>row.querySelector('select[id^="select-modifier-"]').selectedOptions[0].textContent==='附魔'),'Existing 0x1bd values use the requested name');
    }
    const fresh=fixtures.find(item=>item.name==='game_data_simple_no_extra_bag_cell.sav');
    await load(decode(fresh?fresh.data:originalBase64));
    showTab('weapons');
    if(SavegameEditor._getEquipmentCount('weapons')>=SavegameEditor._getEquipmentCapacity('weapons')){
        const equipment=document.querySelectorAll('#container-weapons .row-items');
        SavegameEditor.removeItem(Number(equipment[equipment.length-1].dataset.itemIndex));
    }
    SavegameEditor.addItem();
    check(Array.from(SavegameEditor.selectItem.options).some(option=>option.value==='Weapon_Sword_503'),'The cutscene sword is selectable when adding');
    SavegameEditor.selectItem.value='Weapon_Sword_503';SavegameEditor._finishEditingItem();
    let row=rows().at(-1);
    check(!!row && !row.querySelector('.obliterator-presets'),'Selecting 503 does not add preset controls');
    check(row.querySelector('img').getAttribute('src').includes('Weapon_Sword.png'),'503 uses a visible sword sprite');
    SavegameEditor.save();
    const baseline=tempFile._u8array.slice();
    const i=Number(row.dataset.itemIndex);
    const slot=SavegameEditor._getItemModifierIndex(i,'weapons');
    const allowed=[SavegameEditor._getItemQuantityOffset(i),SavegameEditor.Offsets.FLAGS_WEAPON+slot*8,SavegameEditor.Offsets.FLAGSV_WEAPON+slot*8];
    for(const wanted of expected){
        const selector=row.querySelector('select[id^="select-modifier-weapons-"]');
        check(Array.from(selector.options).filter(option=>option.value==='445' && option.textContent==='附魔').length===1,'The named enchantment is available exactly once');
        selector.value='445';
        row.querySelector('input[id^="number-modifier-weapons-value-"]').value='120';
        row.querySelector('input[id^="number-item"]').value=String(wanted[1]/100);
        SavegameEditor.save();
        equal(fields(row),wanted,'Manual editing writes the selected ID, durability, modifier and value');
        let unrelated=0;
        for(let offset=0;offset<baseline.length;offset++)if(baseline[offset]!==tempFile._u8array[offset] && !allowed.some(start=>offset>=start && offset<start+4))unrelated++;
        equal(unrelated,0,'Manual editing preserves all unrelated save bytes');
    }
    await load(tempFile._u8array.slice());
    row=rows().at(-1);
    equal(fields(row),expected[1],'Manual values survive save and reimport');
    const firstWeapon=document.querySelector('#container-weapons .row-items');
    SavegameEditor.removeItem(Number(firstWeapon.dataset.itemIndex));
    row=rows().at(-1);
    row.querySelector('input[id^="number-item"]').value='40';SavegameEditor.save();
    equal(fields(row),expected[0],'Manual editing still addresses the correct row after reindexing');
    SavegameEditor.editItem2(Number(row.dataset.itemIndex),'Weapon_Sword_001');
    check(!row.querySelector('.obliterator-presets'),'Changing away from 503 has no preset controls');
    await load(decode(originalBase64));
    return {checks};
}

async function selectorFilteringChecks(base64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++};
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    async function load(){
        loadSavegameFiles([new File([bytes],'game_data.sav')]);
        for(let i=0;i<200;i++){if(tempFile && tempFile._u8array){await new Promise(r=>setTimeout(r,50));return}await new Promise(r=>setTimeout(r,20))}
        throw new Error('Selector fixture failed to load');
    }
    await load();
    const allGroups=Object.keys(SavegameEditor.selectItem.categories);
    for(const category of ['weapons','bows','shields']){
        showTab(category);
        const equipment=Array.from(document.querySelectorAll('#container-'+category+' .row-items')).filter(row=>SavegameEditor._isEquipment(SavegameEditor._loadItemName(Number(row.dataset.itemIndex))));
        check(equipment.length>0,'Equipment fixture exists for '+category);
        if(SavegameEditor._getEquipmentCount(category)>=SavegameEditor._getEquipmentCapacity(category))
            SavegameEditor.removeItem(Number(equipment.at(-1).dataset.itemIndex));
        SavegameEditor.addItem();
        const selector=SavegameEditor.selectItem;
        check(selector.isConnected,'Adding '+category+' opens the item selector');
        check(selector.querySelectorAll('optgroup').length===1 && selector.firstElementChild===selector.categories[category],'Only the current category group is present');
        check(Array.from(selector.options).length>0 && Array.from(selector.options).every(option=>SavegameEditor._getItemCategory(option.value)===category),'All available options belong to '+category);
        if(category==='bows')check(SavegameEditor.Constants.ARROW_IDS.every(id=>Array.from(selector.options).some(option=>option.value===id)),'The bow category retains all six arrow types');
        const rowIndex=currentEditingItem;
        const chosen=Array.from(selector.options).find(option=>!option.disabled && option.value!==selector.value);
        if(chosen)selector.value=chosen.value;
        const selected=selector.value;
        SavegameEditor._finishEditingItem();
        check(SavegameEditor._loadItemName(rowIndex)===selected,'The selected new item is saved');
        check(selector.querySelectorAll('optgroup').length===allGroups.length,'All groups return after finishing');
        SavegameEditor.editItem(rowIndex);
        check(selector.querySelectorAll('optgroup').length===allGroups.length,'Editing an existing item retains cross-category choices');
        SavegameEditor._finishEditingItem();
    }
    showTab('weapons');
    const weapons=Array.from(document.querySelectorAll('#container-weapons .row-items'));
    if(SavegameEditor._getEquipmentCount('weapons')>=SavegameEditor._getEquipmentCapacity('weapons'))SavegameEditor.removeItem(Number(weapons.at(-1).dataset.itemIndex));
    SavegameEditor.addItem();
    check(SavegameEditor.selectItem.querySelectorAll('optgroup').length===1,'A new weapon starts with filtered choices');
    await load();
    check(currentEditingItem===null && SavegameEditor.selectItem.querySelectorAll('optgroup').length===allGroups.length,'Reimport discards the old pending selection and restores categories');
    return {checks};
}

async function runeChecks(fixtures, originalBase64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++};
    const equal=(a,b,message)=>check(JSON.stringify(a)===JSON.stringify(b),message+': '+JSON.stringify({actual:a,expected:b}));
    const original=Uint8Array.from(atob(originalBase64),c=>c.charCodeAt(0));
    async function load(bytes){
        loadSavegameFiles([new File([bytes],'game_data.sav')]);
        for(let i=0;i<200;i++){if(tempFile && tempFile._u8array && document.getElementById('icon0')){await new Promise(r=>setTimeout(r,40));return}await new Promise(r=>setTimeout(r,20))}
        throw new Error('Rune fixture failed to load');
    }
    const keys=Object.keys(SavegameEditor.Constants.RUNES);
    const field=key=>document.getElementById('rune-'+key);
    const state=()=>keys.map(key=>field(key).checked);
    const toggle=(key,value)=>{field(key).checked=value;field(key).dispatchEvent(new Event('change',{bubbles:true}))};
    const read=()=>keys.map(key=>tempFile.readU32(SavegameEditor.Offsets[SavegameEditor.Constants.RUNES[key]]));
    for(const fixture of fixtures){
        await load(Uint8Array.from(atob(fixture.data),c=>c.charCodeAt(0)));
        const expected=fixture.name==='game_data_simple_no_extra_bag_cell.sav'?0:1;
        equal(read(),keys.map(()=>expected),'Rune flags match the supplied early/advanced save');
        equal(state(),keys.map(()=>!!expected),'Switches reflect the imported save');
        SavegameEditor.save();
        equal(read(),keys.map(()=>expected),'Saving untouched rune settings preserves flags');
    }
    const fresh=fixtures.find(fixture=>fixture.name==='game_data_simple_no_extra_bag_cell.sav');
    if(fresh){
        await load(Uint8Array.from(atob(fresh.data),c=>c.charCodeAt(0)));
        SavegameEditor.save();
        const baseline=tempFile._u8array.slice();
        const allowed=keys.map(key=>SavegameEditor.Offsets[SavegameEditor.Constants.RUNES[key]]);
        for(const key of ['magnet','ice','camera','bombPlus','stasisPlus'])toggle(key,true);
        equal(state(),keys.map(()=>true),'Enabling upgrades also enables their base ability');
        SavegameEditor.save();
        equal(read(),keys.map(()=>1),'All seven ability flags save independently');
        let unrelated=0;
        for(let i=0;i<baseline.length;i++)if(baseline[i]!==tempFile._u8array[i] && !allowed.some(start=>i>=start && i<start+4))unrelated++;
        equal(unrelated,0,'Rune edits preserve every unrelated save byte');
        await load(tempFile._u8array.slice());
        equal(state(),keys.map(()=>true),'Runes survive save and reimport');
        toggle('bomb',false);toggle('stasis',false);
        check(!field('bombPlus').checked && !field('stasisPlus').checked,'Disabling base abilities also disables upgrades');
        SavegameEditor.save();
        equal(read(),[1,0,0,1,0,0,1],'Disabling base runes saves both flags');
        tempFile.writeU32(SavegameEditor.Offsets.RUNE_BOMB_PLUS,1);
        await load(tempFile._u8array.slice());
        check(!field('bomb').checked && field('bombPlus').checked,'Nonstandard original combinations are visible');
        const before=read();SavegameEditor.save();equal(read(),before,'Unmodified nonstandard combinations are preserved');
        delete SavegameEditor.Offsets.RUNE_BOMB;
        SavegameEditor._loadRunes();
        check(field('bomb').disabled && field('bombPlus').disabled,'Missing base flag disables both base and upgrade controls');
    }
    await load(original);
    return {checks,fixtures:fixtures.length};
}

async function extraFeatureChecks(base64){
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    const image=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
    const wait=()=>new Promise(resolve=>setTimeout(resolve,100));
    const check=(value,message)=>{if(!value)throw new Error(message)};
    check(!document.querySelector('#tab-home #select-master-sword-level') && !!document.querySelector('#tab-weapons #select-master-sword-level'),'Master Sword level is only displayed on the weapons page');
    check(document.querySelector('.sword-setting').textContent.includes('全局状态'),'The weapon page explains that the level is global');
    loadSavegameFiles([new File([image],'caption.png',{type:'image/png'}),new File([bytes],'game_data.sav')]);
    await wait();
    check(!document.getElementById('save-capture').hidden,'Web selected screenshot should be displayed');
    const row=document.querySelector('#container-shields .row-items');
    const index=Number(row.dataset.itemIndex);
    const select=row.querySelector('select[id^="select-modifier-"]');
    const raw=row.querySelector('input[id^="number-modifier-"]');
    const label=row.querySelector('.surf-factor');
    const factor=label.querySelector('input');
    select.value='128';select.dispatchEvent(new Event('change',{bubbles:true}));
    check(!label.hidden,'Surfing modifier displays the factor');
    factor.value='0.2';factor.dispatchEvent(new Event('change',{bubbles:true}));
    check(raw.value==='200','A factor of 0.2 is stored as 200');
    SavegameEditor.save();
    const ordinal=SavegameEditor._getItemModifierIndex(index,'shields');
    check(tempFile.readU32(SavegameEditor.Offsets.FLAGS_SHIELD+ordinal*8)===128,'Surf modifier flag is saved');
    check(tempFile.readU32(SavegameEditor.Offsets.FLAGSV_SHIELD+ordinal*8)===200,'Surf factor is saved');
    const saved=tempFile._u8array.slice();
    loadSavegameFiles([new File([saved],'game_data.sav')]);await wait();
    check(document.getElementById('save-capture').hidden,'Opening without screenshot clears previous screenshot');
    const restored=document.querySelector('#container-shields .row-items .surf-factor');
    check(!restored.hidden && restored.querySelector('input').value==='0.2','Surf factor survives reimport');
    const restoredRow=restored.closest('.row-items');
    const restoredSelect=restoredRow.querySelector('select[id^="select-modifier-"]');
    restoredSelect.value='0';restoredSelect.dispatchEvent(new Event('change',{bubbles:true}));
    check(restored.hidden,'Other modifiers hide the surf factor');
    loadSavegameFiles([new File([bytes],'game_data.sav')]);await wait();
    check(SavegameEditor.selectItem.querySelector('option[value="Weapon_Sword_071"]').disabled && SavegameEditor.selectItem.querySelector('option[value="Weapon_Sword_072"]').disabled,'Master Sword internal forms cannot be selected');
    const weaponRow=document.querySelector('#container-weapons .row-items');
    const weaponIndex=Number(weaponRow.dataset.itemIndex);
    SavegameEditor._writeItemName(weaponIndex,'Weapon_Sword_072');
    const internal=tempFile._u8array.slice();
    SavegameEditor.editItem2(weaponIndex,'Weapon_Sword_070');
    check(SavegameEditor._loadItemName(weaponIndex)==='Weapon_Sword_070','Internal form can be corrected to the inventory Master Sword');
    let differences=0;
    for(let i=0;i<internal.length;i++)if(internal[i]!==tempFile._u8array[i])differences++;
    check(differences===1,'Repair from 072 to 070 preserves every other save byte');
    let message='';const oldAlert=MarcDialogs.alert;MarcDialogs.alert=value=>message=value;
    try{SavegameEditor.editItem2(weaponIndex,'Weapon_Sword_072')}finally{MarcDialogs.alert=oldAlert}
    check(SavegameEditor._loadItemName(weaponIndex)==='Weapon_Sword_070' && message.includes('内部形态'),'Selecting an internal form is rejected');
    loadSavegameFiles([new File([bytes],'game_data.sav')]);await wait();
    return {surfFactor:true, screenshot:true, masterSword:true};
}

async function equipmentSettingsChecks(fixtures, originalBase64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++;};
    const equal=(a,b,message)=>check(JSON.stringify(a)===JSON.stringify(b),message+': '+JSON.stringify({actual:a,expected:b}));
    const original=Uint8Array.from(atob(originalBase64),c=>c.charCodeAt(0));
    const importBytes=async bytes=>{
        document.querySelectorAll('[id^="container-"]').forEach(container=>container.innerHTML='');
        loadSavegameFromInput({files:[new File([bytes],'game_data.sav')]});
        for(let attempt=0;attempt<200;attempt++){
            if(document.getElementById('icon0'))return;
            await new Promise(resolve=>setTimeout(resolve,20));
        }
        throw new Error('Timed out loading equipment settings fixture');
    };
    const field=id=>document.getElementById(id);
    const value=key=>tempFile.readU32(SavegameEditor.Offsets[key]);
    const change=(id,selected)=>{const control=field(id);control.value=String(selected);control.dispatchEvent(new Event('change',{bubbles:true}));};
    const categories=['weapons','bows','shields'];
    const expected={
        'game_data_master_sword_150.sav':{level:30,attack:150,capacity:[20,13,20],count:[20,13,20]},
        'game_data_master_sword_180.sav':{level:60,attack:180,capacity:[20,13,20],count:[20,13,20]},
        'game_data_simple_no_extra_bag_cell.sav':{level:30,attack:null,capacity:[8,5,4],count:[3,1,1]}
    };
    const settingsKeys=['MASTER_SWORD_POWER','MASTER_SWORD_FULL','TRIAL_JUNIOR','TRIAL_MIDDLE','TRIAL_SENIOR','TRIAL_FINISH','TRIAL_ACTIVE','TRIAL_ACTIVE2','TRIAL_ACTIVE3','TRIAL_ACTIVATED','POUCH_WEAPONS','POUCH_BOWS','POUCH_SHIELDS'];
    const presentKeys=()=>settingsKeys.filter(key=>typeof SavegameEditor.Offsets[key]==='number');
    const snapshot=()=>Object.fromEntries(presentKeys().map(key=>[key,value(key)]));
    for(const fixture of fixtures){
        const bytes=Uint8Array.from(atob(fixture.data),c=>c.charCodeAt(0));
        await importBytes(bytes);
        const exp=expected[fixture.name];
        equal(field('select-master-sword-level').value,String(exp.level),'The sword level matches '+fixture.name);
        categories.forEach((category,index)=>{
            equal(Number(field('select-pouch-'+category).value),exp.capacity[index],'The pouch capacity matches the supplied save');
            equal(SavegameEditor._getEquipmentCount(category),exp.count[index],'The equipment count excludes arrows and matches the save');
            check(field('capacity-'+category).textContent.includes(exp.count[index]+' / '+exp.capacity[index]),'The equipment tab displays occupied and available slots');
        });
        if(exp.attack!==null){
            check(field('master-sword-preview').textContent.includes('基础 '+exp.level+' + 120 = '+exp.attack),'The +120 modifier is added to the sword base level');
            const sword=Array.from(document.querySelectorAll('#container-weapons .item-number')).map(span=>Number(span.textContent.slice(1))).find(i=>SavegameEditor._loadItemName(i)==='Weapon_Sword_070');
            equal(Number(field('select-modifier-weapons-'+sword).value),445,'The sword retains its original modifier flag');
            equal(Number(field('number-modifier-weapons-value-'+sword).value),120,'The sword retains the +120 modifier value');
        }else{
            check(field('master-sword-preview').textContent.includes('没有大师之剑'),'A save without the sword is identified');
        }
        const before=snapshot();
        SavegameEditor.save();
        equal(snapshot(),before,'Saving without changing settings preserves all sword and pouch flags');
    }
    const base=fixtures.find(item=>item.name==='game_data_master_sword_150.sav');
    const full=fixtures.find(item=>item.name==='game_data_master_sword_180.sav');
    const fresh=fixtures.find(item=>item.name==='game_data_simple_no_extra_bag_cell.sav');
    if(base){
        await importBytes(Uint8Array.from(atob(base.data),c=>c.charCodeAt(0)));
        SavegameEditor.save();
        const baseline=tempFile._u8array.slice();
        const allowed=presentKeys().filter(key=>!key.startsWith('POUCH_')).map(key=>SavegameEditor.Offsets[key]);
        for(const level of [30,40,50,60]){
            change('select-master-sword-level',level);
            check(field('master-sword-preview').textContent.includes('基础 '+level+' + 120 = '+(level+120)),'The preview adds the existing modifier at each level');
            SavegameEditor.save();
            const expectedFlags={MASTER_SWORD_POWER:level-30,MASTER_SWORD_FULL:Number(level===60),TRIAL_JUNIOR:Number(level>=40),TRIAL_MIDDLE:Number(level>=50),TRIAL_SENIOR:Number(level>=60),TRIAL_FINISH:Number(level>=60),TRIAL_ACTIVE:Number(level>=40),TRIAL_ACTIVE2:Number(level>=50),TRIAL_ACTIVE3:Number(level>=60),TRIAL_ACTIVATED:1};
            Object.entries(expectedFlags).forEach(([key,expected])=>equal(value(key),expected,'Sword level updates '+key));
            const swordIndex=Array.from(document.querySelectorAll('#container-weapons .item-number')).map(span=>Number(span.textContent.slice(1))).find(i=>SavegameEditor._loadItemName(i)==='Weapon_Sword_070');
            const ordinal=SavegameEditor._getItemModifierIndex(swordIndex,'weapons');
            equal(tempFile.readU32(SavegameEditor.Offsets.FLAGS_WEAPON+ordinal*8),445,'Level changes preserve the original modifier code');
            equal(tempFile.readU32(SavegameEditor.Offsets.FLAGSV_WEAPON+ordinal*8),120,'Level changes preserve the original +120 modifier');
            let unrelated=0;
            for(let offset=0;offset<baseline.length;offset++)if(baseline[offset]!==tempFile._u8array[offset] && !allowed.some(start=>offset>=start && offset<start+4))unrelated++;
            equal(unrelated,0,'Sword level changes leave unrelated save bytes untouched');
        }
        await importBytes(tempFile._u8array.slice());
        equal(field('select-master-sword-level').value,'60','Sword level survives reopening');
        check(field('master-sword-preview').textContent.includes('= 180'),'Reopened sword still shows 180 with +120');
        await importBytes(Uint8Array.from(atob(base.data),c=>c.charCodeAt(0)));
        tempFile.writeU32(SavegameEditor.Offsets.MASTER_SWORD_POWER,7);
        await importBytes(tempFile._u8array.slice());
        equal(field('select-master-sword-level').value,'custom','Nonstandard sword values are displayed as custom');
        const custom=snapshot();SavegameEditor.save();equal(snapshot(),custom,'An unedited custom level is never normalized on save');
        change('select-master-sword-level',40);SavegameEditor.save();
        equal(value('MASTER_SWORD_POWER'),10,'Selecting a normal level explicitly replaces the custom value');
    }
    if(full){
        await importBytes(Uint8Array.from(atob(full.data),c=>c.charCodeAt(0)));
        const alerts=[];const alert=MarcDialogs.alert;MarcDialogs.alert=message=>alerts.push(message);
        try{
            categories.forEach((category,index)=>{
                const before=SavegameEditor._getEquipmentCount(category);
                const row=document.querySelector('#container-'+category+' .row-items');
                const i=Number(row.dataset.itemIndex);
                SavegameEditor.copyItem(i);
                equal(SavegameEditor._getEquipmentCount(category),before,'Copy is blocked when the pouch is full');
                const fieldId='select-pouch-'+category;
                change(fieldId,[8,5,4][index]);
                equal(Number(field(fieldId).value),[20,13,20][index],'Capacity cannot be reduced below occupied slots');
            });
            equal(alerts.length,6,'Full and overfull operations each show an explanation');
            const arrow=Array.from(document.querySelectorAll('#container-bows .row-items')).find(row=>!SavegameEditor._isEquipment(SavegameEditor._loadItemName(Number(row.dataset.itemIndex))));
            const before=SavegameEditor._getEquipmentCount('bows');
            const total=document.querySelectorAll('.item-number').length;
            SavegameEditor.copyItem(Number(arrow.dataset.itemIndex));
            equal(document.querySelectorAll('.item-number').length,total+1,'Arrows can be copied while the bow pouch is full');
            equal(SavegameEditor._getEquipmentCount('bows'),before,'Arrows do not consume bow capacity');
        }finally{MarcDialogs.alert=alert;}
    }
    if(fresh){
        const bytes=Uint8Array.from(atob(fresh.data),c=>c.charCodeAt(0));
        await importBytes(bytes);
        const alerts=[];const alert=MarcDialogs.alert;MarcDialogs.alert=message=>alerts.push(message);
        try{
            for(const [index,category] of categories.entries()){
                showTab(category);
                const source=Number(document.querySelector('#container-'+category+' .row-items').dataset.itemIndex);
                const minimum=[8,5,4][index];
                for(let attempt=0;attempt<minimum && SavegameEditor._getEquipmentCount(category)<minimum;attempt++)SavegameEditor.copyItem(source);
                equal(SavegameEditor._getEquipmentCount(category),minimum,'Copies fill the selected pouch to its limit');
                SavegameEditor.copyItem(source);
                equal(SavegameEditor._getEquipmentCount(category),minimum,'The next copy is blocked at the base limit');
                change('select-pouch-'+category,minimum+1);
                SavegameEditor.copyItem(source);
                equal(SavegameEditor._getEquipmentCount(category),minimum+1,'Increasing capacity immediately allows one more item');
                change('select-pouch-'+category,minimum);
                equal(Number(field('select-pouch-'+category).value),minimum+1,'Reducing below the current count is rejected');
                check(field('select-pouch-'+category).querySelector('option[value="'+minimum+'"]').disabled,'Insufficient capacities are disabled in the UI');
            }
            equal(alerts.length,6,'Base-limit and reduction checks show messages');
        }finally{MarcDialogs.alert=alert;}
        await importBytes(bytes);
        categories.forEach((category,index)=>change('select-pouch-'+category,[20,13,20][index]));
        SavegameEditor.save();
        equal([value('POUCH_WEAPONS'),value('POUCH_BOWS'),value('POUCH_SHIELDS')],[20,13,20],'The three maximum capacities are written to their own flags');
        await importBytes(tempFile._u8array.slice());
        equal(categories.map(category=>Number(field('select-pouch-'+category).value)),[20,13,20],'Pouch capacities survive reopening');
    }
    await importBytes(original);
    if(typeof SavegameEditor.Offsets.MASTER_SWORD_POWER!=='number'){
        check(field('select-master-sword-level').disabled,'A version without trial fields disables sword editing');
        const before=snapshot();SavegameEditor.save();equal(snapshot(),before,'Unsupported versions do not receive fabricated trial fields');
    }
    return {checks,fixtures:fixtures.map(item=>item.name)};
}

async function modifierCompatibilityChecks(base64){
    let checks=0;
    const check=(value,message)=>{if(!value)throw new Error(message);checks++;};
    const equal=(a,b,message)=>check(JSON.stringify(a)===JSON.stringify(b),message);
    const original=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    const fixedSnapshot=JSON.stringify(BOTW_Data.MODIFIERS);
    const fixed=new Set(BOTW_Data.MODIFIERS.map(option=>Number(option.value)));
    const groups=['weapons','bows','shields'];
    const codes={weapons:0x12345678,bows:0x8000abcd,shields:0xffffffff};
    const importBytes=async bytes=>{
        document.querySelectorAll('[id^="container-"]').forEach(container=>container.innerHTML='');
        loadSavegameFromInput({files:[new File([bytes],'game_data.sav')]});
        for(let attempt=0;attempt<150;attempt++){
            if(document.getElementById('icon0'))return;
            await new Promise(resolve=>setTimeout(resolve,20));
        }
        throw new Error('Timed out loading modifier fixture');
    };
    const entries=category=>{
        const result=[];
        for(let i=0;i<SavegameEditor.Constants.MAX_ITEMS;i++){
            const id=SavegameEditor._loadItemName(i);
            if(!id)break;
            if(SavegameEditor._isEquipment(id) && SavegameEditor._getItemCategory(id)===category)
                result.push({i,index:result.length});
        }
        return result;
    };
    const selector=(category,i)=>document.getElementById('select-modifier-'+category+'-'+i);
    const inspect=category=>{
        const items=entries(category);
        const capacity=SavegameEditor._getModifierCapacity(category);
        const extras=[...new Set(items.filter(item=>item.index<capacity).map(item=>tempFile.readU32(SavegameEditor._getModifierOffset1(category)+item.index*8)).filter(value=>!fixed.has(value)))];
        const expected=[...BOTW_Data.MODIFIERS.map(option=>Number(option.value)),...extras];
        for(const item of items){
            const field=selector(category,item.i);
            const values=Array.from(field.options,option=>Number(option.value));
            equal(values,expected,'Every row shares the complete category modifier list');
            equal(new Set(values).size,values.length,'Fixed and unknown modifier values are deduplicated');
            BOTW_Data.MODIFIERS.forEach((option,index)=>equal(field.options[index].textContent,option.name,'Known modifier names and order are preserved'));
            equal(Number(field.value),tempFile.readU32(SavegameEditor._getModifierOffset1(category)+item.index*8),'The original modifier stays selected');
            for(const value of extras){
                const option=Array.from(field.options).find(option=>Number(option.value)===value);
                check(/^未知 0x[0-9a-f]{8}$/.test(option.textContent),'Unknown codes have an explicit hexadecimal label');
            }
        }
        return extras;
    };
    await importBytes(original);
    const discovered={};
    groups.forEach(category=>discovered[category]=inspect(category));
    for(const category of groups){
        const items=entries(category);
        check(items.length>=3,'There are multiple equipment rows for '+category);
        check(!fixed.has(codes[category]),'The synthetic code is absent from the fixed library');
        const offset=SavegameEditor._getModifierOffset1(category);
        tempFile.writeU32(offset,codes[category]);
        tempFile.writeU32(offset+8,0);
        tempFile.writeU32(offset+items.at(-1).index*8,codes[category]);
        if(items.length<SavegameEditor._getModifierCapacity(category))
            tempFile.writeU32(offset+items.length*8,0x13579bdf);
    }
    await importBytes(tempFile._u8array.slice());
    for(const category of groups){
        inspect(category);
        const items=entries(category);
        for(const item of items){
            const field=selector(category,item.i);
            equal(Array.from(field.options).filter(option=>Number(option.value)===codes[category]).length,1,'Repeated unknown codes appear exactly once in each row');
            check(!Array.from(field.options).some(option=>Number(option.value)===0x13579bdf),'Unused equipment slots are excluded from discovery');
            groups.filter(other=>other!==category).forEach(other=>check(!Array.from(field.options).some(option=>Number(option.value)===codes[other]),'Unknown options stay within their source category'));
        }
        const target=items[1];
        selector(category,target.i).value=String(codes[category]);
        const valueField=document.getElementById('number-modifier-'+category+'-value-'+target.i);
        valueField.value='77771';valueField.dispatchEvent(new Event('change',{bubbles:true}));
    }
    SavegameEditor.save();
    for(const category of groups){
        equal(tempFile.readU32(SavegameEditor._getModifierOffset1(category)+8),codes[category],'A previously known row can save an unknown modifier');
        equal(tempFile.readU32(SavegameEditor._getModifierOffset2(category)+8),77771,'The modifier value is independently preserved');
        showTab(category);
        SavegameEditor.removeItem(entries(category).at(-1).i);
        const source=entries(category)[1];
        const count=document.querySelectorAll('.item-number').length;
        SavegameEditor.copyItem(source.i);
        equal(Number(selector(category,count).value),codes[category],'Copying preserves the selected unknown modifier');
        equal(Number(document.getElementById('number-modifier-'+category+'-value-'+count).value),77771,'Copying preserves its modifier value');
        // Keep discovered values available even when every source row changes.
        entries(category).forEach(item=>selector(category,item.i).value='0');
        SavegameEditor.removeItem(entries(category).at(-1).i);
        SavegameEditor.addItem();SavegameEditor._finishEditingItem();
        const added=entries(category).at(-1);
        check(Array.from(selector(category,added.i).options).some(option=>Number(option.value)===codes[category]),'New rows retain modifiers discovered earlier in the current save session');
        selector(category,added.i).value=String(codes[category]);
    }
    SavegameEditor.save();
    await importBytes(tempFile._u8array.slice());
    groups.forEach(category=>{
        inspect(category);
        equal(Number(selector(category,entries(category).at(-1).i).value),codes[category],'Unknown 32-bit values survive export and reimport');
    });
    await importBytes(original);
    groups.forEach(category=>{
        equal(inspect(category),discovered[category],'Loading another save rebuilds the discovered modifier list');
        check(!Array.from(selector(category,entries(category)[0].i).options).some(option=>Number(option.value)===codes[category]),'Previous save codes do not leak into a new import');
    });
    equal(JSON.stringify(BOTW_Data.MODIFIERS),fixedSnapshot,'Runtime discovery never mutates the fixed library');
    return {checks,discovered};
}

async function browserChecks(base64, isUserMaterialFixture){
    let checks = 0;
    const check = (condition,message) => {if(!condition) throw new Error(message); checks++;};
    const equal = (actual,expected,message) => check(JSON.stringify(actual)===JSON.stringify(expected),message);
    const wait = async predicate => {
        for(let i=0;i<150;i++){
            if(predicate()) return;
            await new Promise(resolve => setTimeout(resolve,20));
        }
        throw new Error('Timed out importing save');
    };
    const importBytes = async bytes => {
        loadSavegameFromInput({files:[new File([bytes],'game_data.sav')]});
        await wait(() => !!document.getElementById('icon0'));
        await Promise.all(Array.from(document.querySelectorAll('img[id^="icon"], .ingredient-icon img'),img => img.decode()));
    };
    const allItems = () => {
        const items = Array.from(document.querySelectorAll('.item-number'),span => {
        const i = Number(span.textContent.slice(1));
        const id = SavegameEditor._loadItemName(i);
        const category = SavegameEditor._getItemCategory(id);
        const modifier = document.getElementById('select-modifier-'+category+'-'+i);
        return {
            i,id,value:getValue('item'+i),
            equipped:tempFile.readU32(SavegameEditor.Offsets.ITEMS_EQUIPPED+i*8),
            modifier:modifier ? Number(modifier.value) : null,
            modifierValue:modifier ? getValue('modifier-'+category+'-value-'+i) : null
        };
    }).sort((a,b) => a.i-b.i);
        let foodIndex=0;
        for(const item of items){
            if(SavegameEditor._getItemCategory(item.id)==='food'){
                item.cooking=SavegameEditor._getCookingArrays().map(data => Array.from({length:data.records},(_,r) => tempFile.readU32(data.offset+(foodIndex*data.records+r)*8)));
                foodIndex++;
            }
        }
        return items;
    };
    const withoutIndex = items => items.map(({i,...item}) => item);
    const setInput = (id,value) => {
        const input = document.getElementById(id);
        input.value = value;
        input.dispatchEvent(new Event('change',{bubbles:true}));
        return input.value;
    };
    await importBytes(Uint8Array.from(atob(base64),c => c.charCodeAt(0)));
    const initialCount = allItems().length;
    const categories = ['weapons','bows','shields'];
    const deletableCategories = [...categories,'clothes','materials','food'];
    const materialCatalog=BOTW_Data.Translations.find(group => group.id==='materials').items;
    const materialLabel=id => materialCatalog[id].replace(/ x0$/,'');
    if(isUserMaterialFixture){
        equal(initialCount,285,'The supplied save contains 285 entries');
        equal(allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='materials').length,146,'The supplied save contains 146 material types');
        equal(SavegameEditor._getAvailableMaterialIds(-1),['Item_Fruit_L','Animal_Insect_R','Item_Material_07'],'Only the three genuinely missing materials can be added');
    }
    const checkMaterialChoices = () => {
        const materials=allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='materials');
        const used=new Set(materials.map(item => item.id));
        const usedLabels=new Set(materials.map(item => materialLabel(item.id)));
        for(const material of materials){
            const selector=SavegameEditor._getRowFromItemNumber(material.i).querySelector('.material-type');
            check(!!selector,'Existing materials have a persistent type selector');
            equal(selector.value,material.id,'The current material stays selected');
            check(Array.from(selector.options).every(option => option.value===material.id || !used.has(option.value)),'Other existing materials are filtered out');
            const labels=Array.from(selector.options,option => materialLabel(option.value));
            equal(new Set(labels).size,labels.length,'One selectable option per actual material, including aliases');
            check(Array.from(selector.options).every(option => option.value===material.id || !usedLabels.has(materialLabel(option.value))),'Already owned material aliases and x0 variants are excluded');
        }
    };
    const checkRecipeIcons = () => {
        for(const food of allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='food')){
            const expected=food.cooking.slice(2).map(words => {
                const bytes=new Uint8Array(64);
                const view=new DataView(bytes.buffer);
                words.forEach((word,index) => view.setUint32(index*4,word,tempFile.littleEndian));
                return String.fromCharCode(...bytes).split('\0')[0];
            }).filter(id => id && id!=='_none');
            const cell=SavegameEditor._getRowFromItemNumber(food.i).children[2];
            const icons=Array.from(cell.querySelectorAll('.ingredient-icon'));
            equal(icons.map(icon => icon.dataset.itemId),expected,'Food ingredient icons match raw recipe records');
            check(icons.length<=5,'Recipes show at most five icons');
            check(icons.every(icon => !!icon.title && !!icon.querySelector('img').alt),'Ingredient icons have readable labels');
            equal(!!cell.querySelector('.food-ingredients-empty'),expected.length===0,'Only missing recipes show the empty label');
        }
    };
    checkMaterialChoices();checkRecipeIcons();
    const missingMaterials=SavegameEditor._getAvailableMaterialIds(-1).slice();
    const beforeFillCount=allItems().length;
    showTab('materials');
    for(const id of missingMaterials){
        SavegameEditor.addItem();
        equal(allItems().at(-1).id,id,'Adding materials consumes only genuinely missing types');
    }
    equal(SavegameEditor._getAvailableMaterialIds(-1),[],'No aliases remain addable after filling all material types');
    const fullMaterialAlerts=[];
    const beforeFullAlert=MarcDialogs.alert;
    MarcDialogs.alert=message => fullMaterialAlerts.push(message);
    try{
        SavegameEditor.addItem();
        equal(allItems().length,beforeFillCount+missingMaterials.length,'Adding to a complete material collection is rejected');
        equal(fullMaterialAlerts.length,1,'A complete material collection shows a message');
    }finally{MarcDialogs.alert=beforeFullAlert;}
    while(allItems().length>beforeFillCount)
        SavegameEditor._getRowFromItemNumber(allItems().length-1).querySelector('.item-delete').click();
    equal(SavegameEditor._getAvailableMaterialIds(-1),missingMaterials,'Deleting the added types restores the exact missing material list');
    showTab('materials');
    const materialSource=allItems().find(item => SavegameEditor._getItemCategory(item.id)==='materials');
    const otherMaterial=allItems().find(item => item.i!==materialSource.i && SavegameEditor._getItemCategory(item.id)==='materials');
    const materialSelector=SavegameEditor._getRowFromItemNumber(materialSource.i).querySelector('.material-type');
    setInput('number-item'+materialSource.i,123);
    for(let change=0;change<2;change++){
        const previousId=SavegameEditor._loadItemName(materialSource.i);
        const replacement=Array.from(materialSelector.options).find(option => option.value!==previousId).value;
        materialSelector.value=replacement;
        materialSelector.dispatchEvent(new Event('change',{bubbles:true}));
        equal(SavegameEditor._loadItemName(materialSource.i),replacement,'An existing material type can be changed repeatedly');
        equal(getValue('item'+materialSource.i),123,'Changing type preserves quantity');
        equal(document.getElementById('icon'+materialSource.i).nextSrc.id,replacement,'Changing type updates the item icon');
        check(Array.from(SavegameEditor._getRowFromItemNumber(otherMaterial.i).querySelector('.material-type').options).some(option => option.value===previousId),'The previous material becomes available again');
        checkMaterialChoices();
    }
    const materialAlerts=[];
    const originalMaterialAlert=MarcDialogs.alert;
    MarcDialogs.alert=message => materialAlerts.push(message);
    try{
        const before=allItems();
        SavegameEditor.editItem2(materialSource.i,otherMaterial.id);
        equal(allItems(),before,'Duplicate material changes are rejected without changing an entry');
        equal(materialAlerts.length,1,'Duplicate materials show a clear message');
    }finally{MarcDialogs.alert=originalMaterialAlert;}
    const materialIdsBeforeAdd=new Set(allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='materials').map(item => item.id));
    SavegameEditor.addItem();
    const addedMaterial=allItems().at(-1);
    check(!materialIdsBeforeAdd.has(addedMaterial.id),'Adding material chooses an unused type');
    checkMaterialChoices();
    SavegameEditor.removeItem(addedMaterial.i);
    checkMaterialChoices();
    check(Array.from(SavegameEditor._getRowFromItemNumber(materialSource.i).querySelector('.material-type').options).some(option => option.value===addedMaterial.id),'Deleting material releases its type');
    const recipeSample=allItems().find(item => SavegameEditor._getItemCategory(item.id)==='food');
    const originalRecipeBytes=tempFile._u8array.slice();
    const recipeIndex=allItems().filter(item => item.i<recipeSample.i && SavegameEditor._getItemCategory(item.id)==='food').length;
    const recipeIds=['Item_Fruit_A','Item_Fruit_A','Item_Mushroom_E','Item_Ore_H','Unknown_Ingredient_Test'];
    for(let slot=0;slot<5;slot++) SavegameEditor._writeString64(SavegameEditor.Offsets['COOK_MATERIAL'+slot],recipeIds[slot],recipeIndex);
    SavegameEditor._renderFoodIngredients(recipeSample.i);
    checkRecipeIcons();
    const recipeCell=SavegameEditor._getRowFromItemNumber(recipeSample.i).children[2];
    await Promise.all(Array.from(recipeCell.querySelectorAll('img'),img => img.decode()));
    equal(recipeCell.querySelectorAll('.ingredient-icon').length,5,'Five ingredients, including repeats, each get an icon');
    check(recipeCell.querySelector('[data-item-id="Unknown_Ingredient_Test"] img').src.endsWith('none_blank.png'),'Unknown ingredients use the blank icon');
    for(let slot=0;slot<5;slot++) SavegameEditor._writeString64(SavegameEditor.Offsets['COOK_MATERIAL'+slot],'',recipeIndex);
    SavegameEditor._renderFoodIngredients(recipeSample.i);
    checkRecipeIcons();
    tempFile._u8array.set(originalRecipeBytes);
    SavegameEditor._renderFoodIngredients(recipeSample.i);
    checkRecipeIcons();
    const counters = {weapons:0,bows:0,shields:0};
    for(const item of allItems()){
        const category = SavegameEditor._getItemCategory(item.id);
        const row = SavegameEditor._getRowFromItemNumber(item.i);
        equal(!!row.querySelector('.item-delete'),deletableCategories.includes(category) || category==='other','Delete control scope');
        equal(!!row.querySelector('.item-copy'),categories.includes(category),'Copy control scope');
        if(item.modifier!==null){
            const index = counters[category]++;
            equal(item.modifier,tempFile.readU32(SavegameEditor._getModifierOffset1(category)+index*8),'Modifier follows category index: '+JSON.stringify({id:item.id,i:item.i,category,index,modifier:item.modifier,capacity:SavegameEditor._getModifierCapacity(category)}));
            equal(item.modifierValue,tempFile.readU32(SavegameEditor._getModifierOffset2(category)+index*8),'Modifier value follows category index');
        }
    }
    const untranslated = allItems().find(item => SavegameEditor._isEquipment(item.id) && !Array.from(SavegameEditor.selectItem.options).some(option => option.value===item.id));
    if(untranslated){
        SavegameEditor.editItem(untranslated.i);SavegameEditor._finishEditingItem();
        equal(SavegameEditor._loadItemName(untranslated.i),untranslated.id,'Opening an untranslated equipment name does not erase the item');
    }
    for(const [category,title] of [['weapons','武器'],['bows','弓箭'],['shields','盾牌']]){
        showTab(category);
        const tab = document.getElementById('tab-'+category);
        equal(tab.querySelector('h3').firstChild.textContent.trim(),title,'Page title');
        equal(tab.querySelectorAll('.item-list-header > span').length,5,'Column titles');
        const row = tab.querySelector('.row-items');
        const labels = tab.querySelector('.item-list-header').children;
        Array.from(row.children).forEach((cell,index) => {
            check(Math.abs(cell.getBoundingClientRect().left-labels[index].getBoundingClientRect().left)<1,'Column title aligns with its content');
        });
    }
    const arrowIds=['NormalArrow','FireArrow','IceArrow','ElectricArrow','BombArrow_A','AncientArrow'];
    for(const [index,id] of arrowIds.entries()){
        let item=allItems().find(item => item.id===id);
        if(!item){
            showTab('bows');SavegameEditor.selectItem.value='NormalArrow';SavegameEditor.addItem();
            SavegameEditor.selectItem.value=id;SavegameEditor._finishEditingItem();
            item=allItems().find(item => item.id===id);
        }
        equal(setInput('number-item'+item.i,9999),'9999',id+' accepts more than 999');
        equal(setInput('number-item'+item.i,65536),'65536',id+' accepts more than 65535');
        equal(setInput('number-item'+item.i,4294967295),'4294967295',id+' accepts the unsigned 32-bit maximum');
        equal(setInput('number-item'+item.i,4294967296),'4294967295',id+' stays within the save storage format');
        setInput('number-item'+item.i,9999+index);
    }
    // Ensure both requested important items exist, even in early-game fixtures.
    for(const id of ['Obj_KorokNuts','Obj_DungeonClearSeal']){
        let item = allItems().find(item => item.id===id);
        if(!item){
            showTab('other');SavegameEditor.addItem();
            SavegameEditor.selectItem.value=id;SavegameEditor._finishEditingItem();
            item=allItems().find(item => item.id===id);
        }
        equal(setInput('number-item'+item.i,999),'999',id+' accepts 999');
        equal(setInput('number-item'+item.i,1000),'999',id+' clamps above 999');
        equal(setInput('number-item'+item.i,-1),'0',id+' clamps below zero');
        setInput('number-item'+item.i,999);
    }
    setInput('number-rupees',123456);
    const armor = allItems().find(item => SavegameEditor._getItemCategory(item.id)==='clothes');
    if(armor) document.getElementById('select-item'+armor.i).value='7';
    let foodBefore = allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='food').map(item => item.id);
    const deleteAndCompare = i => {
        SavegameEditor.save();
        const before = allItems();
        const removed = before[i];
        const rowRefs=new Map(before.map(item => [item.i,SavegameEditor._getRowFromItemNumber(item.i)]));
        const controlRefs=new Map(before.map(item => [item.i,getField('item'+item.i)]));
        const beforeBytes = tempFile._u8array.slice();
        const allowed = [
            [SavegameEditor.Offsets.ITEMS+i*128,SavegameEditor.Offsets.ITEMS+before.length*128],
            ...['ITEMS_QUANTITY','ITEMS_EQUIPPED'].map(key => [SavegameEditor.Offsets[key]+i*8,SavegameEditor.Offsets[key]+before.length*8])
        ];
        if(removed.modifier!==null){
            const category = SavegameEditor._getItemCategory(removed.id);
            const index = before.slice(0,i).filter(item => item.modifier!==null && SavegameEditor._getItemCategory(item.id)===category).length;
            const capacity = SavegameEditor._getModifierCapacity(category);
            for(const offset of [SavegameEditor._getModifierOffset1(category),SavegameEditor._getModifierOffset2(category)])
                allowed.push([offset+index*8,offset+capacity*8]);
        }
        if(SavegameEditor._getItemCategory(removed.id)==='food'){
            const index=before.slice(0,i).filter(item => SavegameEditor._getItemCategory(item.id)==='food').length;
            for(const data of SavegameEditor._getCookingArrays())
                allowed.push([data.offset+index*data.records*8,data.offset+SavegameEditor._getArrayRecordCount(data.offset)*8]);
        }
        SavegameEditor._getRowFromItemNumber(i).querySelector('.item-delete').click();
        let unrelatedChanges = 0;
        for(let byte=0;byte<beforeBytes.length;byte++){
            if(beforeBytes[byte]!==tempFile._u8array[byte] && !allowed.some(([start,end]) => byte>=start && byte<end))
                unrelatedChanges++;
        }
        equal(unrelatedChanges,0,'Deletion does not change unrelated save data');
        for(let offset=12;offset<beforeBytes.length-4;offset+=8)
            check(beforeBytes.slice(offset,offset+4).every((byte,index) => byte===tempFile._u8array[offset+index]),'Save record hashes preserved');
        const after = allItems();
        for(const item of before.filter(item => item.i!==i)){
            const index=item.i>i?item.i-1:item.i;
            check(SavegameEditor._getRowFromItemNumber(index)===rowRefs.get(item.i),'Deletion preserves every other row node');
            check(getField('item'+index)===controlRefs.get(item.i),'Deletion preserves every other value control');
        }
        equal(withoutIndex(after),withoutIndex(before.filter(item => item.i!==i)),'Deletion preserves remaining items, values, dyes, equip flags and modifiers');
        equal(after.map(item => item.i),after.map((_,index) => index),'Global item indices stay contiguous');
        equal(SavegameEditor._loadItemName(after.length),'','Tail name cleared');
        equal(tempFile.readU32(SavegameEditor.Offsets.ITEMS_QUANTITY+after.length*8),0,'Tail value cleared');
        equal(tempFile.readU32(SavegameEditor.Offsets.ITEMS_EQUIPPED+after.length*8),0,'Tail equip flag cleared');
        if(SavegameEditor._getItemCategory(removed.id)==='food'){
            for(const data of SavegameEditor._getCookingArrays()){
                const last=SavegameEditor._getArrayRecordCount(data.offset)-data.records;
                equal(Array.from({length:data.records},(_,r) => tempFile.readU32(data.offset+(last+r)*8)),data.empty || Array(data.records).fill(0),'Tail cooking data cleared');
            }
        }
        equal(getValue('rupees'),123456,'Unrelated unsaved edits preserved');
        checkMaterialChoices();checkRecipeIcons();
        return removed;
    };
    let deleted = 0;
    showTab('materials');
    const longMaterials=allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='materials');
    const middle=Math.floor(longMaterials.length/2);
    const list=document.querySelector('#tab-materials .inventory-list');
    list.style.width='500px';
    const middleRow=SavegameEditor._getRowFromItemNumber(longMaterials[middle].i);
    middleRow.scrollIntoView({block:'center',behavior:'instant'});
    list.scrollLeft=60;
    const keptInput=getField('item'+longMaterials[middle+1].i);
    keptInput.focus({preventScroll:true});
    const scrollBefore={x:window.scrollX,y:window.scrollY,list:list.scrollLeft};
    check(scrollBefore.y>1000,'The scroll test starts deep inside a long list');
    deleteAndCompare(longMaterials[middle].i);deleted++;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    equal({x:window.scrollX,y:window.scrollY,list:list.scrollLeft},scrollBefore,'Deleting in a long list preserves page and list scroll positions');
    check(document.activeElement===keptInput,'Deleting another row preserves control focus');
    list.style.width='';
    const shiftedIndex=longMaterials[middle+1].i-1;
    const shiftedSelector=SavegameEditor._getRowFromItemNumber(shiftedIndex).querySelector('.material-type');
    const replacement=Array.from(shiftedSelector.options).find(option => option.value!==shiftedSelector.value).value;
    shiftedSelector.value=replacement;shiftedSelector.dispatchEvent(new Event('change',{bubbles:true}));
    equal(SavegameEditor._loadItemName(shiftedIndex),replacement,'A reindexed material selector edits its new global slot');
    for(const category of categories){
        showTab(category);
        const item = allItems().find(item => SavegameEditor._getItemCategory(item.id)===category && item.modifier!==null);
        check(!!item,'Equipment fixture exists for '+category);
        const next = allItems().find(other => other.i!==item.i && SavegameEditor._getItemCategory(other.id)===category && other.modifier!==null);
        if(next){
            document.getElementById('select-modifier-'+category+'-'+next.i).value='1';
            setInput('number-modifier-'+category+'-value-'+next.i,321);
            setInput('number-item'+next.i,4321);
        }
        deleteAndCompare(item.i);deleted++;
        equal(currentTab,category,'Deletion stays on the active page');
        const clothes=allItems().find(item => SavegameEditor._getItemCategory(item.id)==='clothes');
        const dye=document.getElementById('select-item'+clothes.i);
        dye.dispatchEvent(new Event('change',{bubbles:true}));
        equal(document.getElementById('icon'+clothes.i).nextSrc.id,clothes.id,'Reindexed dye controls still target their own item');
    }
    const arrow = allItems().find(item => SavegameEditor._getItemCategory(item.id)==='bows' && item.modifier===null);
    if(arrow){showTab('bows');deleteAndCompare(arrow.i);deleted++;}
    for(const category of ['clothes','materials','food']){
        showTab(category);
        const items=allItems().filter(item => SavegameEditor._getItemCategory(item.id)===category);
        check(items.length>1,'Deletion fixture exists for '+category);
        deleteAndCompare(items[0].i);deleted++;
        equal(currentTab,category,'Deletion stays on '+category);
    }
    // A middle and final food slot must move the independent effect/ingredient arrays too.
    for(const position of ['middle','last']){
        const foods=allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='food');
        deleteAndCompare(foods[position==='last'?foods.length-1:Math.floor(foods.length/2)].i);deleted++;
    }
    foodBefore=allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='food').map(item => item.id);
    // Reuse a deleted slot, edit its name, and immediately delete it again.
    showTab('weapons');
    const countBeforeAdd = allItems().length;
    SavegameEditor.addItem();
    SavegameEditor._finishEditingItem();
    equal(allItems().length,countBeforeAdd+1,'Can add equipment after deletion');
    const added = allItems().at(-1);
    equal(added.modifier,0,'New equipment does not inherit stale modifier');
    SavegameEditor.editItem(added.i);
    const deleteButton = SavegameEditor._getRowFromItemNumber(added.i).querySelector('.item-delete');
    SavegameEditor._finishEditingItem();
    check(deleteButton===SavegameEditor._getRowFromItemNumber(added.i).querySelector('.item-delete'),'Finishing name edits preserves the delete click target');
    SavegameEditor.editItem(added.i);
    deleteAndCompare(added.i);deleted++;
    // Non-adjacent equipment uses category order, even after moving an item.
    const weapon = allItems().find(item => SavegameEditor._getItemCategory(item.id)==='weapons');
    SavegameEditor.editItem2(weapon.i,'NormalArrow');
    equal(!!SavegameEditor._getRowFromItemNumber(weapon.i).querySelector('[id^="select-modifier-"]'),false,'Arrows have no equipment modifiers');
    deleteAndCompare(weapon.i);deleted++;
    const copyAndCompare = i => {
        const before=allItems();
        const source=before[i];
        const category=SavegameEditor._getItemCategory(source.id);
        showTab(category);
        SavegameEditor._getRowFromItemNumber(i).querySelector('.item-copy').click();
        const after=allItems();
        equal(after.length,before.length+1,'Copy appends exactly one item');
        equal(after.slice(0,before.length),before,'Copy preserves all existing entries and their indices');
        equal(after.at(-1),{...source,i:before.length,equipped:0},'Copy preserves name, value, modifier and modifier value, with a new unequipped slot');
        equal(currentTab,category,'Copy stays on the source page');
        equal(after.map(item => item.i),after.map((_,index) => index),'Copied item gets the next global index');
        return after.at(-1);
    };
    let copied=0;
    for(const category of categories){
        const source=allItems().find(item => SavegameEditor._getItemCategory(item.id)===category && item.modifier!==null);
        setInput('number-item'+source.i,34567);
        document.getElementById('select-modifier-'+category+'-'+source.i).value='2147483649';
        setInput('number-modifier-'+category+'-value-'+source.i,777);
        showTab(category);
        SavegameEditor.editItem(source.i);
        const copyButton=SavegameEditor._getRowFromItemNumber(source.i).querySelector('.item-copy');
        SavegameEditor._finishEditingItem();
        check(copyButton===SavegameEditor._getRowFromItemNumber(source.i).querySelector('.item-copy'),'Name edits preserve the copy click target');
        SavegameEditor.editItem(source.i);
        copyAndCompare(source.i);copied++;
    }
    const bowSource=allItems().find(item => /^Weapon_Bow_/.test(item.id));
    while(allItems().filter(item => /^Weapon_Bow_/.test(item.id)).length<SavegameEditor._getEquipmentCapacity('bows')){
        copyAndCompare(bowSource.i);copied++;
    }
    for(const id of arrowIds){
        let source=allItems().find(item => item.id===id);
        if(!source){
            showTab('bows');SavegameEditor.selectItem.value='NormalArrow';SavegameEditor.addItem();
            SavegameEditor.selectItem.value=id;SavegameEditor._finishEditingItem();
            source=allItems().find(item => item.id===id);
        }
        if(source){
            setInput('number-item'+source.i,4294967295);
            const copy=copyAndCompare(source.i);copied++;
            equal(copy.modifier,null,'Copied arrows do not consume a bow modifier slot');
        }
    }
    // Zero values are copied as zero, rather than replaced by defaults.
    const zeroSource=allItems().find(item => SavegameEditor._getItemCategory(item.id)==='weapons');
    // Free a slot in case the preceding copy filled the weapon array.
    const lastWeapon=allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='weapons').at(-1);
    SavegameEditor.removeItem(lastWeapon.i);
    setInput('number-item'+zeroSource.i,0);
    document.getElementById('select-modifier-weapons-'+zeroSource.i).value='0';
    setInput('number-modifier-weapons-value-'+zeroSource.i,0);
    copyAndCompare(zeroSource.i);copied++;
    const alerts=[];
    const originalAlert=MarcDialogs.alert;
    MarcDialogs.alert=message => alerts.push(message);
    try{
        const capacity=SavegameEditor._getEquipmentCapacity('weapons');
        while(allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='weapons').length<capacity){
            copyAndCompare(zeroSource.i);copied++;
        }
        const count=allItems().length;
        const bytes=Array.from(tempFile._u8array);
        SavegameEditor.copyItem(zeroSource.i);
        equal(allItems().length,count,'A full equipment array blocks copying');
        equal(Array.from(tempFile._u8array),bytes,'A rejected copy does not modify save bytes');
        equal(alerts.length,1,'Full equipment capacity shows a message');
        const originalLimit=SavegameEditor.Constants.MAX_ITEMS;
        try{
            SavegameEditor.Constants.MAX_ITEMS=count;
            SavegameEditor.copyItem(allItems().find(item => arrowIds.includes(item.id)).i);
            equal(allItems().length,count,'Global item capacity blocks copying arrows');
            equal(alerts.length,2,'Global capacity shows a message');
        }finally{SavegameEditor.Constants.MAX_ITEMS=originalLimit;}
    }finally{MarcDialogs.alert=originalAlert;}
    const beforeExport = allItems();
    SavegameEditor.save();
    const saved = tempFile._u8array.slice();
    document.querySelectorAll('[id^="container-"]').forEach(container => container.innerHTML='');
    await importBytes(saved);
    checkMaterialChoices();checkRecipeIcons();
    equal(withoutIndex(allItems()),withoutIndex(beforeExport),'Exported bytes reopen with the same remaining items and modifiers');
    for(const id of ['Obj_KorokNuts','Obj_DungeonClearSeal'])
        equal(allItems().find(item => item.id===id).value,999,id+' persists 999 after reopening');
    for(const item of allItems().filter(item => arrowIds.includes(item.id)))
        check(item.value>=9999,'Arrow quantities above 999 persist after reopening');
    equal(allItems().filter(item => SavegameEditor._getItemCategory(item.id)==='food').map(item => item.id),foodBefore,'Food order preserved');
    equal(getValue('rupees'),123456,'Unrelated edits persist after reopening');
    const afterReopen = allItems().length;
    for(const category of deletableCategories){
        showTab(category);
        const container = document.getElementById('container-'+category);
        while(container.querySelector('.item-delete')) container.querySelector('.item-delete').click();
        equal(container.children.length,0,'Can delete all items in '+category);
        if(categories.includes(category))
            check(document.querySelector('#tab-'+category+' .item-list-header').offsetHeight>0,'Column titles remain visible on an empty page');
        SavegameEditor.addItem();SavegameEditor._finishEditingItem();
        equal(container.children.length,1,'Can add to an empty '+category+' page');
        const added=allItems().find(item => SavegameEditor._getItemCategory(item.id)===category);
        if(category==='clothes'){
            check(!!document.getElementById('select-item'+added.i),'New clothes retain the dye selector');
            equal(added.value,'0','New clothes start with their original color');
        }
        if(category==='food'){
            const arrays=SavegameEditor._getCookingArrays();
            added.cooking.forEach((values,index) => equal(values,arrays[index].empty || Array(arrays[index].records).fill(0),'New food does not inherit stale effects or ingredients'));
        }
    }
    return {checks,initialCount,deleted,copied,afterReopen};
}

main().catch(error => {console.error(error);process.exitCode=1;}).finally(async () => {
    clearTimeout(deadline);
    socket?.close();
    const stopped = chrome.exitCode!==null || chrome.signalCode!==null ? Promise.resolve() : new Promise(resolve => chrome.once('exit',resolve));
    chrome.kill();
    await stopped;
    rmSync(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100});
});
