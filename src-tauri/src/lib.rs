use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_deep_link::init())
        .setup(|app| {
            let window = app.get_webview_window("main").unwrap();
            window.set_min_size(Some(tauri::LogicalSize::new(1024.0, 720.0))).unwrap();
            window.center().unwrap();

            // Captura deep links (commandcenter://auth/callback)
            #[cfg(desktop)]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                app.deep_link().on_open_url(|event| {
                    let urls = event.urls();
                    if let Some(url) = urls.first() {
                        println!("Deep link recebido: {}", url);
                    }
                });
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Erro ao iniciar o Command Center");
}
