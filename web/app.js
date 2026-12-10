"use strict";
/* Comfy Shelf front end. Plain JS, no build step, no external resources. */

// ------------------------------------------------------------------ icons (Material Icons, Apache 2.0)
const ICONS = {
  image: "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z",
  layers: "M11.99 18.54l-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27-7.38 5.74zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27L12 16z",
  book: "M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z",
  tree: "M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3z",
  search: "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  star: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  close: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  refresh: "M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
  left: "M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z",
  right: "M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  download: "M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z",
  send: "M2.01 21L23 12 2.01 3 2 10l15 2-15 2z",
  edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  copy: "M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z",
  shuffle: "M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z",
  play: "M8 5v14l11-7z",
  filter: "M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z",
  upload: "M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z",
  blur: "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z",
  expand: "M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z",
  dark: "M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z",
  light: "M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z",
  system: "M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z",
  robot: "M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3zM7.5 11.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5S9.83 13 9 13s-1.5-.67-1.5-1.5zM16 17H8v-2h8v2zm-1-4c-.83 0-1.5-.67-1.5-1.5S14.17 10 15 10s1.5.67 1.5 1.5S15.83 13 15 13z",
  check: "M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
  delete: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
  restore: "M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9z",
  back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z",
};
const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

// ------------------------------------------------------------------ i18n
const I18N = {
  en: {
    theme: "Theme: {m}", theme_dark: "dark", theme_light: "light", theme_system: "follow system",
    agent: "Add with an AI agent", agent_title: "Let your AI agent write LoRA notes",
    agent_help: "Notes are plain Markdown files, one per LoRA, in the folder below. Any agent that can write files (Claude Code, Codex, Cursor, ...) can add or update them; the gallery picks them up within a minute, or when you press rescan. Copy the instructions and give them to your agent.",
    agent_folder: "Notes folder", agent_copy: "Copy instructions", notes_file: "Saved as a Markdown file in {d}",
    agent_prompt: "Please write how-to notes for my LoRAs for Comfy Shelf.\n\n- Write one Markdown file per LoRA into this folder: {dir}\n  The format is described in README.md in that folder:\n{fmt}\n- LoRA list (documented=false means no notes yet): {base}api/loras\n- Facts from the file (base model, training tags, trigger candidates) and how I used it (strengths, models, combinations): {base}api/lora/<file name>\n- If the LoRA's download page or description is available, use it as well.\n- Write: what the LoRA does, trigger words, recommended strength range, CLIP strength, base model, good and bad combinations, prompt tips and known problems. Keep it short and practical. Say so when something is a guess.\n- Only create files for LoRAs that have no notes. Do not overwrite existing files unless I ask.\n- Do not generate any images.",
    delete: "Delete", deleted: "Moved to the gallery trash.", undo: "Undo", restore: "Restore", restored: "Restored.",
    restore_failed: "Could not restore: a file with the same name exists in the output folder.",
    trash: "Trash", empty_trash: "Empty trash", trash_note: "Deleted images are kept here ({d}) until you empty the trash.",
    empty_confirm: "Permanently delete {n} images in the trash? This cannot be undone.", emptied: "Deleted {n} images permanently.",
    del_key: "Delete key: delete",
    select: "Select", n_selected: "{n} selected", select_all: "Select all shown", clear_sel: "Clear",
    del_one: "Delete this image? The file is deleted and cannot be restored.",
    del_many: "Delete {n} images? The files are deleted and cannot be restored.",
    dont_ask: "Don't ask again when deleting one image", del_done: "Deleted {n} images.", del_failed: "{n} could not be deleted (file in use?).",
    sel_hint: "Click to select, Shift+click for a range, Ctrl+click also starts selecting. Delete key deletes the selection, Esc ends.",
    same_settings: "Same settings, other seeds", back_to_list: "Back to the list", n_variants: "{n} images with the same settings",
    resize_h: "Drag to change the height (double-click: automatic)", resize_w: "Drag to change the width (double-click: reset)",
    show_seeds: "Show seed variants", show_seeds_tip: "Off: images whose settings match except for the seed are shown once (the newest)",
    f_gen: "Same settings", variants: "{n} seeds", see_variants: "Show all {n} seed variants",
    blur: "Blur thumbnails (hover to reveal)", images: "Images", loras: "LoRAs", howto: "How-to", workflows: "Workflows",
    search: "Search prompts, file names, notes, tags", sort_new: "Newest", sort_old: "Oldest", sort_rating: "Rating", sort_name: "Name",
    favorites: "Favorites", reindex: "Rescan output folder", n_images: "{n} images", more: "Load more", nothing: "Nothing here.",
    f_lora: "LoRA", f_model: "Model", f_folder: "Folder", f_tag: "Tags", no_lora: "(no LoRA)", root: "(output root)",
    filter_loras: "Filter LoRAs", clear: "Clear filters", no_tags: "Tag images in their detail view to list them here.",
    all: "All", installed: "Installed", used: "Used", documented: "Documented", undocumented: "No notes",
    hide_accel: "Hide speed-up LoRAs", by_count: "Most used", by_last: "Recently used", by_name: "Name",
    n_used: "{n} images", last_used: "last {d}", not_installed: "not installed", has_notes: "notes",
    view_images: "View images", edit: "Edit", save: "Save", cancel: "Cancel", back: "Back",
    howto_notes: "How to use", no_notes: "No notes yet. Use Edit to write the trigger, strengths and tips.",
    trigger: "Trigger", category: "Category", base_model: "Base model", source_url: "Source URL", title: "Title",
    strength: "Strength", s_min: "Min", s_default: "Recommended", s_max: "Max", clip: "CLIP strength", notes: "Notes (Markdown)",
    file_info: "From the file", file_missing: "The file is not in the LoRA folders.", trained_on: "Trained on",
    rank: "Rank / alpha", train_images: "Training images", train_steps: "Steps / epochs", resolution: "Resolution",
    trigger_candidates: "Trigger candidates", top_tags: "Most common training tags", format: "Format", date: "Date",
    from_triggers_file: "From triggers file", usage: "Your usage", strengths_used: "Strengths you used",
    used_with: "Often used with", models_used: "Models", samples: "Samples", copy: "Copy", copied: "Copied",
    howto_title: "LoRA how-to", export_md: "Export Markdown", import_md: "Import Markdown",
    import_help: "Paste notes (or choose a .md file). Each section (## heading) that names a LoRA file such as `name.safetensors` becomes that LoRA's notes.",
    overwrite: "Overwrite existing notes", import_done: "Imported {a}, skipped {b} (already had notes).", choose_file: "Choose file",
    howto_empty: "No LoRA has notes yet. Open a LoRA and press Edit, or import your Markdown notes.",
    saved_workflows: "Saved workflows", wf_here: "These are the workflows already in ComfyUI's workflow folder ({dir}). Open them in ComfyUI from the Workflows sidebar under the same name; no download needed.", wf_dl_tip: "Download a copy (only to share it or keep it elsewhere)", updated: "Updated", download: "Download",
    prompt: "Prompt", negative: "Negative prompt", settings: "Settings", size: "Size", created: "Created", source: "Source",
    workflow: "Workflow", send_comfy: "Save to ComfyUI", wf_json: "Download JSON", api_json: "API JSON", params_txt: "Parameters",
    image_file: "Image", converted_note: "This image has no editor workflow; it is rebuilt from the generation settings (auto layout).",
    drag_note: "You can also drag the image itself onto ComfyUI.",
    send_note: "\"Save to ComfyUI\" puts it straight into the \"{dir}\" folder of ComfyUI's workflow list (no download needed).",
    send_name: "Workflow name in ComfyUI", sent: "Saved to ComfyUI: {p}\nOpen it from the Workflows sidebar (refresh the list if needed).", sent_existed: "Already in ComfyUI: {p}",
    rating: "Rating", favorite: "Favorite", unfavorite: "Unfavorite", tags: "Tags (comma separated)", memo: "Notes",
    regen: "Change settings and generate", open: "Open", seed: "Seed", steps: "Steps", cfg: "CFG", count: "Images",
    seed_hint: "empty = random", count_hint: "seed +1 for each extra image", lora_strength: "LoRA strengths",
    generate: "Generate", prompt_locked: "The prompt is built from several nodes and cannot be edited here.",
    queued: "Sent {n} to ComfyUI (seed {s}). Waiting…", generating: "Generating… {n} left ({t}s)",
    done_gen: "Done: {n} images in {t}s. Added to the gallery (file names end with _regen).",
    loading: "Loading…", regen_unavailable: "This image cannot be re-generated.", keys: "← → move, Esc closes",
    used_n: "used in {n} images", open_lora: "LoRA page", scan_result: "New {a} / updated {b}",
    err_comfy_offline: "Cannot reach ComfyUI ({d}). Start ComfyUI and try again.", err_comfy_error: "ComfyUI error: {d}",
    err_no_generation_data: "This image has no generation data.", err_no_comfy_data: "This image has no ComfyUI data.",
    err_no_sampler: "No sampler found in this image's graph.", err_not_found: "Not found.", err_forbidden: "Request refused.",
    err_no_workflows_dir: "The ComfyUI workflows folder is not configured.", err_generic: "Error: {d}",
  },
  ja: {
    theme: "テーマ: {m}", theme_dark: "ダーク", theme_light: "ライト", theme_system: "システムに合わせる",
    agent: "エージェントで追加", agent_title: "AIエージェントに LoRA の説明を書いてもらう",
    agent_help: "説明は LoRA ごとに1つの Markdown ファイルとして下のフォルダに保存されています。ファイルを書けるエージェント（Claude Code、Codex、Cursor など）ならそのまま追加・更新でき、1分以内（または再スキャン時）にギャラリーへ反映されます。下の指示をコピーしてエージェントに渡してください。",
    agent_folder: "保存先フォルダ", agent_copy: "指示をコピー", notes_file: "{d} に Markdown ファイルとして保存されます",
    agent_prompt: "Comfy Shelf 用に、手持ちの LoRA の使い方メモを書いてください。\n\n- LoRA ごとに1つの Markdown ファイルを次のフォルダに作成: {dir}\n  書式（同じフォルダの README.md にも記載）:\n{fmt}\n- LoRA の一覧（documented が false のものは説明なし）: {base}api/loras\n- ファイルの情報（対応モデル、学習タグ、トリガー候補）と私の使い方（強度、モデル、組み合わせ）: {base}api/lora/<ファイル名>\n- 配布ページや作者の説明が手に入る場合はそれも参考にする。\n- 書く内容: 何をする LoRA か、トリガー、推奨強度の範囲、CLIP 強度、対応モデル、相性の良い/悪い組み合わせ、プロンプトのコツ、既知の問題。短く実用的に。推測の部分は推測と書く。\n- 説明のない LoRA だけファイルを作る。頼まれない限り既存ファイルは上書きしない。\n- 画像の生成はしない。",
    delete: "削除", deleted: "ゴミ箱に移動しました", undo: "元に戻す", restore: "元に戻す", restored: "元に戻しました",
    restore_failed: "元に戻せません。出力フォルダに同じ名前のファイルがあります。",
    trash: "ゴミ箱", empty_trash: "ゴミ箱を空にする", trash_note: "削除した画像はゴミ箱を空にするまでここ（{d}）に残ります。",
    empty_confirm: "ゴミ箱の {n} 枚を完全に削除します。元に戻せません。よろしいですか？", emptied: "{n} 枚を完全に削除しました",
    del_key: "Delete キーで削除",
    select: "選択", n_selected: "{n} 枚選択中", select_all: "表示中をすべて選択", clear_sel: "解除",
    del_one: "この画像を削除しますか？ ファイルも削除され、元に戻せません。",
    del_many: "{n} 枚の画像を削除しますか？ ファイルも削除され、元に戻せません。",
    dont_ask: "1枚ずつ削除するときは次から確認しない", del_done: "{n} 枚削除しました", del_failed: "{n} 枚は削除できませんでした（使用中のファイル？）",
    sel_hint: "クリックで選択、Shift+クリックで範囲選択。Ctrl+クリックでも選択を始められます。Delete キーで削除、Esc で終了。",
    same_settings: "同じ設定（seed違い）", back_to_list: "一覧に戻る", n_variants: "同じ設定の画像 {n} 枚",
    resize_h: "ドラッグで高さを変更（ダブルクリックで自動に戻す）", resize_w: "ドラッグで幅を変更（ダブルクリックで元に戻す）",
    show_seeds: "seed違いも表示", show_seeds_tip: "オフ: seed以外の設定が同じ画像は1枚（最新）だけ表示",
    f_gen: "同じ設定", variants: "{n} seed", see_variants: "seed違いの {n} 枚を見る",
    blur: "サムネイルをぼかす（マウスを乗せると表示）", images: "画像", loras: "LoRA", howto: "HowTo", workflows: "ワークフロー",
    search: "プロンプト・ファイル名・メモ・タグを検索", sort_new: "新しい順", sort_old: "古い順", sort_rating: "評価順", sort_name: "名前順",
    favorites: "お気に入り", reindex: "出力フォルダを読み直す", n_images: "{n} 枚", more: "さらに読み込む", nothing: "該当なし",
    f_lora: "LoRA", f_model: "モデル", f_folder: "フォルダ", f_tag: "タグ", no_lora: "(LoRAなし)", root: "(output直下)",
    filter_loras: "LoRAを絞り込み", clear: "絞り込みを解除", no_tags: "画像の詳細でタグを付けるとここに出ます",
    all: "すべて", installed: "インストール済み", used: "使用あり", documented: "説明あり", undocumented: "説明なし",
    hide_accel: "加速LoRAを隠す", by_count: "使用枚数順", by_last: "最近使った順", by_name: "名前順",
    n_used: "{n} 枚", last_used: "最終 {d}", not_installed: "未インストール", has_notes: "説明あり",
    view_images: "画像を見る", edit: "編集", save: "保存", cancel: "キャンセル", back: "戻る",
    howto_notes: "使い方", no_notes: "まだ説明がありません。「編集」からトリガー・強度・コツを書けます。",
    trigger: "トリガー", category: "分類", base_model: "対応モデル", source_url: "配布元URL", title: "表示名",
    strength: "強度", s_min: "最小", s_default: "推奨", s_max: "最大", clip: "CLIP強度", notes: "説明（Markdown）",
    file_info: "ファイルの情報", file_missing: "LoRAフォルダにファイルがありません。", trained_on: "学習元",
    rank: "rank / alpha", train_images: "学習画像", train_steps: "steps / epochs", resolution: "解像度",
    trigger_candidates: "トリガー候補", top_tags: "学習タグ（多い順）", format: "形式", date: "日付",
    from_triggers_file: "トリガー表より", usage: "使用状況", strengths_used: "使った強度",
    used_with: "よく一緒に使うLoRA", models_used: "モデル", samples: "作例", copy: "コピー", copied: "コピーしました",
    howto_title: "LoRA 使い方まとめ", export_md: "Markdownで書き出し", import_md: "Markdownを取り込む",
    import_help: "メモを貼り付けるか .md ファイルを選びます。`名前.safetensors` のようにLoRAファイル名を含む各見出し（##）の内容が、そのLoRAの説明になります。",
    overwrite: "既存の説明も上書きする", import_done: "{a} 件取り込み、{b} 件はスキップ（説明あり）", choose_file: "ファイルを選択",
    howto_empty: "説明のあるLoRAがまだありません。LoRAを開いて「編集」するか、Markdownのメモを取り込んでください。",
    saved_workflows: "保存済みワークフロー", wf_here: "ここに並んでいるのは、ComfyUI のワークフローフォルダ（{dir}）にすでに入っているワークフローです。ComfyUI の左の「ワークフロー」から同じ名前で開けるので、ダウンロードはいりません。", wf_dl_tip: "コピーをダウンロード（人に渡すときや別の場所に残すときだけ）", updated: "更新", download: "ダウンロード",
    prompt: "プロンプト", negative: "ネガティブ", settings: "設定", size: "サイズ", created: "作成", source: "形式",
    workflow: "ワークフロー", send_comfy: "ComfyUI に保存", wf_json: "JSONをダウンロード", api_json: "API形式JSON", params_txt: "パラメータ",
    image_file: "画像", converted_note: "この画像にはワークフローが残っていないため、生成設定から自動で組み立てます（ノードは自動配置）。",
    drag_note: "画像そのものを ComfyUI にドラッグしてもワークフローが開きます。",
    send_note: "「ComfyUI に保存」を押すと、ダウンロードせずに ComfyUI のワークフロー一覧の「{dir}」フォルダへ直接入ります。",
    send_name: "ComfyUI に保存するワークフロー名", sent: "ComfyUI に保存しました: {p}\n左の「ワークフロー」から開けます（出ないときは一覧を更新）。", sent_existed: "保存済みです: {p}",
    rating: "評価", favorite: "お気に入り", unfavorite: "お気に入り解除", tags: "タグ（カンマ区切り）", memo: "メモ",
    regen: "設定を変えて再生成", open: "開く", seed: "seed", steps: "steps", cfg: "CFG", count: "枚数",
    seed_hint: "空欄でランダム", count_hint: "2枚目以降は seed +1", lora_strength: "LoRA 強度",
    generate: "この設定で生成", prompt_locked: "プロンプトが複数のノードから組み立てられているため、ここでは変更できません。",
    queued: "ComfyUI に {n} 件送りました（seed {s}）。待機中…", generating: "生成中… 残り {n} 件（{t}秒）",
    done_gen: "完了: {n} 枚（{t}秒）。ギャラリーに追加しました（ファイル名の末尾が _regen）。",
    loading: "読み込み中…", regen_unavailable: "この画像は再生成できません。", keys: "← → で前後、Esc で閉じる",
    used_n: "{n} 枚で使用", open_lora: "LoRAページ", scan_result: "新規 {a} / 更新 {b}",
    err_comfy_offline: "ComfyUI に接続できません（{d}）。ComfyUI を起動してから再度お試しください。", err_comfy_error: "ComfyUI のエラー: {d}",
    err_no_generation_data: "この画像には生成情報がありません。", err_no_comfy_data: "この画像には ComfyUI の生成情報がありません。",
    err_no_sampler: "サンプラーが見つかりません。", err_not_found: "見つかりません。", err_forbidden: "拒否されました。",
    err_no_workflows_dir: "ComfyUI のワークフローフォルダが設定されていません。", err_generic: "エラー: {d}",
  },
};
let LANG = localStorage.getItem("lg.lang") || ((navigator.language || "en").startsWith("ja") ? "ja" : "en");
const t = (k, vars = {}) => (I18N[LANG][k] ?? I18N.en[k] ?? k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
document.documentElement.lang = LANG;
let BLUR = !!localStorage.getItem("lg.blur");
let THEME = localStorage.getItem("lg.theme") || "dark";
function applyTheme() {
  const dark = THEME === "dark" || (THEME === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
applyTheme();
document.body.classList.toggle("blur", BLUR);

// ------------------------------------------------------------------ helpers
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => (s ?? "").toString().replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const short = n => (n || "").replace(/\.(safetensors|ckpt|gguf|pt|bin|pth)$/i, "");
const ACCEL = /turbo|lightning|lightx2v|hyper|lcm|distill|4step|8step/i;
const fmtDate = ts => ts ? new Date(ts * 1000).toLocaleDateString(LANG === "ja" ? "ja-JP" : undefined) : "";
const fmtTime = ts => ts ? new Date(ts * 1000).toLocaleString(LANG === "ja" ? "ja-JP" : undefined) : "";

function snack(msg, ms = 2600, action = null) {
  const s = $("#snackbar"); s.textContent = msg;
  if (action) {
    const b = document.createElement("button"); b.className = "snack-act"; b.textContent = action.label;
    b.onclick = () => { s.classList.remove("on"); action.fn(); }; s.appendChild(b); ms = Math.max(ms, 6000);
  }
  s.classList.add("on");
  clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove("on"), ms);
}
function errText(r) { return t("err_" + r.error, { d: r.detail || r.error }) === "err_" + r.error ? t("err_generic", { d: r.detail || r.error }) : t("err_" + r.error, { d: r.detail }); }

async function api(path, body) {
  const opt = body === undefined ? {} : {
    method: "POST", body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", "X-Comfy-Shelf": "1" },
  };
  try {
    const r = await fetch(path, opt);
    return await r.json();
  } catch (e) { return { error: "generic", detail: String(e) }; }
}
async function copy(text) { try { await navigator.clipboard.writeText(text || ""); snack(t("copied")); } catch { snack("Clipboard blocked"); } }

// ------------------------------------------------------------------ markdown (escaped first, small subset)
function md(src) {
  const inline = s => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  const lines = (src || "").replace(/\r\n/g, "\n").split("\n");
  let out = "", list = null, para = [], i = 0;
  const flushP = () => { if (para.length) { out += `<p>${para.map(inline).join("<br>")}</p>`; para = []; } };
  const flushL = () => { if (list) { out += `</${list}>`; list = null; } };
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flushP(); flushL(); const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      out += `<pre><code>${esc(buf.join("\n"))}</code></pre>`; i++; continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      flushP(); flushL(); const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      const body = rows.filter(r => !/^\s*\|[\s:|-]+\|\s*$/.test(r));
      out += "<table>" + body.map((r, k) => `<tr>${cells(r).map(c => k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join("")}</tr>`).join("") + "</table>";
      continue;
    }
    let m;
    if ((m = line.match(/^(#{1,6})\s+(.*)/))) { flushP(); flushL(); const l = Math.min(5, m[1].length + 1); out += `<h${l}>${inline(m[2])}</h${l}>`; }
    else if ((m = line.match(/^\s*[-*]\s+(.*)/))) { flushP(); if (list !== "ul") { flushL(); out += "<ul>"; list = "ul"; } out += `<li>${inline(m[1])}</li>`; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { flushP(); if (list !== "ol") { flushL(); out += "<ol>"; list = "ol"; } out += `<li>${inline(m[1])}</li>`; }
    else if ((m = line.match(/^>\s?(.*)/))) { flushP(); flushL(); out += `<blockquote>${inline(m[1])}</blockquote>`; }
    else if (!line.trim()) { flushP(); flushL(); }
    else { flushL(); para.push(line); }
    i++;
  }
  flushP(); flushL();
  return out;
}

// ------------------------------------------------------------------ state + routing
const S = { filters: {}, q: "", sort: "new", fav: false, showSeeds: localStorage.getItem("lg.seeds") !== "0", items: [], total: 0, offset: 0, facets: null, loras: null,
            lf: { show: "all", hideAccel: true, sort: "count", q: "" }, cur: -1, list: [] };

function route() {
  const raw = location.hash.replace(/^#\/?/, "");
  const qi = raw.indexOf("?");
  const h = decodeURIComponent(qi < 0 ? raw : raw.slice(0, qi));
  const [view, ...rest] = h.split("/");
  return { view: view || "images", arg: rest.join("/"), query: new URLSearchParams(qi < 0 ? "" : raw.slice(qi + 1)) };
}

// Seed variants are a page of their own (#/images?gen=KEY), so the browser's Back button returns to the list
// at the same place.
function openVariants(key) {
  if (route().view === "images" && !S.gen) S.back = { top: $("#content").scrollTop, n: S.items.length };
  S.genNav = true;  // we pushed the history entry, so "back" can pop it (also returns to a LoRA page)
  go("#/images?gen=" + encodeURIComponent(key));
}
function leaveVariants() {
  if (S.genNav) { S.genNav = false; history.back(); } else go("#/images");
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
window.addEventListener("hashchange", render);

function renderRail() {
  const r = route().view;
  const dest = (id, ic, label) => `<a class="dest ${r === id || (id === "loras" && r === "lora") ? "on" : ""}" href="#/${id}">
      <span class="pill">${icon(ic)}</span>${esc(label)}</a>`;
  $("#rail").innerHTML = `<div class="logo" title="Comfy Shelf">${icon("layers")}</div>
    ${dest("images", "image", t("images"))}${dest("loras", "layers", t("loras"))}
    ${dest("howto", "book", t("howto"))}${dest("workflows", "tree", t("workflows"))}
    <div class="spacer"></div>
    <button class="icon-btn" id="theme" title="${esc(t("theme", { m: t("theme_" + THEME) }))}">${icon(THEME)}</button>
    <button class="icon-btn ${BLUR ? "on" : ""}" id="blur" title="${esc(t("blur"))}">${icon("blur")}</button>
    <button class="icon-btn" id="rescan" title="${esc(t("reindex"))}">${icon("refresh")}</button>
    <button class="icon-btn" id="lang" title="Language">${LANG === "ja" ? "EN" : "日本"}</button>`;
  $("#lang").onclick = () => { LANG = LANG === "ja" ? "en" : "ja"; localStorage.setItem("lg.lang", LANG); document.documentElement.lang = LANG; render(); };
  $("#theme").onclick = () => {
    THEME = { dark: "light", light: "system", system: "dark" }[THEME]; localStorage.setItem("lg.theme", THEME);
    applyTheme(); renderRail(); snack(t("theme", { m: t("theme_" + THEME) }));
  };
  $("#blur").onclick = () => { BLUR = !BLUR; localStorage.setItem("lg.blur", BLUR ? "1" : ""); document.body.classList.toggle("blur", BLUR); renderRail(); };
  $("#rescan").onclick = async () => {
    const r = await api("api/reindex", {});
    if (r.error) return snack(errText(r));
    snack(t("scan_result", { a: r.added, b: r.updated })); S.facets = null; S.loras = null; render();
  };
}

function render() {
  renderRail();
  const { view, arg } = route();
  const views = { images: viewImages, loras: viewLoras, lora: () => viewLora(arg), howto: viewHowto, workflows: viewWorkflows };
  (views[view] || viewImages)();
}

// ------------------------------------------------------------------ images
function imagesParams(extra = {}) {
  if (S.gen) return new URLSearchParams({ sort: S.sort, gen: S.gen, ...extra });  // the whole group, other filters aside
  const p = new URLSearchParams({ sort: S.sort, ...S.filters, ...extra });
  if (S.q) p.set("q", S.q);
  if (S.fav) p.set("fav", "1");
  if (!S.showSeeds && !S.trash) p.set("collapse", "1");
  if (S.trash) p.set("trash", "1");
  return p;
}

async function viewImages() {
  S.gen = route().query.get("gen") || null;
  const back = S.gen ? null : S.back;
  S.back = S.gen ? S.back : null;
  $("#topbar").innerHTML = S.gen
    ? `<button class="icon-btn" id="genback" title="${esc(t("back_to_list"))}">${icon("back")}</button><h1>${esc(t("same_settings"))}</h1>`
    : `<h1>${esc(t("images"))}</h1>
    <label class="search">${icon("search")}<input id="q" placeholder="${esc(t("search"))}" value="${esc(S.q)}"></label>`;
  $("#content").innerHTML = `<div class="view"><div class="with-filters">
      <aside class="filters" id="filters"></aside>
      <section class="results">
        <div class="toolbar">
          <span class="count" id="count"></span>
          ${S.gen ? `<button class="btn tonal s" id="genback2">${icon("back")}${esc(t("back_to_list"))}</button>` : ""}
          <span class="chips" id="active" ${S.gen ? "hidden" : ""}></span>
          <label class="switch" title="${esc(t("show_seeds_tip"))}"><input type="checkbox" id="seeds" ${S.showSeeds ? "checked" : ""}>${esc(t("show_seeds"))}</label>
          <button class="chip ${S.fav ? "on" : ""}" id="fav">${icon("star", "s")}<span>${esc(t("favorites"))}</span></button>
          <button class="chip ${S.trash ? "on" : ""}" id="trash" hidden>${icon("delete", "s")}<span>${esc(t("trash"))}</span><span class="n" id="trashn"></span></button>
          <button class="chip" id="selbtn">${icon("check", "s")}<span>${esc(t("select"))}</span></button>
          ${S.trash ? `<button class="btn text s danger" id="emptytrash">${esc(t("empty_trash"))}</button>` : ""}
          <select class="sel" id="sort">${["new", "old", "rating", "name"].map(s => `<option value="${s}" ${S.sort === s ? "selected" : ""}>${esc(t("sort_" + s))}</option>`).join("")}</select>
        </div>
        <div class="selbar" id="selbar" hidden></div>
        <div class="grid" id="grid"></div>
        <div class="more"><button class="btn tonal" id="more">${esc(t("more"))}</button></div>
      </section></div></div>`;
  let timer;
  if (S.gen) { $("#genback").onclick = leaveVariants; $("#genback2").onclick = leaveVariants; }
  else $("#q").oninput = e => { clearTimeout(timer); timer = setTimeout(() => { S.q = e.target.value.trim(); loadImages(true); }, 300); };
  $("#sort").onchange = e => { S.sort = e.target.value; loadImages(true); };
  $("#fav").onclick = () => { S.fav = !S.fav; $("#fav").classList.toggle("on", S.fav); loadImages(true); };
  $("#more").onclick = () => loadImages(false);
  $("#trash").onclick = () => { S.trash = !S.trash; viewImages(); };
  $("#selbtn").onclick = () => setSelMode(!S.selMode);
  S.sel = new Set(); S.selMode = false; S.lastSel = null;
  const et = $("#emptytrash");
  if (et) et.onclick = async () => {
    if (!S.total || !window.confirm(t("empty_confirm", { n: S.total }))) return;
    const r = await api("api/empty_trash", { confirm: "empty" });
    if (r.error) return snack(errText(r));
    snack(t("emptied", { n: r.removed })); S.facets = null; viewImages();
  };
  $("#seeds").onchange = e => { S.showSeeds = e.target.checked; localStorage.setItem("lg.seeds", S.showSeeds ? "1" : "0"); loadImages(true); };
  if (!S.facets) S.facets = await api("api/facets");
  if ($("#trashn")) $("#trashn").textContent = S.facets.trash ? S.facets.trash : "";
  if ($("#trash")) $("#trash").hidden = !(S.facets.trash || S.trash);
  if (S.trash && $("#grid")) {
    const cfg = S.cfg || (S.cfg = await api("api/config"));
    $("#grid").insertAdjacentHTML("beforebegin", `<p class="hint">${esc(t("trash_note", { d: cfg.data_dir + "/trash" }))}</p>`);
  }
  renderFilters();
  await loadImages(true, back ? back.n : 120);
  if (back && $("#content")) $("#content").scrollTop = back.top;
}

// drag a handle: onMove(dx, dy) while dragging, onDone() when released
function drag(handle, onStart, onMove, onDone) {
  handle.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    handle.setPointerCapture(e.pointerId); handle.classList.add("drag"); document.body.classList.add("resizing");
    const x0 = e.clientX, y0 = e.clientY; onStart();
    handle.onpointermove = ev => onMove(ev.clientX - x0, ev.clientY - y0);
    handle.onpointerup = handle.onpointercancel = () => {
      handle.classList.remove("drag"); document.body.classList.remove("resizing");
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null; onDone();
    };
  };
}

function bindFilterSizers() {
  const panel = $("#filters"); if (!panel) return;
  const store = (key, fn) => { const v = JSON.parse(localStorage.getItem(key) || "{}"); fn(v); localStorage.setItem(key, JSON.stringify(v)); };
  // section height: drag the bar under a section, double-click to go back to automatic
  $$("#filters .sizer").forEach(h => {
    const body = h.previousElementSibling, key = h.dataset.sec;
    let h0 = 0;
    drag(h, () => { h0 = body.getBoundingClientRect().height; body.dataset.fixed = "1"; },
      (dx, dy) => { body.style.flex = `0 0 ${Math.max(56, Math.round(h0 + dy))}px`; layoutFilters(); },
      () => store("lg.sech", v => { v[key] = Math.round(body.getBoundingClientRect().height); }));
    h.ondblclick = () => { store("lg.sech", v => { delete v[key]; }); delete body.dataset.fixed; layoutFilters(); };
  });
  // panel width: drag the right edge, double-click to reset
  const w = +localStorage.getItem("lg.fw"); if (w) panel.style.width = w + "px";
  const ws = $("#filters .wsizer");
  let w0 = 0;
  drag(ws, () => { w0 = panel.getBoundingClientRect().width; },
    dx => { panel.style.width = Math.max(200, Math.min(600, Math.round(w0 + dx))) + "px"; },
    () => localStorage.setItem("lg.fw", Math.round(panel.getBoundingClientRect().width)));
  ws.ondblclick = () => { localStorage.removeItem("lg.fw"); panel.style.width = ""; };
  layoutFilters();
}

// Share the panel's height between the open sections that have no fixed height: each gets an equal share,
// a section that needs less keeps only what it needs and the rest goes to the others.
function layoutFilters() {
  const panel = $("#filters"); if (!panel) return;
  const autos = $$("#filters .secbody:not(.closed):not([data-fixed])");
  autos.forEach(b => { b.style.flex = "0 0 0px"; });
  const cs = getComputedStyle(panel);
  let avail = panel.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  for (const el of panel.children) {
    const s = getComputedStyle(el);
    if (s.position === "absolute" || s.display === "none" || autos.includes(el)) continue;
    avail -= el.getBoundingClientRect().height + parseFloat(s.marginTop) + parseFloat(s.marginBottom);
  }
  const natural = b => [...b.children].reduce((sum, c) => {
    const s = getComputedStyle(c);
    return sum + (c.classList.contains("scroll") ? c.scrollHeight : c.getBoundingClientRect().height) +
      parseFloat(s.marginTop) + parseFloat(s.marginBottom);
  }, 0);
  const want = autos.map(b => ({ b, h: natural(b) })).sort((a, z) => a.h - z.h);
  let left = Math.max(0, avail), n = want.length;
  for (const w of want) {
    const give = Math.max(56, Math.min(w.h, left / n));
    w.b.style.flex = `0 0 ${Math.floor(give)}px`;
    left -= give; n--;
  }
}

// the visible height of the scrolling area, for panels that should reach the bottom of the window
function trackContentHeight() {
  const c = $("#content");
  const set = () => { document.documentElement.style.setProperty("--content-h", c.clientHeight + "px"); layoutFilters(); };
  set(); new ResizeObserver(set).observe(c);
}
trackContentHeight();

function renderFilters() {
  const f = S.facets; if (!f || f.error || !$("#filters")) return;
  const item = (key, name, n, label) => `<div class="list-item ${S.filters[key] === name ? "on" : ""}" data-k="${key}" data-v="${esc(name)}">
      <span title="${esc(name)}">${esc(label ?? name)}</span><span class="n">${n}</span></div>`;
  const lq = (S.lfq || "").toLowerCase();
  const closed = JSON.parse(localStorage.getItem("lg.closed") || "[]");
  const sizes = JSON.parse(localStorage.getItem("lg.sech") || "{}");
  const cur ={ lora: v => v === "(none)" ? t("no_lora") : short(v), model: v => v === "(none)" ? "—" : short(v), folder: v => v || t("root"), tag: v => v };
  const sec = (key, body) => `<h3 class="sec ${closed.includes(key) ? "closed" : ""}" data-sec="${key}"><span>${esc(t("f_" + key))}</span>
      <span class="cur">${key in S.filters && closed.includes(key) ? esc(cur[key](S.filters[key])) : ""}</span>${icon("expand", "s")}</h3>
      <div class="secbody ${closed.includes(key) ? "closed" : ""}" ${sizes[key] ? `data-fixed="1" style="flex:0 0 ${sizes[key]}px"` : ""}>${body}</div>
      ${closed.includes(key) ? "" : `<div class="sizer" data-sec="${key}" title="${esc(t("resize_h"))}"></div>`}`;
  $("#filters").innerHTML =
    sec("lora", `<div class="field" style="margin:0 4px 6px"><input id="lq" placeholder="${esc(t("filter_loras"))}" value="${esc(S.lfq || "")}"></div>
      <div class="scroll">${item("lora", "(none)", f.no_lora, t("no_lora"))}
      ${f.loras.filter(l => !lq || l.name.toLowerCase().includes(lq)).map(l => item("lora", l.name, l.n, short(l.name))).join("")}</div>`) +
    sec("model", `<div class="scroll">${f.models.map(m => item("model", m.name, m.n, m.name === "(none)" ? "—" : short(m.name))).join("")}</div>`) +
    sec("folder", `<div class="scroll">${f.folders.map(m => item("folder", m.name, m.n, m.name || t("root"))).join("")}</div>`) +
    sec("tag", f.tags.length ? `<div class="scroll">${f.tags.map(m => item("tag", m.name, m.n)).join("")}</div>` : `<div class="hint" style="padding:0 8px">${esc(t("no_tags"))}</div>`) +
    `<div class="wsizer" title="${esc(t("resize_w"))}"></div>`;
  bindFilterSizers();
  $$("#filters h3.sec").forEach(h => h.onclick = () => {
    const k = h.dataset.sec, list = JSON.parse(localStorage.getItem("lg.closed") || "[]");
    localStorage.setItem("lg.closed", JSON.stringify(list.includes(k) ? list.filter(x => x !== k) : [...list, k]));
    renderFilters();
  });
  $("#lq").oninput = e => { S.lfq = e.target.value; const pos = e.target.selectionStart; renderFilters(); const n = $("#lq"); n.focus(); n.setSelectionRange(pos, pos); };
  $$("#filters .list-item").forEach(el => el.onclick = () => {
    const k = el.dataset.k, v = el.dataset.v;
    if (S.filters[k] === v) delete S.filters[k]; else S.filters[k] = v;
    if (S.gen) { S.back = null; go("#/images"); return; }
    renderFilters(); loadImages(true);
  });
}

function renderActive() {
  const box = $("#active"); if (!box) return;
  const label = (k, v) => k === "lora" ? (v === "(none)" ? t("no_lora") : short(v)) : k === "model" ? short(v) : k === "folder" ? (v || t("root")) : v;
  box.innerHTML = Object.entries(S.filters).map(([k, v]) =>
    `<button class="chip input" data-k="${k}"><span>${esc(t("f_" + k))}${label(k, v) ? ": " + esc(label(k, v)) : ""}</span>${icon("close", "s")}</button>`).join("");
  $$("#active .chip").forEach(c => c.onclick = () => { delete S.filters[c.dataset.k]; renderFilters(); loadImages(true); });
}

let loadSeq = 0;
async function loadImages(reset, limit = 120) {
  if (!$("#grid")) return;
  const seq = reset ? ++loadSeq : loadSeq;
  if (reset) { S.offset = 0; S.items = []; $("#grid").innerHTML = ""; if (S.sel) { S.sel.clear(); S.lastSel = null; } }
  const r = await api("api/images?" + imagesParams({ offset: S.offset, limit: Math.min(500, Math.max(120, limit)) }));
  if (seq !== loadSeq || !$("#grid")) return;  // a newer search started, or the user left this view
  if (r.error) return snack(errText(r));
  S.total = r.total; const start = S.items.length; S.items.push(...r.items); S.offset += r.items.length;
  const frag = document.createDocumentFragment();
  r.items.forEach((it, i) => {
    const d = document.createElement("div"); d.className = "card" + (S.sel && S.sel.has(it.id) ? " selected" : ""); d.dataset.id = it.id;
    const lo = it.loras.filter(l => !ACCEL.test(l[0])).map(l => short(l[0])).join(", ");
    d.innerHTML = `<img loading="lazy" src="thumb/${it.id}" alt=""><span class="check">${icon("check")}</span>${it.favorite ? `<span class="fav">${icon("star")}</span>` : ""}
      ${it.variants > 1 && !S.gen ? `<button class="variants" title="${esc(t("see_variants", { n: it.variants }))}">${esc(t("variants", { n: it.variants }))}</button>` : ""}
      <div class="meta" title="${esc(it.path)}">${esc(lo || short(it.model) || it.filename)}</div>`;
    d.onclick = cardClick(start + i);
    frag.appendChild(d);
  });
  $("#grid").appendChild(frag);
  if (!S.total) $("#grid").innerHTML = `<div class="empty">${esc(t("nothing"))}</div>`;
  $("#count").textContent = S.gen ? t("n_variants", { n: S.total }) : t("n_images", { n: S.total });
  $("#more").style.display = S.offset < S.total ? "" : "none";
  renderActive();
  updateSel();
}

// ------------------------------------------------------------------ image viewer
async function openViewer(list, idx) {
  if (idx < 0 || idx >= list.length) return;
  if (list === S.items && idx >= S.items.length - 3 && S.offset < S.total && route().view === "images") loadImages(false);
  S.list = list; S.cur = idx;
  const it = list[idx];
  const d = await api("api/image/" + it.id);
  if (d.error) return snack(errText(d));
  const v = $("#viewer");
  const settings = [["model", short(d.model)], ["seed", d.seed], ["steps", d.steps], ["cfg", d.cfg], ["sampler", d.sampler],
    ["scheduler", d.scheduler], ["denoise", d.denoise], ["shift", d.shift], [t("size"), `${d.width}×${d.height}`],
    [t("created"), fmtTime(d.mtime)], [t("source"), d.source]].filter(x => x[1] !== null && x[1] !== undefined && x[1] !== "");
  const cfgInfo = S.cfg || (S.cfg = await api("api/config"));
  v.innerHTML = `<div class="viewer">
    <div class="stage" id="stage">
      <button class="nav prev" id="prev">${icon("left")}</button>
      <img src="img/${d.id}" id="big" alt="">
      <button class="nav next" id="next">${icon("right")}</button>
    </div>
    <aside class="sheet">
      <div class="head"><h2>${esc(d.path)}</h2><button class="icon-btn" id="vclose">${icon("close")}</button></div>
      <div class="row">
        <span class="stars" id="stars">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}" class="${d.rating >= n ? "on" : ""}" title="${esc(t("rating"))} ${n}">${icon("star")}</button>`).join("")}</span>
        <button class="btn ${d.favorite ? "tonal" : "outlined"} s" id="favbtn">${icon("star")}${esc(d.favorite ? t("unfavorite") : t("favorite"))}</button>
        <span style="flex:1"></span>
        ${d.trashed ? `<button class="btn tonal s" id="restorebtn">${icon("restore")}${esc(t("restore"))}</button>`
                    : `<button class="btn outlined s danger" id="delbtn" title="${esc(t("del_key"))}">${icon("delete")}${esc(t("delete"))}</button>`}
      </div>
      ${d.variants > 1 ? `<div class="row" style="margin-top:12px"><button class="btn tonal s" id="seevar">${icon("layers")}${esc(t("see_variants", { n: d.variants }))}</button></div>` : ""}
      <h4>${esc(t("prompt"))}<button class="btn text s" data-copy="positive">${icon("copy")}${esc(t("copy"))}</button></h4>
      <div class="prompt">${esc(d.positive)}</div>
      <h4>${esc(t("negative"))}<button class="btn text s" data-copy="negative">${icon("copy")}${esc(t("copy"))}</button></h4>
      <div class="prompt">${esc(d.negative)}</div>
      <h4>LoRA</h4>
      ${d.loras.length ? d.loras.map(l => `<div class="lora-row" data-lora="${esc(l.name)}"><span>${esc(short(l.name))}</span>
          <span class="n">${l.strength_model ?? "-"} / ${l.strength_clip ?? "-"}</span>${icon("right", "s")}</div>`).join("") : `<div class="hint">—</div>`}
      <h4>${esc(t("settings"))}</h4>
      <div class="kv">${settings.map(([k, val]) => `<div>${esc(k)}</div><div>${esc(val)}</div>`).join("")}</div>
      <h4>${esc(t("workflow"))}</h4>
      <div class="row">
        ${(d.has_workflow || d.has_prompt) ? `<button class="btn filled s" id="sendbtn">${icon("download")}${esc(t("send_comfy"))}</button>
          <a class="btn text s" href="api/workflow/${d.id}" download>${esc(t("wf_json"))}</a>` : ""}
        ${d.has_prompt ? `<a class="btn text s" href="api/prompt/${d.id}">${esc(t("api_json"))}</a>` : ""}
        ${d.has_params ? `<a class="btn text s" href="api/params/${d.id}">${esc(t("params_txt"))}</a>` : ""}
        <a class="btn text s" href="img/${d.id}" download>${esc(t("image_file"))}</a>
      </div>
      <p class="hint">${esc(d.workflow_converted ? t("converted_note") : t("drag_note"))} ${esc(t("send_note", { dir: cfgInfo.send_subdir || "gallery" }))}</p>
      ${d.has_prompt ? `<h4>${esc(t("regen"))}<button class="btn tonal s" id="regenopen">${esc(t("open"))}</button></h4><div id="regen"></div>` : ""}
      <h4>${esc(t("tags"))}</h4>
      <div class="field"><input id="tags" value="${esc(d.tags.join(", "))}"></div>
      <h4>${esc(t("memo"))}</h4>
      <div class="field"><textarea id="notes" rows="4">${esc(d.notes)}</textarea></div>
      <p class="hint">${esc(t("keys"))} · ${esc(t("del_key"))}</p>
    </aside></div>`;
  v.classList.add("on");
  const save = async body => { const r = await api("api/image/" + d.id, body); if (r.error) snack(errText(r)); else snack(t("save") + " ✓"); return r; };
  $("#vclose").onclick = closeViewer;
  $("#stage").onclick = e => { if (e.target.id === "stage") closeViewer(); };
  $("#big").onclick = () => window.open("img/" + d.id, "_blank", "noopener");
  $("#prev").onclick = () => openViewer(S.list, S.cur - 1);
  $("#next").onclick = () => openViewer(S.list, S.cur + 1);
  $$("[data-copy]", v).forEach(b => b.onclick = () => copy(d[b.dataset.copy]));
  $$("[data-lora]", v).forEach(b => b.onclick = () => { closeViewer(); go("#/lora/" + encodeURIComponent(b.dataset.lora)); });
  $$("#stars button").forEach(b => b.onclick = async () => {
    const n = +b.dataset.n === d.rating ? 0 : +b.dataset.n; await save({ rating: n }); it.rating = n; openViewer(S.list, S.cur);
  });
  $("#favbtn").onclick = async () => { await save({ favorite: !d.favorite }); it.favorite = d.favorite ? 0 : 1; openViewer(S.list, S.cur); };
  $("#tags").onchange = async e => { await save({ tags: e.target.value.split(",") }); S.facets = null; };
  $("#notes").onchange = e => save({ notes: e.target.value });
  const db = $("#delbtn"); if (db) db.onclick = () => deleteCurrent();
  const rb = $("#restorebtn");
  if (rb) rb.onclick = async () => {
    const r = await api("api/restore", { ids: [d.id] });
    if (r.error || !r.restored.length) return snack(r.error ? errText(r) : t("restore_failed"), 5000);
    snack(t("restored")); dropFromList(d.id);
  };
  const sv = $("#seevar");
  if (sv) sv.onclick = () => { const key = d.gen_key; closeViewer(); openVariants(key); };
  const sb = $("#sendbtn");
  if (sb) sb.onclick = async () => {
    sb.disabled = true;
    const r = await api("api/send/" + d.id, { name: d.filename.replace(/\.[^.]+$/, "") });
    sb.disabled = false;
    snack(r.error ? errText(r) : t(r.existed ? "sent_existed" : "sent", { p: r.path }), 6000);
  };
  const ro = $("#regenopen");
  if (ro) ro.onclick = () => openRegen(d);
}
function cardClick(k) {
  return e => {
    if (e.target.closest(".variants") && !S.selMode) { openVariants(S.items[k].gen_key); return; }
    if (S.selMode || e.ctrlKey || e.metaKey || e.shiftKey) { toggleSel(k, e.shiftKey); return; }
    openViewer(S.items, k);
  };
}

// ---- multi-select
function setSelMode(on) {
  S.selMode = on;
  if (!on) { S.sel.clear(); S.lastSel = null; }
  updateSel();
}
function toggleSel(k, range) {
  if (!S.selMode) S.selMode = true;
  const id = S.items[k].id;
  if (range && S.lastSel !== null) {
    const [a, b] = [Math.min(S.lastSel, k), Math.max(S.lastSel, k)];
    for (let i = a; i <= b; i++) S.sel.add(S.items[i].id);
  } else if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id);
  S.lastSel = k;
  updateSel();
}
function updateSel() {
  const grid = $("#grid"), bar = $("#selbar"); if (!grid || !bar) return;
  grid.classList.toggle("selmode", S.selMode);
  $("#selbtn")?.classList.toggle("on", S.selMode);
  $$("#grid .card").forEach(c => c.classList.toggle("selected", S.sel.has(+c.dataset.id)));
  bar.hidden = !S.selMode;
  if (!S.selMode) { bar.innerHTML = ""; return; }
  bar.innerHTML = `<span class="n">${esc(t("n_selected", { n: S.sel.size }))}</span>
    <button class="btn text s" id="sel-all">${esc(t("select_all"))}</button>
    <button class="btn text s" id="sel-clear">${esc(t("clear_sel"))}</button>
    <span class="hint">${esc(t("sel_hint"))}</span>
    <span style="flex:1"></span>
    <button class="btn filled s danger-fill" id="sel-del" ${S.sel.size ? "" : "disabled"}>${icon("delete")}${esc(t("delete"))}</button>
    <button class="icon-btn" id="sel-close" title="Esc">${icon("close")}</button>`;
  $("#sel-all").onclick = () => { S.items.forEach(it => S.sel.add(it.id)); updateSel(); };
  $("#sel-clear").onclick = () => { S.sel.clear(); S.lastSel = null; updateSel(); };
  $("#sel-del").onclick = deleteSelected;
  $("#sel-close").onclick = () => setSelMode(false);
}

// ---- a small Material dialog that returns true / false (Enter confirms, Esc cancels)
function confirmDialog(text, okLabel, dontAskKey) {
  return new Promise(resolve => {
    const dlg = $("#dialog");
    dlg.innerHTML = `<div class="dialog" style="width:min(440px,calc(100vw - 32px))"><p style="margin:0;font-size:15px;line-height:1.6">${esc(text)}</p>
      ${dontAskKey ? `<label class="switch"><input type="checkbox" id="cf-dont">${esc(t("dont_ask"))}</label>` : ""}
      <div class="actions"><button class="btn text" id="cf-no">${esc(t("cancel"))}</button>
        <button class="btn filled danger-fill" id="cf-yes">${icon("delete")}${esc(okLabel)}</button></div></div>`;
    dlg.classList.add("on");
    const done = ok => {
      if (ok && dontAskKey && $("#cf-dont")?.checked) localStorage.setItem(dontAskKey, "1");
      document.removeEventListener("keydown", onKey, true);
      dlg.classList.remove("on"); dlg.innerHTML = ""; resolve(ok);
    };
    const onKey = e => {
      if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); done(false); }
      if (e.key === "Enter") { e.stopPropagation(); e.preventDefault(); done(true); }
    };
    document.addEventListener("keydown", onKey, true);
    $("#cf-no").onclick = () => done(false);
    $("#cf-yes").onclick = () => done(true);
    dlg.onclick = e => { if (e.target === dlg) done(false); };
    $("#cf-yes").focus();
  });
}

async function deleteIds(ids) {
  const r = await api("api/delete", { ids });
  if (r.error) { snack(errText(r)); return null; }
  if (r.failed && r.failed.length) snack(t("del_failed", { n: r.failed.length }), 5000);
  else snack(t("del_done", { n: r.deleted.length }));
  S.facets = null; S.loras = null;
  return r.deleted;
}

async function deleteSelected() {
  const ids = [...S.sel]; if (!ids.length) return;
  if (!await confirmDialog(ids.length === 1 ? t("del_one") : t("del_many", { n: ids.length }), t("delete"))) return;
  const done = await deleteIds(ids); if (!done) return;
  const top = $("#content").scrollTop, n = S.items.length;
  setSelMode(false);
  await loadImages(true, n);  // reload: in grouped view another image of the group may take the deleted one's place
  if ($("#content")) $("#content").scrollTop = top;
}

function removeFromGrid(ids) {
  const gone = new Set(ids);
  for (let i = S.items.length - 1; i >= 0; i--) if (gone.has(S.items[i].id)) S.items.splice(i, 1);  // in place: the viewer holds this array
  $$("#grid .card").forEach(c => { if (gone.has(+c.dataset.id)) c.remove(); });
  $$("#grid .card").forEach((c, k) => c.onclick = cardClick(k));
  S.total = Math.max(0, S.total - ids.length); S.offset = Math.max(0, S.offset - ids.length);
  if ($("#count")) $("#count").textContent = S.gen ? t("n_variants", { n: S.total }) : t("n_images", { n: S.total });
}

function dropFromList(id) {
  // remove the image from the open list (and the grid), then show the next one
  const list = S.list, i = list.findIndex(x => x.id === id);
  if (list === S.items) removeFromGrid([id]); else if (i >= 0) list.splice(i, 1);
  S.facets = null; S.loras = null;
  if (!list.length) closeViewer(); else openViewer(list, Math.min(Math.max(i, 0), list.length - 1));
}

async function deleteCurrent() {
  const it = S.list[S.cur]; if (!it) return;
  if (!localStorage.getItem("lg.noconfirm") && !await confirmDialog(t("del_one"), t("delete"), "lg.noconfirm")) return;
  const done = await deleteIds([it.id]);
  if (done && done.includes(it.id)) dropFromList(it.id);
}

function closeViewer() { $("#viewer").classList.remove("on"); $("#viewer").innerHTML = ""; S.cur = -1; }
document.addEventListener("keydown", e => {
  if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
  if (S.cur < 0 && S.selMode) {
    if (e.key === "Escape") setSelMode(false);
    if (e.key === "Delete") deleteSelected();
    return;
  }
  if (S.cur < 0) return;
  if (e.key === "Escape") closeViewer();
  if (e.key === "ArrowLeft") openViewer(S.list, S.cur - 1);
  if (e.key === "ArrowRight") openViewer(S.list, S.cur + 1);
  if (e.key === "Delete" && $("#delbtn")) deleteCurrent();
});

async function openRegen(d) {
  const box = $("#regen"); box.innerHTML = `<div class="progress"></div>`;
  const e = await api("api/editable/" + d.id);
  if (e.error || !e.ok) { box.innerHTML = `<p class="hint">${esc(e.error ? errText(e) : t("regen_unavailable"))}</p>`; return; }
  box.innerHTML = `
    ${e.positive !== null ? `<div class="field"><label>${esc(t("prompt"))}</label><textarea id="rg-pos" rows="6">${esc(e.positive)}</textarea></div>` : `<p class="hint">${esc(t("prompt_locked"))}</p>`}
    ${e.negative !== null ? `<div class="field" style="margin-top:8px"><label>${esc(t("negative"))}</label><textarea id="rg-neg" rows="3">${esc(e.negative)}</textarea></div>` : ""}
    <div class="grid2" style="margin-top:12px">
      <div class="field"><label>${esc(t("seed"))} (${esc(t("seed_hint"))})</label>
        <div class="row" style="flex-wrap:nowrap"><input id="rg-seed" value="${e.seed ?? ""}"><button class="icon-btn" id="rg-rand" title="random">${icon("shuffle")}</button></div></div>
      <div class="field"><label>${esc(t("steps"))}</label><input id="rg-steps" type="number" min="1" value="${e.steps ?? ""}"></div>
      <div class="field"><label>${esc(t("cfg"))}</label><input id="rg-cfg" type="number" step="0.1" value="${e.cfg ?? ""}"></div>
      <div class="field"><label>${esc(t("count"))} (${esc(t("count_hint"))})</label><input id="rg-n" type="number" min="1" max="8" value="1"></div>
    </div>
    ${e.loras.length ? `<div class="field" style="margin-top:12px"><label>${esc(t("lora_strength"))}</label></div>` + e.loras.map(l => `
      <div class="row" style="flex-wrap:nowrap;margin:4px 0"><span style="flex:1;word-break:break-all;font-size:13px">${esc(short(l.name))}</span>
      <div class="field" style="width:96px"><input type="number" step="0.05" data-lname="${esc(l.name)}" value="${l.strength ?? 1}"></div></div>`).join("") : ""}
    <div class="row" style="margin-top:12px"><button class="btn filled" id="rg-go">${icon("play")}${esc(t("generate"))}</button></div>
    <div id="rg-prog" style="margin-top:10px"></div><p class="hint" id="rg-status"></p><div class="samples" id="rg-out"></div>`;
  $("#rg-rand").onclick = () => { $("#rg-seed").value = Math.floor(Math.random() * 2 ** 48); };
  $("#rg-go").onclick = async () => {
    const loras = {}; $$("[data-lname]", box).forEach(i => loras[i.dataset.lname] = parseFloat(i.value));
    const n = Math.max(1, Math.min(8, +$("#rg-n").value || 1));
    const seed0 = $("#rg-seed").value.trim();
    const st = $("#rg-status"); $("#rg-go").disabled = true;
    const jobs = [];
    for (let i = 0; i < n; i++) {
      const body = { positive: $("#rg-pos") ? $("#rg-pos").value : null, negative: $("#rg-neg") ? $("#rg-neg").value : null,
        seed: seed0 === "" ? null : (BigInt(seed0) + BigInt(i)).toString(), steps: $("#rg-steps").value, cfg: $("#rg-cfg").value, loras };
      const r = await api("api/regen/" + d.id, body);
      if (r.error) { st.textContent = errText(r); $("#rg-go").disabled = false; return; }
      jobs.push(r);
    }
    $("#rg-prog").innerHTML = `<div class="progress"></div>`;
    st.textContent = t("queued", { n: jobs.length, s: jobs.map(j => j.seed).join(", ") });
    const pending = new Set(jobs.map(j => j.prompt_id)), done = [], t0 = Date.now();
    const timer = setInterval(async () => {
      for (const pid of [...pending]) {
        const s = await api("api/job/" + pid);
        if (s.error || s.state === "error") { pending.delete(pid); st.textContent = s.error ? errText(s) : t("err_comfy_error", { d: s.message }); }
        else if (s.state === "done") {
          pending.delete(pid); done.push(...s.ids);
          s.ids.forEach(id => { const im = document.createElement("img"); im.src = "thumb/" + id; im.onclick = () => window.open("img/" + id, "_blank", "noopener"); $("#rg-out")?.appendChild(im); });
        }
      }
      const secs = Math.round((Date.now() - t0) / 1000);
      if (!pending.size) {
        clearInterval(timer); if ($("#rg-go")) $("#rg-go").disabled = false; if ($("#rg-prog")) $("#rg-prog").innerHTML = "";
        if (done.length) st.textContent = t("done_gen", { n: done.length, t: secs });
        S.facets = null; S.loras = null;
      } else if ($("#rg-status")) st.textContent = t("generating", { n: pending.size, t: secs });
    }, 2500);
  };
}

// ------------------------------------------------------------------ LoRAs
async function viewLoras() {
  const L = S.lf;
  $("#topbar").innerHTML = `<h1>${esc(t("loras"))}</h1>
    <label class="search">${icon("search")}<input id="lsearch" placeholder="${esc(t("filter_loras"))}" value="${esc(L.q)}"></label>`;
  $("#content").innerHTML = `<div class="view">
    <div class="toolbar">
      <span class="chips">${["all", "installed", "used", "documented", "undocumented"].map(s =>
        `<button class="chip ${L.show === s ? "on" : ""}" data-show="${s}"><span>${esc(t(s))}</span></button>`).join("")}</span>
      <span style="flex:1"></span>
      <label class="switch"><input type="checkbox" id="accel" ${L.hideAccel ? "checked" : ""}>${esc(t("hide_accel"))}</label>
      <select class="sel" id="lsort">${["count", "last", "name"].map(s => `<option value="${s}" ${L.sort === s ? "selected" : ""}>${esc(t("by_" + s))}</option>`).join("")}</select>
    </div>
    <div class="lgrid" id="lgrid"><div class="progress"></div></div></div>`;
  $$("[data-show]").forEach(b => b.onclick = () => { L.show = b.dataset.show; viewLoras(); });
  $("#accel").onchange = e => { L.hideAccel = e.target.checked; drawLoras(); };
  $("#lsort").onchange = e => { L.sort = e.target.value; drawLoras(); };
  $("#lsearch").oninput = e => { L.q = e.target.value; drawLoras(); };
  if (!S.loras) S.loras = await api("api/loras");
  drawLoras();
}

function drawLoras() {
  const L = S.lf; if (!$("#lgrid")) return;
  if (S.loras.error) { $("#lgrid").innerHTML = `<div class="empty">${esc(errText(S.loras))}</div>`; return; }
  let rows = S.loras.filter(l => {
    if (L.hideAccel && ACCEL.test(l.name)) return false;
    if (L.q && !(l.name + " " + (l.title || "")).toLowerCase().includes(L.q.toLowerCase())) return false;
    return { all: true, installed: l.installed, used: l.n > 0, documented: l.documented, undocumented: !l.documented }[L.show];
  });
  rows.sort((a, b) => L.sort === "name" ? a.name.localeCompare(b.name) : L.sort === "last" ? (b.last || 0) - (a.last || 0) : b.n - a.n || a.name.localeCompare(b.name));
  $("#lgrid").innerHTML = rows.length ? rows.map(l => `<div class="lcard" data-name="${esc(l.name)}">
      <div class="cover">${l.cover ? `<img loading="lazy" src="thumb/${l.cover}" alt="">` : icon("layers")}</div>
      <div class="body"><div class="name">${esc(l.title || short(l.name))}</div>
        ${l.title ? `<div class="sub">${esc(l.name)}</div>` : ""}
        <div class="sub">${esc(t("n_used", { n: l.n }))}${l.last ? " · " + esc(t("last_used", { d: fmtDate(l.last) })) : ""}</div>
        <div class="badges">${l.documented ? `<span class="badge ok">${esc(t("has_notes"))}</span>` : ""}
          ${!l.installed ? `<span class="badge warn">${esc(t("not_installed"))}</span>` : ""}
          ${l.trigger ? `<span class="badge">${esc(l.trigger)}</span>` : ""}${l.category ? `<span class="badge">${esc(l.category)}</span>` : ""}</div>
      </div></div>`).join("") : `<div class="empty">${esc(t("nothing"))}</div>`;
  $$(".lcard").forEach(c => c.onclick = () => go("#/lora/" + encodeURIComponent(c.dataset.name)));
}

async function viewLora(name, editing = false) {
  $("#topbar").innerHTML = `<button class="icon-btn" id="lback" title="${esc(t("back"))}">${icon("back")}</button><h1>${esc(t("loras"))}</h1>`;
  $("#lback").onclick = () => history.length > 1 ? history.back() : go("#/loras");
  $("#content").innerHTML = `<div class="view"><div class="progress"></div></div>`;
  const d = await api("api/lora/" + encodeURIComponent(name));
  if (d.error) { $("#content").innerHTML = `<div class="empty">${esc(errText(d))}</div>`; return; }
  const doc = d.doc || {}, f = d.file, u = d.usage;
  const maxS = Math.max(1, ...u.strengths.map(s => s.n));
  const fileTrig = [...(f?.trigger_phrase ? [f.trigger_phrase] : []), ...(f?.trigger_candidates || [])];
  const range = [doc.strength_min, doc.strength_default, doc.strength_max];
  const howto = editing ? `
      <div class="grid2">
        <div class="field"><label>${esc(t("title"))}</label><input id="e-title" value="${esc(doc.title || "")}"></div>
        <div class="field"><label>${esc(t("trigger"))}</label><input id="e-trigger" value="${esc(doc.trigger || (d.triggers_file || []).join(", ") || fileTrig[0] || "")}"></div>
        <div class="field"><label>${esc(t("category"))}</label><input id="e-category" list="cats" value="${esc(doc.category || "")}">
          <datalist id="cats"><option value="style"><option value="character"><option value="concept"><option value="body"><option value="detail"><option value="speed-up"></datalist></div>
        <div class="field"><label>${esc(t("base_model"))}</label><input id="e-base_model" value="${esc(doc.base_model || f?.base_model || "")}"></div>
        <div class="field"><label>${esc(t("strength"))} ${esc(t("s_min"))}</label><input id="e-strength_min" type="number" step="0.05" value="${doc.strength_min ?? ""}"></div>
        <div class="field"><label>${esc(t("strength"))} ${esc(t("s_default"))}</label><input id="e-strength_default" type="number" step="0.05" value="${doc.strength_default ?? ""}"></div>
        <div class="field"><label>${esc(t("strength"))} ${esc(t("s_max"))}</label><input id="e-strength_max" type="number" step="0.05" value="${doc.strength_max ?? ""}"></div>
        <div class="field"><label>${esc(t("clip"))}</label><input id="e-clip_strength" type="number" step="0.05" value="${doc.clip_strength ?? ""}"></div>
      </div>
      <div class="field" style="margin-top:12px"><label>${esc(t("source_url"))}</label><input id="e-source_url" value="${esc(doc.source_url || "")}"></div>
      <div class="field" style="margin-top:12px"><label>${esc(t("notes"))}</label><textarea id="e-notes" rows="16">${esc(doc.notes || "")}</textarea></div>
      <p class="hint" id="e-where"></p>
      <div class="row" style="margin-top:12px;justify-content:flex-end">
        <button class="btn text" id="e-cancel">${esc(t("cancel"))}</button><button class="btn filled" id="e-save">${esc(t("save"))}</button></div>`
    : `${(doc.trigger || d.triggers_file || range.some(v => v != null) || doc.base_model || doc.category || doc.source_url) ? `<div class="kv" style="margin-bottom:12px">
        ${doc.trigger || d.triggers_file ? `<div>${esc(t("trigger"))}</div><div><code>${esc(doc.trigger || d.triggers_file.join(", "))}</code>
          <button class="btn text s" data-copytext="${esc(doc.trigger || d.triggers_file.join(", "))}">${esc(t("copy"))}</button></div>` : ""}
        ${range.some(v => v != null) ? `<div>${esc(t("strength"))}</div><div>${range.map(v => v ?? "–").join(" / ")} <span class="hint">(${esc(t("s_min"))} / ${esc(t("s_default"))} / ${esc(t("s_max"))})</span>${doc.clip_strength != null ? ` · CLIP ${doc.clip_strength}` : ""}</div>` : ""}
        ${doc.base_model ? `<div>${esc(t("base_model"))}</div><div>${esc(doc.base_model)}</div>` : ""}
        ${doc.category ? `<div>${esc(t("category"))}</div><div>${esc(doc.category)}</div>` : ""}
        ${doc.source_url ? `<div>${esc(t("source_url"))}</div><div>${/^https?:\/\//.test(doc.source_url) ? `<a href="${esc(doc.source_url)}" target="_blank" rel="noopener noreferrer">${esc(doc.source_url)}</a>` : esc(doc.source_url)}</div>` : ""}
      </div>` : ""}
      ${doc.notes ? `<div class="md">${md(doc.notes)}</div>` : `<p class="hint">${esc(t("no_notes"))}</p>`}`;
  $("#content").innerHTML = `<div class="view">
    <div class="lhead"><h2>${esc(doc.title || short(d.name))}<div class="hint" style="font-size:13px">${esc(d.name)}</div></h2>
      <div class="row">
        <button class="btn tonal" id="l-images">${icon("image")}${esc(t("view_images"))}</button>
        ${editing ? "" : `<button class="btn filled" id="l-edit">${icon("edit")}${esc(t("edit"))}</button>`}
      </div></div>
    <div class="cols">
      <div>
        <section class="panel"><h3>${icon("book")}${esc(t("howto_notes"))}</h3>${howto}</section>
        <section class="panel"><h3>${icon("image")}${esc(t("samples"))}</h3>
          ${d.samples.length ? `<div class="samples">${d.samples.map((id, i) => `<img loading="lazy" src="thumb/${id}" data-i="${i}" alt="">`).join("")}</div>` : `<p class="hint">—</p>`}</section>
      </div>
      <div>
        <section class="panel"><h3>${esc(t("usage"))} <span class="hint">${esc(t("used_n", { n: u.images }))}</span></h3>
          ${u.strengths.length ? `<div class="hint" style="margin-bottom:6px">${esc(t("strengths_used"))}</div><div class="bars">${u.strengths.map(s => `
            <div class="bar"><span>${s.s ?? "–"}</span><span class="track"><span class="fill" style="width:${(s.n / maxS * 100).toFixed(1)}%;display:block"></span></span><span class="hint">${s.n}</span></div>`).join("")}</div>` : ""}
          ${u.together.length ? `<div class="hint" style="margin:12px 0 4px">${esc(t("used_with"))}</div>${u.together.map(x => `<div class="lora-row" data-lora="${esc(x.name)}"><span>${esc(short(x.name))}</span><span class="n">${x.n}</span></div>`).join("")}` : ""}
          ${u.models.length ? `<div class="hint" style="margin:12px 0 4px">${esc(t("models_used"))}</div><div class="chips">${u.models.map(m => `<span class="chip"><span>${esc(short(m.name) || "—")}</span><span class="n">${m.n}</span></span>`).join("")}</div>` : ""}
        </section>
        <section class="panel"><h3>${esc(t("file_info"))}</h3>
          ${f ? `<div class="kv">
            ${f.title ? `<div>${esc(t("title"))}</div><div>${esc(f.title)}</div>` : ""}
            ${f.base_model ? `<div>${esc(t("base_model"))}</div><div>${esc(f.base_model)}</div>` : ""}
            ${f.trained_on ? `<div>${esc(t("trained_on"))}</div><div style="font-size:12px">${esc(f.trained_on)}</div>` : ""}
            ${f.format ? `<div>${esc(t("format"))}</div><div>${esc(f.format)}${f.rank ? ` · ${esc(t("rank"))} ${esc(f.rank)} / ${esc(f.alpha ?? "–")}` : ""}</div>` : ""}
            ${f.images ? `<div>${esc(t("train_images"))}</div><div>${esc(f.images)}</div>` : ""}
            ${f.steps ? `<div>${esc(t("train_steps"))}</div><div>${esc(f.steps)} / ${esc(f.epochs ?? "–")}</div>` : ""}
            ${f.resolution ? `<div>${esc(t("resolution"))}</div><div>${esc(f.resolution)}</div>` : ""}
            ${f.date ? `<div>${esc(t("date"))}</div><div>${esc(f.date)}</div>` : ""}
            <div>Size</div><div>${(f.size / 1048576).toFixed(1)} MB</div>
          </div>
          ${d.triggers_file ? `<div class="hint" style="margin:12px 0 4px">${esc(t("from_triggers_file"))}</div><div class="chips">${d.triggers_file.map(x => `<button class="chip" data-copytext="${esc(x)}"><span>${esc(x)}</span>${icon("copy", "s")}</button>`).join("")}</div>` : ""}
          ${fileTrig.length ? `<div class="hint" style="margin:12px 0 4px">${esc(t("trigger_candidates"))}</div><div class="chips">${fileTrig.map(x => `<button class="chip on" data-copytext="${esc(x)}"><span>${esc(x)}</span>${icon("copy", "s")}</button>`).join("")}</div>` : ""}
          ${f.top_tags ? `<div class="hint" style="margin:12px 0 4px">${esc(t("top_tags"))}</div><div class="chips">${f.top_tags.slice(0, 24).map(([x, n]) => `<button class="chip" data-copytext="${esc(x)}"><span>${esc(x)}</span><span class="n">${n}</span></button>`).join("")}</div>` : ""}
          ` : `<p class="hint">${esc(t("file_missing"))}</p>`}
        </section>
      </div>
    </div></div>`;
  $("#l-images").onclick = () => { S.filters = { lora: d.name }; S.facets = null; go("#/images"); };
  const ed = $("#l-edit"); if (ed) ed.onclick = () => viewLora(name, true);
  $$("[data-copytext]").forEach(b => b.onclick = () => copy(b.dataset.copytext));
  $$("[data-lora]").forEach(b => b.onclick = () => go("#/lora/" + encodeURIComponent(b.dataset.lora)));
  const sampleItems = d.samples.map(id => ({ id }));
  $$(".samples img[data-i]").forEach(im => im.onclick = () => openViewer(sampleItems, +im.dataset.i));
  if (editing) {
    (S.cfg ? Promise.resolve(S.cfg) : api("api/config")).then(c => { S.cfg = c; const w = $("#e-where"); if (w) w.textContent = t("notes_file", { d: c.docs_dir }); });
    $("#e-cancel").onclick = () => viewLora(name);
    $("#e-save").onclick = async () => {
      const body = {};
      ["title", "trigger", "category", "base_model", "strength_min", "strength_default", "strength_max", "clip_strength", "source_url", "notes"]
        .forEach(k => body[k] = $("#e-" + k).value);
      const r = await api("api/lora/" + encodeURIComponent(name), body);
      if (r.error) return snack(errText(r));
      snack(t("save") + " ✓"); S.loras = null; viewLora(name);
    };
  }
}

// ------------------------------------------------------------------ how-to page
async function viewHowto() {
  $("#topbar").innerHTML = `<h1>${esc(t("howto_title"))}</h1><span style="flex:1"></span>
    <button class="btn outlined" id="h-agent">${icon("robot")}${esc(t("agent"))}</button>
    <button class="btn outlined" id="h-import">${icon("upload")}${esc(t("import_md"))}</button>
    <a class="btn tonal" href="api/lora_docs.md?lang=${LANG}">${icon("download")}${esc(t("export_md"))}</a>`;
  $("#h-import").onclick = importDialog;
  $("#h-agent").onclick = agentDialog;
  $("#content").innerHTML = `<div class="view"><div class="progress"></div></div>`;
  const [docs, list] = await Promise.all([api("api/lora_docs"), S.loras ? S.loras : api("api/loras")]);
  S.loras = list;
  if (docs.error) { $("#content").innerHTML = `<div class="empty">${esc(errText(docs))}</div>`; return; }
  const usage = Object.fromEntries((list.error ? [] : list).map(l => [l.name, l]));
  if (!docs.length) { $("#content").innerHTML = `<div class="view"><div class="empty">${esc(t("howto_empty"))}</div></div>`; return; }
  const id = n => "doc-" + btoa(unescape(encodeURIComponent(n))).replace(/[^a-z0-9]/gi, "");
  $("#content").innerHTML = `<div class="view"><div class="howto">
    <nav class="toc">${docs.map(d => `<div class="list-item" data-to="${id(d.name)}"><span>${esc(d.title || short(d.name))}</span></div>`).join("")}</nav>
    <div>${docs.map(d => {
      const u = usage[d.name] || {};
      const range = [d.strength_min, d.strength_default, d.strength_max];
      return `<article class="doc" id="${id(d.name)}">
        <h2>${u.cover ? `<img src="thumb/${u.cover}" style="width:44px;height:44px;object-fit:cover;object-position:top;border-radius:12px" alt="">` : ""}
          <a href="#/lora/${encodeURIComponent(d.name)}">${esc(d.title || short(d.name))}</a></h2>
        <div class="facts"><span><code>${esc(d.name)}</code></span>
          ${d.trigger ? `<span>${esc(t("trigger"))}: <b>${esc(d.trigger)}</b></span>` : ""}
          ${range.some(v => v != null) ? `<span>${esc(t("strength"))}: <b>${range.map(v => v ?? "–").join(" / ")}</b></span>` : ""}
          ${d.base_model ? `<span>${esc(t("base_model"))}: <b>${esc(d.base_model)}</b></span>` : ""}
          ${d.category ? `<span>${esc(t("category"))}: <b>${esc(d.category)}</b></span>` : ""}
          ${u.n ? `<span>${esc(t("used_n", { n: u.n }))}</span>` : ""}
          ${u.installed === false ? `<span class="badge warn">${esc(t("not_installed"))}</span>` : ""}</div>
        <div class="md">${md(d.notes || "")}</div></article>`;
    }).join("")}</div></div></div>`;
  $$(".toc .list-item").forEach(el => el.onclick = () => document.getElementById(el.dataset.to)?.scrollIntoView({ behavior: "smooth" }));
}

const DOC_FORMAT = `---
lora: my_style_v1.safetensors
title: My Style v1
trigger: "@mystyle"
strength: 0.4 / 0.7 / 1.0      # min / recommended / max
clip: 0
base_model: Anima
category: style
source_url: https://...
---

Markdown notes`;

async function agentDialog() {
  const cfg = S.cfg || (S.cfg = await api("api/config"));
  const base = location.href.split("#")[0].replace(/[^/]*$/, "");
  const fmt = DOC_FORMAT.split("\n").map(l => "    " + l).join("\n");
  const text = t("agent_prompt", { dir: cfg.docs_dir, base, fmt });
  const dlg = $("#dialog");
  dlg.innerHTML = `<div class="dialog"><h2>${esc(t("agent_title"))}</h2>
    <p class="hint">${esc(t("agent_help"))}</p>
    <div class="field"><label>${esc(t("agent_folder"))}</label>
      <div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(cfg.docs_dir)}"><button class="icon-btn" id="ag-dir">${icon("copy")}</button></div></div>
    <div class="codebox">${esc(text)}</div>
    <div class="actions"><button class="btn text" id="ag-close">${esc(t("cancel"))}</button>
      <button class="btn filled" id="ag-copy">${icon("copy")}${esc(t("agent_copy"))}</button></div></div>`;
  dlg.classList.add("on");
  const close = () => { dlg.classList.remove("on"); dlg.innerHTML = ""; };
  dlg.onclick = e => { if (e.target === dlg) close(); };
  $("#ag-close").onclick = close;
  $("#ag-dir").onclick = () => copy(cfg.docs_dir);
  $("#ag-copy").onclick = () => copy(text);
}

function importDialog() {
  const dlg = $("#dialog");
  dlg.innerHTML = `<div class="dialog"><h2>${esc(t("import_md"))}</h2>
    <p class="hint">${esc(t("import_help"))}</p>
    <div class="row"><label class="btn outlined s">${icon("upload")}${esc(t("choose_file"))}<input type="file" accept=".md,.markdown,.txt" id="imp-file" hidden></label></div>
    <div class="field"><textarea id="imp-text" rows="14" placeholder="## My LoRA&#10;- file: \`my_lora.safetensors\`&#10;- trigger: \`@mylora\`"></textarea></div>
    <label class="switch"><input type="checkbox" id="imp-over">${esc(t("overwrite"))}</label>
    <div class="actions"><button class="btn text" id="imp-cancel">${esc(t("cancel"))}</button><button class="btn filled" id="imp-go">${esc(t("import_md"))}</button></div></div>`;
  dlg.classList.add("on");
  const close = () => { dlg.classList.remove("on"); dlg.innerHTML = ""; };
  dlg.onclick = e => { if (e.target === dlg) close(); };
  $("#imp-cancel").onclick = close;
  $("#imp-file").onchange = async e => { const f = e.target.files[0]; if (f) $("#imp-text").value = await f.text(); };
  $("#imp-go").onclick = async () => {
    const r = await api("api/lora_import", { markdown: $("#imp-text").value, overwrite: $("#imp-over").checked });
    if (r.error) return snack(errText(r));
    snack(t("import_done", { a: r.imported.length, b: r.skipped.length }), 5000);
    close(); S.loras = null; render();
  };
}

// ------------------------------------------------------------------ workflows
async function viewWorkflows() {
  $("#topbar").innerHTML = `<h1>${esc(t("saved_workflows"))}</h1>`;
  $("#content").innerHTML = `<div class="view"><div class="progress"></div></div>`;
  S.facets = await api("api/facets");
  const cfgInfo = S.cfg || (S.cfg = await api("api/config"));
  const wf = S.facets.workflows || [];
  $("#content").innerHTML = `<div class="view">
    <p class="hint" style="margin:0 0 12px">${esc(t("wf_here", { dir: cfgInfo.workflows_dir || "" }))}</p>
    <div class="panel" style="padding:0;overflow:hidden">
    <table class="table"><tr><th>${esc(t("workflow"))}</th><th>${esc(t("updated"))}</th><th></th></tr>
    ${wf.map(w => `<tr><td>${esc(w.path)}</td><td class="hint">${esc(fmtTime(w.mtime))}</td>
      <td style="text-align:right"><a class="btn text s" href="api/saved_workflow/${w.id}" download title="${esc(t("wf_dl_tip"))}">${icon("download")}JSON</a></td></tr>`).join("")}
    </table>${wf.length ? "" : `<div class="empty">${esc(t("nothing"))}</div>`}</div></div>`;
}

render();
