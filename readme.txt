网易云 → QQ 音乐 歌单迁移工具（自动导入 + 导出兜底）

中文快速开始
1) 安装依赖：
   npm install
2) 运行：
   npm start
3) 按提示完成：
   - 网易云扫码登录（可选但推荐，能访问私密歌单）
   - QQ 音乐扫码登录（必须，才能提交导入任务）
   - 多选要迁移的歌单（空格选择，回车确认）

输出说明
- 程序会为每个歌单生成备份文件：exported_playlists/<歌单名>.txt
- 程序会尝试调用 QQ 音乐移动端“外部歌单导入/文字导入”接口自动提交导入任务
- 若自动导入失败，可打开 QQ 音乐 App，在“导入外部歌单/文字导入”处粘贴 txt 内容手动导入

登录态缓存
- netease_session.json（网易云）
- qq_music_session.json（QQ 音乐）
删除它们会导致下次运行重新扫码。

可选测试
node test/test_qq_import.js "天天动听"

------------------------------

NetEase → QQ Music Playlist Migrator (Auto Import + TXT Backup)

Quick Start (English)
1) Install dependencies:
   npm install
2) Run:
   npm start
3) Follow the prompts:
   - NetEase QR login (optional but recommended for private playlists)
   - QQ Music QR login (required to submit import tasks)
   - Select playlists (space to toggle, enter to confirm)

Outputs
- A TXT backup is generated per playlist: exported_playlists/<playlist>.txt
- The tool submits an “import-by-text” task to QQ Music mobile external-import endpoint
- If auto-import fails, open QQ Music app and manually import by pasting the TXT content

Cached sessions
- netease_session.json (NetEase)
- qq_music_session.json (QQ Music)
Delete them if you want to force re-login.

Optional test
node test/test_qq_import.js "天天动听"
