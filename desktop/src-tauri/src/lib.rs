use std::path::PathBuf;

/// Copy the opened save next to itself as `<name>.bak` before the first overwrite.
/// Desktop only: Android/iOS content URIs are handled by the fs plugin on the JS side.
#[tauri::command]
fn backup_file(path: String) -> Result<String, String> {
    let source = PathBuf::from(&path);
    let file_name = source
        .file_name()
        .ok_or_else(|| "无法确定存档文件名".to_string())?;

    let mut backup_name = file_name.to_os_string();
    backup_name.push(".bak");
    let backup = source.with_file_name(backup_name);

    if backup.exists() {
        return Ok(backup.to_string_lossy().into_owned());
    }

    std::fs::copy(&source, &backup).map_err(|error| format!("创建备份失败：{error}"))?;
    Ok(backup.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![backup_file])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
