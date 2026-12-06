/*
	Tauri v2 desktop bridge.
	The web build never enters this file: it returns immediately unless the
	Tauri runtime injected its globals. It replaces the browser file picker,
	FileSaver download and drag-and-drop path with native dialogs and lets
	"保存文件" overwrite the file that was opened, after creating a .bak copy.
*/
(function(){
	'use strict';

	var tauri=window.__TAURI__;
	if(!window.__TAURI_INTERNALS__ && !tauri)
		return;
	if(!tauri || !tauri.dialog || !tauri.fs){
		console.error('[botw-desktop] Tauri dialog/fs API is unavailable; keeping web file handling.');
		return;
	}

	var invoke=(tauri.core && tauri.core.invoke) || window.__TAURI_INTERNALS__.invoke;
	var nativePath=null;
	var captureGeneration=0;
	var warningConfirmed=false;
	var isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
	var fileFilters=[
		{name:'BOTW 存档', extensions:['sav','bin']},
		{name:'所有文件', extensions:['*']}
	];

	function basename(filePath){
		if(!filePath)
			return 'game_data.sav';
		var parts=String(filePath).split(/[\\/]/);
		return parts[parts.length-1] || 'game_data.sav';
	}

	function report(error){
		console.error('[botw-desktop]', error);
		var message=error && error.message ? error.message : String(error);
		try{
			tauri.dialog.message(message, {title:'操作失败', kind:'error'});
		}catch(ignored){}
	}

	function marcFileFromBytes(bytes, name){
		var u8=bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
		var file=new MarcFile(u8.byteLength);
		file.fileName=name || 'game_data.sav';
		file.fileType='application/octet-stream';
		file.fileSize=u8.byteLength;
		file._u8array=u8;
		file._dataView=new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
		return file;
	}

	async function loadPath(filePath){
		var generation=++captureGeneration;
		setSaveCapture(null);
		var bytes=await tauri.fs.readFile(filePath);
		if(generation!==captureGeneration)return;
		nativePath=filePath;
		tempFile=marcFileFromBytes(bytes, basename(filePath));
		try{
			_tempFileLoadFunction();
		}catch(error){
			nativePath=null;
			throw error;
		}
		if(document.getElementById('the-editor').style.display!=='block')
			nativePath=null;
		else if(!isMobile){
			try{
				var capture=await invoke('read_save_capture', {path:filePath});
				if(generation===captureGeneration && capture && capture.length){
					var imageBytes=new Uint8Array(capture);
					setSaveCapture(new Blob([imageBytes], {type:imageBytes[0]===0x89?'image/png':'image/jpeg'}));
				}
			}catch(error){console.warn('[botw-desktop] 无法读取存档截图', error)}
		}
	}

	async function openNative(){
		var picked=await tauri.dialog.open({
			title:'打开存档',
			multiple:false,
			directory:false,
			filters:fileFilters,
			fileAccessMode:'scoped'
		});
		if(picked)
			await loadPath(Array.isArray(picked) ? picked[0] : picked);
	}

	async function backupOriginal(filePath){
		if(isMobile){
			/* SAF/iOS may expose a sibling write; if not, save-as is the fallback. */
			try{
				await tauri.fs.copyFile(filePath, filePath+'.bak');
			}catch(error){
				console.warn('[botw-desktop] 移动端备份不可用', error);
			}
			return;
		}
		try{
			await invoke('backup_file', {path:filePath});
		}catch(error){
			console.warn('[botw-desktop] 备份失败', error);
		}
	}

	async function writeNative(filePath){
		await tauri.fs.writeFile(filePath, tempFile._u8array, {create:true, truncate:true});
	}

	async function saveNative(forceSaveAs){
		if(!tempFile)
			return;
		if(!warningConfirmed){
			var accepted=await tauri.dialog.confirm(
				'使用此工具需要您自行承担风险。\n请提前备份存档，避免数据丢失。',
				{title:'保存存档', kind:'warning', okLabel:'我明白', cancelLabel:'取消'}
			);
			if(!accepted)
				return;
			warningConfirmed=true;
		}

		SavegameEditor.save();

		var filePath=nativePath;
		if(!filePath || forceSaveAs){
			filePath=await tauri.dialog.save({
				title:'保存存档',
				defaultPath:nativePath ? basename(nativePath) : (tempFile.fileName || 'game_data.sav'),
				filters:fileFilters
			});
			if(!filePath)
				return;
		}

		if(nativePath && filePath===nativePath)
			await backupOriginal(filePath);
		await writeNative(filePath);
		nativePath=filePath;
		await tauri.dialog.message('存档已保存：'+basename(filePath), {title:'保存成功', kind:'info'});
	}

	window.saveChanges=function(){
		saveNative(false).catch(report);
	};

	var webCloseFile=window.closeFile;
	window.closeFile=function(){
		captureGeneration++;
		nativePath=null;
		if(typeof webCloseFile==='function')
			return webCloseFile.apply(this, arguments);
	};

	window.addEventListener('load', function(){
		var dragButton=document.querySelector('#dragzone-message button');
		if(dragButton){
			dragButton.onclick=null;
			dragButton.addEventListener('click', function(event){
				event.preventDefault();
				event.stopImmediatePropagation();
				openNative().catch(report);
			}, true);
		}

		var input=document.getElementById('file-load');
		if(input){
			input.addEventListener('click', function(event){
				event.preventDefault();
				event.stopImmediatePropagation();
				openNative().catch(report);
			}, true);
			input.addEventListener('change', function(event){
				event.stopImmediatePropagation();
			}, true);
		}

		var saveButton=document.querySelector('#toolbar button[onclick="saveChanges()"]');
		if(saveButton && !document.getElementById('desktop-save-as')){
			var saveAsButton=document.createElement('button');
			saveAsButton.id='desktop-save-as';
			saveAsButton.type='button';
			saveAsButton.className='button with-icon icon9 icon-only';
			saveAsButton.title='另存为';
			saveAsButton.setAttribute('aria-label','另存为');
			saveAsButton.addEventListener('click', function(){
				saveNative(true).catch(report);
			});
			saveButton.parentNode.insertBefore(saveAsButton, saveButton.nextSibling);
			if(window.MarcTooltips && MarcTooltips.add)
				MarcTooltips.add('#desktop-save-as',{className:'dark',fixed:true});
		}

		try{
			var webview=tauri.webview && tauri.webview.getCurrentWebview && tauri.webview.getCurrentWebview();
			if(webview && webview.onDragDropEvent){
				webview.onDragDropEvent(function(event){
					var payload=event && event.payload;
					if(!payload)
						return;
					if(payload.type==='enter' || payload.type==='over')
						document.body.classList.add('dragging-files');
					else if(payload.type==='leave')
						document.body.classList.remove('dragging-files');
					else if(payload.type==='drop'){
						document.body.classList.remove('dragging-files');
						var dropped=payload.paths && payload.paths[0];
						if(dropped)
							loadPath(dropped).catch(report);
					}
				});
			}
		}catch(error){
			console.warn('[botw-desktop] 原生拖放不可用', error);
		}

		document.addEventListener('click', function(event){
			var anchor=event.target && event.target.closest ? event.target.closest('a[href]') : null;
			if(!anchor)
				return;
			var href=anchor.getAttribute('href') || '';
			if(!/^https?:/i.test(href))
				return;
			event.preventDefault();
			if(tauri.opener && tauri.opener.openUrl)
				tauri.opener.openUrl(href).catch(report);
		}, true);

		var style=document.createElement('style');
		style.textContent='html{-webkit-app-region:no-drag!important}';
		document.head.appendChild(style);
	}, false);

	window.__BOTW_DESKTOP__={
		open:openNative,
		save:saveNative,
		loadPath:loadPath,
		getPath:function(){return nativePath;},
		resetPath:function(){nativePath=null;}
	};
}());
