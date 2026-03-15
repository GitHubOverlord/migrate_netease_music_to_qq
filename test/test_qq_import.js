import fs from 'fs-extra';
import path from 'path';
import { QQMusicAPI } from '../src/api/qq-music.js';

const sessionPath = path.join(process.cwd(), 'qq_music_session.json');

if (!(await fs.pathExists(sessionPath))) {
  throw new Error(`未找到 QQ 音乐登录态文件: ${sessionPath}`);
}

const session = await fs.readJson(sessionPath);
if (!session?.cookies) {
  throw new Error('QQ 音乐登录态文件缺少 cookies 字段');
}

const qq = new QQMusicAPI();
qq.setCookies(session.cookies);

const isValid = await qq.checkLoginStatus();
if (!isValid) {
  console.error('QQ 音乐登录态校验失败：将继续尝试导入接口（可能会失败）');
}

const text = process.argv.slice(2).join(' ') || '测试歌曲 - 测试歌手';
try {
  const result = await qq.importExternalPlaylist(text);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error?.message || String(error));
  process.exitCode = 1;
}
