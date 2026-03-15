import { displayProgress, displaySuccess, displayError, displayWarning } from '../utils/ui.js';
import { logger } from '../utils/logger.js';
import inquirer from 'inquirer';
import fs from 'fs-extra';
import path from 'path';

export class MigrationService {
  constructor(neteaseAPI, qqMusicAPI) {
    this.neteaseAPI = neteaseAPI;
    this.qqMusicAPI = qqMusicAPI;
    this.exportDir = path.join(process.cwd(), 'exported_playlists');
  }

  async migratePlaylists(playlists) {
    let successCount = 0;
    let failedCount = 0;
    const failedList = [];

    const { selectedPlaylists } = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'selectedPlaylists',
        message: '请选择要迁移的歌单:',
        choices: playlists.map(p => ({
          name: `${p.name} (${p.trackCount}首)`,
          value: p,
          checked: true
        })),
        validate: (input) => {
          if (input.length === 0) return '请至少选择一个歌单';
          return true;
        }
      }
    ]);

    console.log(`\n开始处理 ${selectedPlaylists.length} 个歌单...\n`);
    await fs.ensureDir(this.exportDir);

    for (let i = 0; i < selectedPlaylists.length; i++) {
      const playlist = selectedPlaylists[i];
      try {
        console.log(`\n>>> 正在处理 [${i + 1}/${selectedPlaylists.length}]: ${playlist.name}`);

        // 1. 获取网易云歌单详情
        let tracks = [];
        try {
            displayProgress('正在获取网易云歌单详情...');
            const playlistDetail = await this.neteaseAPI.getPlaylistDetail(playlist.id);
            tracks = playlistDetail.tracks;
        } catch (error) {
            logger.warn(`获取网易云歌单 "${playlist.name}" 详情失败: ${error.message}`);
            displayWarning(`无法获取歌单详情，可能是私密歌单且未登录`);
            failedCount++;
            failedList.push({ name: playlist.name, error: `获取详情失败: ${error.message}` });
            continue;
        }
        
        if (!tracks || tracks.length === 0) {
          displayWarning(`歌单为空`);
          continue;
        }

        // 2. 导出文本（同时用于自动导入与兜底）
        const songLines = tracks.map(track => {
            const artistNames = track.artists.map(a => a.name).join(' ');
            return `${track.name} - ${artistNames}`;
        });

        const safePlaylistName = playlist.name.replace(/[\\/:*?"<>|]/g, '_');
        const filePath = path.join(this.exportDir, `${safePlaylistName}.txt`);

        const exportText = [playlist.name, ...songLines].join('\n');
        await fs.writeFile(filePath, exportText, 'utf8');

        // 3. 调用移动端“外部歌单导入”接口
        try {
          displayProgress('正在调用 QQ 音乐外部导入接口...');
          const importResult = await this.qqMusicAPI.importExternalPlaylist(exportText);
          logger.info(`外部导入接口返回: ${JSON.stringify(importResult)}`);
          displaySuccess(`已提交导入任务: ${playlist.name}`);
          successCount++;
        } catch (error) {
          logger.error(`导入歌单 "${playlist.name}" 失败`, error);
          displayError(`自动导入失败: ${error.message}`);
          displayWarning(`已导出文本文件: exported_playlists/${safePlaylistName}.txt (可手动导入)`);
          failedCount++;
          failedList.push({ name: playlist.name, error: `导入失败: ${error.message}` });
        }

        // 防止风控：如果是批量处理，且不是最后一个，则暂停
        if (i < selectedPlaylists.length - 1) {
            const delay = 3000 + Math.random() * 2000;
            displayProgress(`为了防止 QQ 音乐限流，暂停 ${Math.round(delay/1000)} 秒...`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }

      } catch (error) {
        logger.error(`处理歌单 "${playlist.name}" 过程中发生错误`, error);
        failedCount++;
        failedList.push({ name: playlist.name, error: error.message });
      }
    }

    console.log(`\n================================================`);
    console.log(`处理完成！`);
    console.log(`如果自动导入成功，您可以直接在 QQ 音乐查看导入结果/任务。`);
    console.log(`如果自动导入失败，请使用 exported_playlists 文件夹中的文本手动导入。`);
    console.log(`================================================\n`);

    return { success: successCount, failed: failedCount, failedList };
  }
}
