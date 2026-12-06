/* Coordinates use the MainField X/Z plane. Map tiles: ZeldaMods Object Map. */
var BOTWMap=(function(){
    'use strict';
    var initialized=false,save=null,selected=null,stroke=[],drawing=false,scale=1,pan=null,pinch=null,suppressClick=false,tool='select';
    var trackData=null;
    var minX=-6000,minZ=-5000,width=12000,height=10000,terrain=null;
    function el(id){return document.getElementById(id);}
    function field(hash){var offset=SavegameEditor._searchHash(hash);return offset===false?null:tempFile.readU32(offset+4);}
    function pointFromEvent(e){var r=el('map-surface').getBoundingClientRect();return {x:Math.max(minX,Math.min(-minX,minX+(e.clientX-r.left)*width/r.width)),z:Math.max(minZ,Math.min(-minZ,minZ+(e.clientY-r.top)*height/r.height))};}
    function renderStroke(){el('map-drawing-line').setAttribute('d',stroke.map(function(line){return line.map(function(p,i){return (i?'L':'M')+(p.x-minX)+' '+(p.z-minZ);}).join(' ');}).join(' '));}
    function decodeTrackPoint(value){
        var z=value&8191,x=(value>>>13)&16383;
        if(x>8192)x=8192-x;
        if(z>4096)z=4096-z;
        return {x:x,z:z,warp:(value>>>27)===0x12};
    }
    function trackEndian(view){
        var le=view.getUint16(4,true),be=view.getUint16(4,false),leValid=le>0&&le<=300,beValid=be>0&&be<=300;
        if(leValid&&!beValid)return true;
        if(beValid&&!leValid)return false;
        var l8=view.getUint32(8,true),b8=view.getUint32(8,false);
        if(leValid&&beValid)return l8===b8?true:l8<b8;
        if(l8&&!b8)return true;
        if(b8&&!l8)return false;
        return true;
    }
    function parseTrack(buffer){
        if(buffer.byteLength!==65536)throw new Error('请选择有效的 trackblock 文件（65536 字节）。');
        var bytes=new Uint8Array(buffer),view=new DataView(buffer),little=trackEndian(view);
        var last=bytes[2];if(last>47)throw new Error('足迹文件的记录段超出范围。');
        var segments=[],total=0;
        for(var s=0;s<=last;s++){
            var count=s===last?view.getUint16(4,little):300,points=[],base=64+s*1216+16;
            for(var i=0;i<count;i++){
                var value=view.getUint32(base+i*4,little),type=value>>>27;
                if(!type)break;
                points.push(decodeTrackPoint(value));
            }
            if(points.length>1){segments.push({index:s,count:points.length,points:points});total+=points.length;}
        }
        return {last:last,little:little,fileId:bytes[0],trackId:bytes[1],segments:segments,total:total};
    }
    function trackPathD(points){
        var parts=[],line='',previous=null;
        points.forEach(function(p){
            var jump=!previous||p.warp||Math.hypot(p.x-previous.x,p.z-previous.z)>100;
            if(jump){if(line)parts.push(line);line='M'+(p.x-minX)+' '+(p.z-minZ);}
            else if(p.x!==previous.x||p.z!==previous.z)line+=' L'+(p.x-minX)+' '+(p.z-minZ);
            previous=p;
        });
        if(line)parts.push(line);
        return parts.join(' ');
    }
    function renderTrackPreview(){
        if(!trackData){el('map-track-other').setAttribute('d','');el('map-track-line').setAttribute('d','');el('map-track-preview').textContent='';return;}
        var selected=Number(el('map-track-segment').value)-1,current='',others='',selectedEntry=null;
        trackData.segments.forEach(function(segment){
            if(segment.index===selected){current+=trackPathD(segment.points);selectedEntry=segment;}
            else others+=trackPathD(segment.points);
        });
        el('map-track-other').setAttribute('d',others);
        el('map-track-line').setAttribute('d',current);
        el('map-track-preview').textContent='已加载 '+trackData.segments.length+' 段 / '+trackData.total+' 点 · 文件头当前第 '+(trackData.last+1)+' 段'+(typeof trackData.trackId==='number'?' · Track ID '+trackData.trackId:'')+(selectedEntry?' · 高亮第 '+(selected+1)+' 段（'+selectedEntry.count+' 点'+(current.indexOf('L')<0?'，原地停留':'')+'）':' · 所选段没有轨迹');
    }
    function clearTrackPreview(){trackData=null;renderTrackPreview();}
    function centerOn(x,z){
        var viewport=el('map-viewport'),surface=el('map-surface');
        viewport.scrollLeft=Math.max(0,(x-minX)/width*surface.offsetWidth-viewport.clientWidth/2);
        viewport.scrollTop=Math.max(0,(z-minZ)/height*surface.offsetHeight-viewport.clientHeight/2);
    }
    function focusTrack(){
        if(!trackData||!trackData.segments.length)return;
        var selected=Number(el('map-track-segment').value)-1,target=null;
        for(var i=0;i<trackData.segments.length;i++)if(trackData.segments[i].index===selected)target=trackData.segments[i];
        target=target||trackData.segments[0];
        var middle=target.points[Math.floor(target.points.length/2)];centerOn(middle.x,middle.z);
    }
    function terrainHeight(x,z){
        if(!terrain)terrain=atob(BOTW_Data.MAP_TERRAIN_1024);
        var col=Math.max(0,Math.min(1023,Math.round((x+6000)/12000*1023))),row=Math.max(0,Math.min(1023,Math.round((z+6000)/12000*1023)));
        return Math.round(terrain.charCodeAt(row*1024+col)*800/255+10);
    }
    function moveCursor(p){
        var cursor=el('map-cursor');cursor.hidden=false;cursor.style.left=((p.x-minX)/width*100)+'%';cursor.style.top=((p.z-minZ)/height*100)+'%';
        el('map-x').value=Math.round(p.x);el('map-z').value=Math.round(p.z);
        if(el('map-auto-height').checked)el('map-y').value=Number.isFinite(p.y)?Math.round(p.y*10)/10:terrainHeight(p.x,p.z);
    }
    function createTiles(){
        var tiles=el('map-tiles');
        for(var y=0;y<5;y++)for(var x=0;x<6;x++){
            var img=document.createElement('img');img.alt='';img.draggable=false;img.src='assets/map-tiles/'+x+'-'+y+'.png';
            img.style.left=(x*256/1500*100)+'%';img.style.top=(y*256/1250*100)+'%';img.style.width=(256/1500*100)+'%';img.style.height=(256/1250*100)+'%';tiles.appendChild(img);
        }
    }
    function markerList(){
        var towers=BOTW_Data.LOCATION_GROUPS.towers.map(function(hash,i){return {hash:hash,open:BOTW_Data.MAP_TOWER_OPEN[i],type:'tower',name:BOTW_Data.TOWER_NAMES[i]};});
        var shrines=BOTW_Data.LOCATION_GROUPS.shrines.map(function(hash,i){return {hash:hash,open:BOTW_Data.SHRINE_OPEN[i],type:'shrine',name:(BOTW_Data.SHRINE_NAMES&&BOTW_Data.SHRINE_NAMES[i])||('神庙 '+String(BOTW_Data.SHRINE_NUMBERS[i]).padStart(3,'0'))};});
        return towers.concat(shrines).filter(function(m){return !!BOTW_Data.COORDS[m.hash];});
    }
    function renderMarkers(){
        var host=el('map-markers');host.replaceChildren();
        markerList().forEach(function(m){
            if(!el(m.type==='tower'?'map-show-towers':'map-show-shrines').checked)return;
            var p=BOTW_Data.COORDS[m.hash],button=document.createElement('button');button.className='map-marker '+m.type+(field(m.open)?' active':'');
            button.style.left=((p[0]-minX)/width*100)+'%';button.style.top=((p[2]-minZ)/height*100)+'%';button.textContent=m.type==='tower'?'▲':'◆';button.title=m.name;button.setAttribute('aria-label',m.name);
            button.addEventListener('click',function(e){e.stopPropagation();applyPoint({x:p[0],y:p[1],z:p[2]},m);});host.appendChild(button);
        });
        var types=[],positions=[];iterateMapPins(function(value){types.push(value);return true;});iterateMapPinLocations(function(value){positions.push(value);return true;});
        var symbols={27:'⚔',28:'🏹',29:'◆',30:'♨',31:'★',32:'▣',33:'☠',34:'❧',35:'♦'};
        types.forEach(function(type,i){
            var p=positions.slice(i*3,i*3+3);if(type===0xffffffff||type===42||p.length!==3||p[0]===-100000)return;
            var button=document.createElement('button');button.className='map-marker custom';button.textContent=symbols[type]||'•';button.title='地图标记';button.setAttribute('aria-label','地图标记');
            button.style.left=((p[0]-minX)/width*100)+'%';button.style.top=((p[2]-minZ)/height*100)+'%';
            button.addEventListener('click',function(e){e.stopPropagation();applyPoint({x:p[0],y:p[1],z:p[2]},null,'地图标记');});host.appendChild(button);
        });
    }
    function setSize(){
        var surface=el('map-surface'),rect=el('map-viewport').getBoundingClientRect();
        if(!rect.width||!rect.height)return;
        var fit=Math.floor(Math.min(rect.width-2,(rect.height-2)*1.2));
        surface.style.width=(fit*scale)+'px';surface.style.height=(fit*scale*5/6)+'px';
    }
    function zoomTo(next,clientX,clientY){
        var viewport=el('map-viewport'),rect=viewport.getBoundingClientRect(),old=scale;
        scale=Math.max(1,Math.min(8,next));if(scale===old)return;
        el('map-current-zoom').textContent='缩放 '+Math.round(scale*100)+'%';
        var x=clientX===undefined?viewport.clientWidth/2:clientX-rect.left-viewport.clientLeft;
        var y=clientY===undefined?viewport.clientHeight/2:clientY-rect.top-viewport.clientTop;
        var left=viewport.scrollLeft,top=viewport.scrollTop;setSize();
        viewport.scrollLeft=(left+x)*scale/old-x;viewport.scrollTop=(top+y)*scale/old-y;
    }
    function coordinates(){
        var x=Number(el('map-x').value),y=Number(el('map-y').value),z=Number(el('map-z').value);
        if(![x,y,z].every(Number.isFinite)||[el('map-x'),el('map-y'),el('map-z')].some(function(e){return e.value.trim()==='';})){MarcDialogs.alert('请输入有效坐标。');return null;}
        return [x,y,z];
    }
    function feedback(message){el('map-selection-name').textContent=message;}
    function renderPositions(){
        var player=el('map-player-marker'),warp=el('map-warp-marker'),horse=el('map-horse-marker'),x=Number(getValue('pos-x')),z=Number(getValue('pos-z'));
        player.hidden=getValue('pos-maptype')!=='MainField'||!Number.isFinite(x)||!Number.isFinite(z);
        if(!player.hidden){player.style.left=((x-minX)/width*100)+'%';player.style.top=((z-minZ)/height*100)+'%';}
        var off=SavegameEditor._searchHash(0x51f28649),owned=SavegameEditor._searchHash(0xb203afcd);
        warp.hidden=off===false||owned===false||!tempFile.readU32(owned+4);
        if(!warp.hidden){var wx=tempFile.readF32(off+4),wz=tempFile.readF32(off+20),wy=tempFile.readF32(off+12);warp.hidden=!Number.isFinite(wx)||!Number.isFinite(wz)||(wx===0&&wy===0&&wz===0);if(!warp.hidden){warp.style.left=((wx-minX)/width*100)+'%';warp.style.top=((wz-minZ)/height*100)+'%';}}
        var horsePosition=SavegameEditor._getHorsePosition(),horseCount=SavegameEditor._getHorseCount();
        horse.hidden=!horsePosition||!horsePosition.some(function(value){return value!==0})||!horseCount||!el('map-show-horses').checked;
        if(!horse.hidden){
            var active=SavegameEditor._getActiveHorseIndex(),horseName=active>=0?SavegameEditor._readString64(SavegameEditor.Offsets.HORSE_NAMES,active):'';
            horse.style.left=((horsePosition[0]-minX)/width*100)+'%';horse.style.top=((horsePosition[2]-minZ)/height*100)+'%';
            horse.title='马匹位置'+(horseName?'：'+horseName:'');
            horse.setAttribute('aria-label',horse.title);
        }
    }
    function savePlayer(){var p=coordinates();if(!p)return false;setValue('pos-x',p[0]);setValue('pos-y',p[1]);setValue('pos-z',p[2]);setValue('pos-maptype','MainField');setValue('pos-map',guessMainFieldGridInternal(p[0],p[2]));renderPositions();feedback('林克位置已设置');return true;}
    function saveWarp(){
        var p=coordinates();if(!p)return false;var offset=SavegameEditor._searchHash(0x51f28649),owned=SavegameEditor._searchHash(0xb203afcd);
        if(offset===false||owned===false){MarcDialogs.alert('当前存档不支持传送标注器。');return false;}
        var hasItem=false;
        for(var n=0;n<SavegameEditor.Constants.MAX_ITEMS;n++)if(SavegameEditor._loadItemName(n)==='Obj_WarpDLC'){hasItem=true;break;}
        if(!hasItem&&!tempFile.readU32(owned+4)){MarcDialogs.alert('请先获得传送标注器。');return false;}
        for(var i=0;i<3;i++)if(tempFile.readU32(offset+i*8)!==0x51f28649){MarcDialogs.alert('传送标注器数据不完整。');return false;}
        if(hasItem&&!tempFile.readU32(owned+4))tempFile.writeU32(owned+4,1);
        for(var j=0;j<3;j++)tempFile.writeF32(offset+4+j*8,p[j]);
        if(typeof SavegameEditor.Offsets.MapApp_MapIconNo==='number'&&typeof SavegameEditor.Offsets.MapApp_MapIconPos==='number'){
            var types=[],positions=[];iterateMapPins(function(value){types.push(value);return true;});iterateMapPinLocations(function(value,position){positions.push(position);return true;});
            if(positions.length===types.length*3)types.forEach(function(type,index){if(type===42)for(var axis=0;axis<3;axis++)tempFile.writeF32(positions[index*3+axis],p[axis]);});
        }
        renderPositions();feedback('传送标注器已放置');return true;
    }
    function saveHorse(){
        if(SavegameEditor._getHorseCount()<1){MarcDialogs.alert('当前存档还没有马匹，请先在马匹页添加。');return false;}
        var p=coordinates();if(!p)return false;
        SavegameEditor._writeHorsePosition(p[0],p[1],p[2]);
        renderPositions();feedback('马匹位置已设置');return true;
    }
    function savePin(){
        var p=coordinates();if(!p)return false;if(mapPinCount>=MAX_MAP_PINS){MarcDialogs.alert('地图标记已满。');return false;}
        if(typeof SavegameEditor.Offsets.MapApp_MapIconNo!=='number'||typeof SavegameEditor.Offsets.MapApp_MapIconPos!=='number'){MarcDialogs.alert('当前存档缺少地图标记数据。');return false;}
        var types=[],values=[];iterateMapPins(function(v){types.push(v);return true;});iterateMapPinLocations(function(v){values.push(v);return true;});
        var typeSlot=types.indexOf(0xffffffff),posSlot=-1;
        for(var i=0;i+2<values.length;i+=3)if(values[i]===-100000){posSlot=i/3;break;}
        if(typeSlot<0||posSlot<0||typeSlot!==posSlot){MarcDialogs.alert('地图标记数据不完整，无法添加。');return false;}
        addMapPin(Number(el('map-pin-type').value),p);mapPinCount++;setValue('number-map-pins',mapPinCount);renderMarkers();feedback('地图标记已添加');return true;
    }
    function activate(){
        if(!selected){feedback('点击高塔或神庙');return false;}var off=SavegameEditor._searchHash(selected.open),loc=SavegameEditor._searchHash(selected.hash);
        if(off===false||loc===false){MarcDialogs.alert('当前存档缺少该地点记录。');return false;}
        tempFile.writeU32(off+4,1);if(!tempFile.readU32(loc+4))tempFile.writeU32(loc+4,1);renderMarkers();feedback(selected.name+'已开启');return true;
    }
    function applyPoint(point,marker,name){
        selected=marker||null;moveCursor(point);
        if(tool==='player')savePlayer();
        else if(tool==='warp')saveWarp();
        else if(tool==='horse')saveHorse();
        else if(tool==='pin')savePin();
        else if(tool==='activate')activate();
        else feedback(marker?marker.name:(name||'已选择位置'));
    }
    function setTool(next){
        tool=next;pan=null;drawing=false;
        document.querySelectorAll('[data-map-tool]').forEach(function(button){var active=button.dataset.mapTool===tool;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
        var names={select:'选择',player:'林克位置',warp:'传送标注器',horse:'马匹位置',pin:'地图标记',activate:'开启地点',draw:'足迹画笔'};el('map-current-tool').textContent=names[tool];
        el('map-surface').classList.toggle('drawing',tool==='draw');el('map-surface').classList.toggle('placing',tool!=='draw'&&tool!=='select');
        el('map-pin-options').hidden=tool!=='pin';el('map-height-option').hidden=tool!=='player'&&tool!=='warp'&&tool!=='horse';el('map-footprint-actions').hidden=tool!=='draw';
        var prompts={select:'点击地图选择位置',player:'点击地图设置林克位置',warp:'点击地图放置传送标注器',horse:'点击地图设置马匹位置',pin:'点击地图添加标记',activate:'点击高塔或神庙',draw:'在地图上绘制足迹'};feedback(prompts[tool]);
    }
    function encodePoint(p,warp){
        var x=Math.round(p.x),z=Math.round(p.z);if(x < -6000 || x > 6000 || z < -4095 || z > 4096)throw new Error('足迹超出可记录范围。');
        var xb=x<0?8192-x:x,zb=z<0?4096-z:z;return (((warp?0x12:0x10)<<27)|(xb<<13)|zb)>>>0;
    }
    function sampleStroke(points,count){
        if(points.length<2)throw new Error('请先在地图上绘制足迹。');
        var lengths=[0],total=0;for(var i=1;i<points.length;i++){total+=Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z);lengths.push(total);}
        if(!total)throw new Error('请先在地图上绘制足迹。');
        var result=[],at=1;for(var j=0;j<count;j++){var d=total*j/(count-1);while(at<lengths.length-1&&lengths[at]<d)at++;var a=points[at-1],b=points[at],span=lengths[at]-lengths[at-1],t=span?(d-lengths[at-1])/span:0;result.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});}return result;
    }
    function sampleStrokes(lines,count){
        var paths=(Array.isArray(lines[0])?lines:[lines]).filter(function(line){return line.length>1;});
        if(!paths.length)throw new Error('请先在地图上绘制足迹。');
        var available=count-(paths.length-1);if(available<paths.length*2)throw new Error('所选记录段无法容纳这么多笔画。');
        var lengths=paths.map(function(line){var length=0;for(var i=1;i<line.length;i++)length+=Math.hypot(line[i].x-line[i-1].x,line[i].z-line[i-1].z);return length;});
        if(lengths.some(function(n){return n===0;}))throw new Error('请绘制有效的足迹。');
        var total=lengths.reduce(function(a,b){return a+b;},0),remaining=available-paths.length*2,shares=lengths.map(function(n){return remaining*n/total;}),alloc=shares.map(function(n){return 2+Math.floor(n);});
        var left=available-alloc.reduce(function(a,b){return a+b;},0),order=shares.map(function(n,i){return {i:i,f:n-Math.floor(n)};}).sort(function(a,b){return b.f-a.f;});
        for(var i=0;i<left;i++)alloc[order[i].i]++;
        var samples=[];paths.forEach(function(line,i){if(i)samples.push({x:line[0].x,z:line[0].z,warp:true});samples=samples.concat(sampleStroke(line,alloc[i]));});return samples;
    }
    function patchTrack(buffer,segment,points){
        if(buffer.byteLength!==65536)throw new Error('请选择有效的 trackblock 文件。');
        var bytes=new Uint8Array(buffer),view=new DataView(buffer),little=trackEndian(view);
        var last=bytes[2],lastCount=view.getUint16(4,little);if(!Number.isInteger(segment)||last>47||segment<0||segment>last)throw new Error('记录段超出文件范围。');
        var count=segment===last?lastCount:300;if(count<2)throw new Error('所选记录段的点数不足。');
        var samples=sampleStrokes(points,count),copy=buffer.slice(0),out=new DataView(copy),start=64+segment*1216+16;
        samples.forEach(function(p,i){out.setUint32(start+i*4,encodePoint(p,p.warp),little);});return copy;
    }
    function clearTrackSegment(buffer,segment){
        if(buffer.byteLength!==65536)throw new Error('请选择有效的 trackblock 文件。');
        var view=new DataView(buffer),little=trackEndian(view),last=view.getUint8(2);
        if(last>47)throw new Error('足迹文件的记录段超出范围。');
        if(!Number.isInteger(segment)||segment<0||segment>last)throw new Error('记录段超出文件范围。');
        var copy=buffer.slice(0);
        new Uint8Array(copy).fill(0,64+segment*1216+16,64+segment*1216+1216);
        if(segment===last)new DataView(copy).setUint16(4,0,little);
        return copy;
    }
    function clearTrackAll(buffer){
        if(buffer.byteLength!==65536)throw new Error('请选择有效的 trackblock 文件。');
        var copy=buffer.slice(0),out=new Uint8Array(copy);
        for(var s=0;s<48;s++)out.fill(0,64+s*1216+16,64+s*1216+1216);
        out[2]=0;
        new DataView(copy).setUint16(4,0,trackEndian(new DataView(buffer)));
        return copy;
    }
    async function saveTrackFile(buffer,name){
        var tauri=window.__TAURI__,outputName=name.replace(/\.sav$/i,'')+'-edited.sav';
        if(tauri&&tauri.dialog&&tauri.fs){
            var path=await tauri.dialog.save({title:'导出足迹文件',defaultPath:outputName,filters:[{name:'足迹文件',extensions:['sav']}]});
            if(!path)return false;
            await tauri.fs.writeFile(path,new Uint8Array(buffer),{create:true,truncate:true});return true;
        }
        saveAs(new Blob([buffer],{type:'application/octet-stream'}),outputName);return true;
    }
    async function exportTrack(){
        var f=el('map-track-file').files[0],segment=Number(el('map-track-segment').value)-1;if(!f){MarcDialogs.alert('请选择足迹文件。');return;}
        try{var result=patchTrack(await f.arrayBuffer(),segment,stroke);if(await saveTrackFile(result,f.name))MarcDialogs.alert('足迹文件已导出。请改回原文件名，再放回 tracker 目录。');}
        catch(e){MarcDialogs.alert(e.message);}
    }
    async function exportCleared(kind){
        var f=el('map-track-file').files[0],segment=Number(el('map-track-segment').value)-1;if(!f){MarcDialogs.alert('请选择足迹文件。');return;}
        try{
            var result=kind==='all'?clearTrackAll(await f.arrayBuffer()):clearTrackSegment(await f.arrayBuffer(),segment);
            trackData=parseTrack(result);renderTrackPreview();
            if(await saveTrackFile(result,f.name))MarcDialogs.alert((kind==='all'?'已导出清空全部足迹的文件。':'已导出清空第 '+(segment+1)+' 段的文件。')+' 原文件未改动；请先备份，再把导出文件改回原文件名，完全退出游戏后替换 tracker 目录中的同名文件。');
        }catch(e){MarcDialogs.alert(e.message);}
    }
    function init(){
        initialized=true;createTiles();setSize();var surface=el('map-surface'),viewport=el('map-viewport');
        BOTW_Icons.setIcon(el('map-warp-icon'),'Obj_WarpDLC');
        var toolbar=el('map-tools'),handle=el('map-tools-handle'),workspace=el('map-workspace'),toolbarDrag=null;
        handle.addEventListener('pointerdown',function(e){if(e.button!==0)return;e.preventDefault();e.stopPropagation();var r=toolbar.getBoundingClientRect();toolbarDrag={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top};handle.setPointerCapture(e.pointerId);});
        handle.addEventListener('pointermove',function(e){if(!toolbarDrag||toolbarDrag.id!==e.pointerId)return;var r=workspace.getBoundingClientRect();toolbar.style.left=Math.max(0,Math.min(r.width-toolbar.offsetWidth,e.clientX-r.left-toolbarDrag.dx))+'px';toolbar.style.top=Math.max(0,Math.min(r.height-toolbar.offsetHeight,e.clientY-r.top-toolbarDrag.dy))+'px';});
        function endToolbarDrag(e){if(toolbarDrag&&toolbarDrag.id===e.pointerId)toolbarDrag=null;}
        handle.addEventListener('pointerup',endToolbarDrag);handle.addEventListener('pointercancel',endToolbarDrag);
        function clampToolbar(){if(toolbar.style.left)toolbar.style.left=Math.max(0,Math.min(parseFloat(toolbar.style.left)||0,workspace.clientWidth-toolbar.offsetWidth))+'px';if(toolbar.style.top)toolbar.style.top=Math.max(0,Math.min(parseFloat(toolbar.style.top)||0,workspace.clientHeight-toolbar.offsetHeight))+'px';}
        surface.addEventListener('pointerdown',function(e){
            if(pinch||e.button!==0)return;
            if(tool==='draw'){
                if(e.target.closest('.map-marker'))return;
                drawing=true;stroke.push([pointFromEvent(e)]);surface.setPointerCapture(e.pointerId);renderStroke();
            }else pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,moved:false,marker:!!e.target.closest('.map-marker')};
        });
        surface.addEventListener('pointermove',function(e){
            var pointer=pointFromEvent(e);el('map-pointer-position').textContent='坐标 X '+Math.round(pointer.x)+'　Z '+Math.round(pointer.z);
            if(pinch)return;
            if(drawing){stroke[stroke.length-1].push(pointFromEvent(e));renderStroke();return;}
            if(!pan||pan.id!==e.pointerId)return;
            var dx=e.clientX-pan.x,dy=e.clientY-pan.y;
            if(!pan.moved&&Math.hypot(dx,dy)>4){pan.moved=true;surface.setPointerCapture(e.pointerId);surface.classList.add('dragging');}
            if(pan.moved){viewport.scrollLeft=pan.left-dx;viewport.scrollTop=pan.top-dy;}
        });
        surface.addEventListener('pointerleave',function(){el('map-pointer-position').textContent='坐标 X —　Z —';});
        function finishPointer(e){
            if(drawing){drawing=false;return;}
            if(!pan||pan.id!==e.pointerId)return;
            if(pan.moved){suppressClick=true;setTimeout(function(){suppressClick=false;},0);}
            else if(!pan.marker&&e.type==='pointerup')applyPoint(pointFromEvent(e),null);
            pan=null;surface.classList.remove('dragging');
        }
        surface.addEventListener('pointerup',finishPointer);surface.addEventListener('pointercancel',finishPointer);
        surface.addEventListener('click',function(e){if(suppressClick){suppressClick=false;e.preventDefault();e.stopPropagation();}},true);
        viewport.addEventListener('wheel',function(e){e.preventDefault();zoomTo(scale*Math.exp(-e.deltaY*0.0015),e.clientX,e.clientY);},{passive:false});
        surface.addEventListener('dblclick',function(e){if(tool==='select'&&!e.target.closest('.map-marker')){e.preventDefault();zoomTo(scale*1.5,e.clientX,e.clientY);}});
        viewport.addEventListener('touchstart',function(e){
            if(e.touches.length!==2)return;
            var a=e.touches[0],b=e.touches[1];pinch={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),scale:scale};
            if(drawing){stroke.pop();renderStroke();drawing=false;}pan=null;surface.classList.remove('dragging');e.preventDefault();
        },{passive:false});
        viewport.addEventListener('touchmove',function(e){
            if(!pinch||e.touches.length!==2)return;
            var a=e.touches[0],b=e.touches[1],distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
            if(pinch.distance)zoomTo(pinch.scale*distance/pinch.distance,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);e.preventDefault();
        },{passive:false});
        viewport.addEventListener('touchend',function(e){if(e.touches.length<2)pinch=null;});
        viewport.addEventListener('touchcancel',function(){pinch=null;pan=null;drawing=false;surface.classList.remove('dragging');});
        if(window.ResizeObserver)new ResizeObserver(function(){setSize();clampToolbar();}).observe(viewport);
        else window.addEventListener('resize',function(){setSize();clampToolbar();});
        document.querySelectorAll('[data-map-tool]').forEach(function(button){button.addEventListener('click',function(){setTool(button.dataset.mapTool);});});
        el('map-auto-height').addEventListener('change',function(){el('map-y').readOnly=this.checked;});
        el('map-show-towers').addEventListener('change',renderMarkers);el('map-show-shrines').addEventListener('change',renderMarkers);
        el('map-show-horses').addEventListener('change',renderPositions);
        el('map-zoom-in').addEventListener('click',function(){zoomTo(scale*1.3);});el('map-zoom-out').addEventListener('click',function(){zoomTo(scale/1.3);});
        el('map-fit').addEventListener('click',function(){zoomTo(1);viewport.scrollLeft=0;viewport.scrollTop=0;});
        el('map-clear-drawing').addEventListener('click',function(){stroke=[];renderStroke();});el('map-export-track').addEventListener('click',exportTrack);
        el('map-clear-segment').addEventListener('click',function(){exportCleared('segment');});
        el('map-clear-track').addEventListener('click',function(){
            if(!el('map-track-file').files[0]){MarcDialogs.alert('请选择足迹文件。');return;}
            MarcDialogs.confirm('清空所选文件中的全部足迹并导出副本？原文件不会被修改。',function(){exportCleared('all');});
        });
        el('map-track-file').addEventListener('change',async function(){
            var f=this.files[0],block=field(1590235117),segment=field(2080151103),match=f&&f.name.match(/^trackblock(?:_hard)?(\d+)(?:[-_][^.]*)?\.sav$/i);
            if(!f){clearTrackPreview();return;}
            var fileNumber=match?Number(match[1]):null;
            if(fileNumber!==null&&block!==null&&segment!==null&&(fileNumber===block||fileNumber===block%32)&&segment<48)el('map-track-segment').value=segment+1;
            try{
                trackData=parseTrack(await f.arrayBuffer());
                if(block!==null&&segment!==null&&trackData.trackId===block&&segment<48)el('map-track-segment').value=segment+1;
                renderTrackPreview();focusTrack();
                if(block!==null&&trackData.trackId!==block)el('map-track-preview').textContent+=' · 注意：文件 Track ID '+trackData.trackId+' 与当前存档记录块 '+block+' 不一致，请确认文件是否正确';
            }catch(e){clearTrackPreview();MarcDialogs.alert(e.message);}
        });
        el('map-track-segment').addEventListener('input',renderTrackPreview);
    }
    function openHorse(index){
        open();
        var i=Number(index),types=SavegameEditor.Offsets.HORSE_TYPES;
        if(!Number.isInteger(i)||i<0||i>4)i=SavegameEditor._getActiveHorseIndex();
        if(i<0||!SavegameEditor._readString64(types,i)){setTool('select');feedback('当前存档还没有马匹，请先在马匹页添加。');return;}
        SavegameEditor._setActiveHorse(i);
        setTool('horse');
        var p=SavegameEditor._getHorsePosition(),name=SavegameEditor._readString64(SavegameEditor.Offsets.HORSE_NAMES,i)||('马匹 #'+(i+1));
        if(p){moveCursor({x:p[0],y:p[1],z:p[2]});centerOn(p[0],p[2]);}
        el('map-selection-name').textContent='正在设置 '+name+' 的位置，点击地图放置';
    }
    function open(){
        if(!initialized)init();requestAnimationFrame(setSize);
        if(save!==tempFile){save=tempFile;selected=null;stroke=[];renderStroke();el('map-cursor').hidden=true;el('map-y').value=getValue('pos-y');el('map-track-file').value='';clearTrackPreview();setTool('select');}
        var block=field(1590235117),segment=field(2080151103);
        el('map-track-current').textContent=block!==null&&segment!==null?'当前存档：记录块 '+String(block).padStart(2,'0')+'，记录段 '+(segment+1)+'。对应文件编号 '+String(block%32).padStart(2,'0')+'：普通模式 trackblock'+String(block%32).padStart(2,'0')+'.sav，大师模式 trackblock_hard'+String(block%32).padStart(2,'0')+'.sav；以文件头 Track ID 匹配。':'';
        renderMarkers();renderPositions();
    }
    return {open:open,openHorse:openHorse,setTool:setTool,patchTrack:patchTrack,clearTrackSegment:clearTrackSegment,clearTrackAll:clearTrackAll,saveTrackFile:saveTrackFile,encodePoint:encodePoint,sampleStroke:sampleStroke,terrainHeight:terrainHeight,renderMarkers:renderMarkers,renderPositions:renderPositions};
})();
