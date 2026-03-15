# 网易云 → QQ 音乐歌单迁移工具（自动导入版）

> 本项目是一个 Node.js 命令行工具，用于将网易云音乐的歌单歌曲列表迁移到 QQ 音乐。
> 当前实现优先走 QQ 音乐移动端的“外部歌单导入（文本导入）”接口自动提交导入任务；同时会为每个歌单生成 `.txt` 备份文件，导入失败时可手动粘贴导入。

---

## 中文

### 1. 功能概览

- 网易云音乐：支持扫码登录并缓存登录态，获取当前用户歌单与歌单详情（含私密歌单，前提是已登录）。
- QQ 音乐：支持扫码登录并缓存登录态。
- 迁移方式：
  - 为每个歌单生成一份“文本导入格式”的内容，并调用 QQ 音乐移动端导入接口提交导入任务。
  - 同时导出到 `exported_playlists/*.txt` 作为兜底（可在 QQ 音乐 App 内手动导入）。
- 交互：支持多选歌单批量处理。

### 2. 环境要求

- Node.js（建议 14+）
- 网络可访问网易云与 QQ 音乐相关域名
- 首次运行需要扫码登录（之后会自动复用本地登录态）

### 3. 安装与运行

在项目根目录执行：

```bash
npm install
npm start
```

开发模式（自动重启）：

```bash
npm run dev
```

### 4. 使用流程（你会看到的步骤）

1. 网易云音乐：
   - 若本地存在有效登录态，会直接读取并自动获取当前登录用户信息。
   - 否则会提示扫码登录；登录后会缓存到 `netease_session.json`。
2. 选择网易云用户 ID：
   - 已登录时默认使用当前账号的 `userId`。
   - 未登录或无法获取时，会提示输入用户 ID（未登录状态只能访问公开歌单）。
3. QQ 音乐：
   - 若本地存在登录态则直接复用，否则提示扫码；登录态缓存到 `qq_music_session.json`。
4. 歌单选择：
   - 通过复选框多选（空格选中/取消，回车确认）。
5. 执行迁移：
   - 拉取网易云歌单详情（歌曲名与歌手）。
   - 生成导入文本并写入 `exported_playlists/<歌单名>.txt`。
   - 调用 QQ 音乐“外部歌单导入”接口提交导入任务。

### 5. 导入文本格式

每个歌单导出的文本文件内容为：

```text
<歌单名>
歌曲1 - 歌手A 歌手B
歌曲2 - 歌手C
...
```

程序会直接把这一整段文本提交给 QQ 音乐导入接口。

### 6. 常见问题（FAQ）

#### 6.1 为什么之前会出现 `500003`？

`500003` 常见于 QQ 音乐部分 Web/PC 接口触发风控或鉴权不足。当前方案绕开“创建歌单/逐首添加”的高风控路径，改用移动端导入接口（更贴近官方导入功能）。

#### 6.2 自动导入成功了，在哪里看到结果？

QQ 音乐的导入通常表现为“导入任务/导入结果”在 App 内的导入页面或相关入口可见（不同版本位置可能略有差异）。

#### 6.3 自动导入失败怎么办？

程序仍会保留 `exported_playlists/*.txt`：
- 打开 QQ 音乐 App → “导入外部歌单/文字导入” → 复制粘贴对应 `.txt` 内容导入。

#### 6.4 登录态文件在哪里？可以删除吗？

- `netease_session.json`：网易云登录态
- `qq_music_session.json`：QQ 音乐登录态

删除后下次运行会重新要求扫码。

### 7. 本地测试（可选）

用于快速验证“导入接口”是否可用：

```bash
node test/test_qq_import.js "天天动听"
```

### 8. 免责声明

本项目仅用于个人数据迁移与学习研究。请遵守网易云音乐与 QQ 音乐的用户协议与当地法律法规；由使用者自行承担相关风险。

---

## English

### 1. Overview

- NetEase Cloud Music: QR-code login with cached session; fetch playlists and playlist tracks (including private playlists when logged-in).
- QQ Music: QR-code login with cached session.
- Migration approach:
  - Build an “import-by-text” payload per playlist and submit it to QQ Music mobile “external playlist import” endpoint.
  - Always export a `.txt` backup to `exported_playlists/*.txt` so you can manually import when needed.
- CLI interaction: multi-select playlists for batch processing.

### 2. Requirements

- Node.js (14+ recommended)
- Network access to NetEase/QQ Music domains
- QR login on first run (sessions are reused afterwards)

### 3. Install & Run

From project root:

```bash
npm install
npm start
```

Dev mode (auto-restart):

```bash
npm run dev
```

### 4. What the CLI does

1. NetEase login:
   - Reuse cached session if available; otherwise prompt QR login and save to `netease_session.json`.
2. Decide NetEase user ID:
   - Use current logged-in `userId` by default.
   - If not logged-in, you can input a user ID (public playlists only).
3. QQ Music login:
   - Reuse cached session if available; otherwise prompt QR login and save to `qq_music_session.json`.
4. Playlist selection:
   - Checkbox multi-select (space to toggle, enter to confirm).
5. Migration:
   - Fetch NetEase playlist tracks.
   - Generate import text and export to `exported_playlists/<playlist>.txt`.
   - Submit the text to QQ Music “external playlist import” API.

### 5. Text Format

Each exported file looks like:

```text
<Playlist Name>
Song 1 - Artist A Artist B
Song 2 - Artist C
...
```

The tool submits the entire text block to the import endpoint.

### 6. FAQ

#### 6.1 Why did we see `500003` before?

`500003` typically indicates risk-control or insufficient auth on some QQ Music Web/PC endpoints. This tool avoids the “create playlist + add songs one-by-one” path and relies on the mobile import endpoint instead.

#### 6.2 Where to see the imported result?

QQ Music usually shows import tasks/results inside the mobile app under the import entry (the exact UI may vary by version).

#### 6.3 What if auto-import fails?

Use the exported backups:
- Open QQ Music app → external playlist import / text import → paste the content of the corresponding `.txt`.

#### 6.4 Where are sessions stored? Can I delete them?

- `netease_session.json`: NetEase session
- `qq_music_session.json`: QQ Music session

Deleting them forces QR login on next run.

### 7. Local Test (Optional)

Quickly validate the import endpoint:

```bash
node test/test_qq_import.js "天天动听"
```

### 8. Disclaimer

This project is for personal data migration and learning purposes only. Please comply with the terms of service and local laws. You are responsible for any risks arising from usage.
