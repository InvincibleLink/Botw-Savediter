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

/// Read only known thumbnail names adjacent to the selected save.
#[tauri::command]
fn read_save_capture(path: String) -> Option<Vec<u8>> {
    let save = PathBuf::from(path);
    let parent = save.parent()?;
    for name in ["caption.jpg", "capture.jpg", "Caption.jpg", "Capture.jpg", "caption.jpeg", "capture.jpeg", "caption.png", "capture.png", "Caption.png", "Capture.png"] {
        let image = parent.join(name);
        let Ok(metadata) = std::fs::metadata(&image) else { continue };
        if !metadata.is_file() || metadata.len() > 8 * 1024 * 1024 { continue; }
        let Ok(bytes) = std::fs::read(image) else { continue };
        if bytes.starts_with(&[0xff, 0xd8, 0xff]) || bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
            return Some(bytes);
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::read_save_capture;

    #[test]
    fn finds_valid_sibling_capture_and_ignores_invalid_files() {
        let directory = std::env::temp_dir().join(format!("botw-capture-test-{}", std::process::id()));
        std::fs::create_dir_all(&directory).unwrap();
        let save = directory.join("game_data.sav");
        let path = save.to_string_lossy().into_owned();
        assert_eq!(read_save_capture(path.clone()), None);
        std::fs::write(directory.join("caption.jpg"), b"not an image").unwrap();
        assert_eq!(read_save_capture(path.clone()), None);
        let jpg = vec![0xff, 0xd8, 0xff, 0x01];
        std::fs::write(directory.join("capture.jpg"), &jpg).unwrap();
        assert_eq!(read_save_capture(path), Some(jpg));
        std::fs::remove_dir_all(directory).unwrap();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![backup_file, read_save_capture])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
