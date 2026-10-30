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
    for(const width of [1024,721,480]){
        await send('Emulation.setDeviceMetricsOverride',{width,height:768,deviceScaleFactor:1,mobile:false});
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
            if(width<574 && layout.category!=='other') assert.ok(layout.listContent>layout.listWidth,'Narrow lists can scroll to the delete control');
        }
    }
    assert.deepEqual(uncaught,[],'No uncaught JavaScript errors');
    console.log('PASS',path.basename(fixture),JSON.stringify({...result,modifiers}));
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
        equal(!!row.querySelector('.item-delete'),deletableCategories.includes(category),'Delete control scope');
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
        equal(tab.querySelector('h3').textContent,title,'Page title');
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
    while(allItems().filter(item => /^Weapon_Bow_/.test(item.id)).length<SavegameEditor._getModifierCapacity('bows')){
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
        const capacity=SavegameEditor._getModifierCapacity('weapons');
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
    rmSync(profile,{recursive:true,force:true});
});
