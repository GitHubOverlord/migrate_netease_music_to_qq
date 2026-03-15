#!/usr/bin/env node

import { NeteaseAPI } from './api/netease.js';
import { QQMusicAPI } from './api/qq-music.js';
import { MigrationService } from './services/migration.js';
import { AuthService } from './services/auth.js';
import { displayWelcome, promptUserInput, displayProgress, displaySuccess, displayError } from './utils/ui.js';
import { logger } from './utils/logger.js';
import inquirer from 'inquirer';

async function main() {
  try {
    displayWelcome();
    
    // 初始化服务
    const neteaseAPI = new NeteaseAPI();
    const qqMusicAPI = new QQMusicAPI();
    const authService = new AuthService(qqMusicAPI);
    const migrationService = new MigrationService(neteaseAPI, qqMusicAPI);

    // ==========================================
    // 1. 网易云音乐登录与获取
    // ==========================================
    await neteaseAPI.init();
    
    let neteaseUserId;
    let currentUser = await neteaseAPI.getCurrentUser();

    if (currentUser) {
        neteaseUserId = currentUser.userId;
        displaySuccess(`已自动登录网易云音乐: ${currentUser.nickname} (ID: ${neteaseUserId})`);
    } else {
        const { confirmLogin } = await inquirer.prompt([{
            type: 'confirm',
            name: 'confirmLogin',
            message: '检测到未登录网易云音乐，是否扫码登录以获取您的歌单（推荐）？',
            default: true
        }]);

        if (confirmLogin) {
            const loginSuccess = await neteaseAPI.loginWithQRCode();
            if (loginSuccess) {
                displaySuccess('网易云音乐登录成功！');
                currentUser = await neteaseAPI.getCurrentUser();
                if (currentUser) {
                    neteaseUserId = currentUser.userId;
                    displaySuccess(`当前用户: ${currentUser.nickname} (ID: ${neteaseUserId})`);
                }
            } else {
                displayError('网易云登录失败');
            }
        }
    }

    if (!neteaseUserId) {
        console.log('请输入您要导出的网易云音乐用户ID (未登录状态下仅能访问公开歌单)');
        const answers = await promptUserInput();
        neteaseUserId = answers.neteaseUserId;
    }
    
    if (!neteaseUserId) {
      displayError('未提供网易云音乐用户ID');
      process.exit(1);
    }

    logger.info(`开始处理网易云音乐用户 ${neteaseUserId} 的歌单`);

    let playlists;
    displayProgress('正在获取网易云音乐用户专辑...');
    try {
        playlists = await neteaseAPI.getUserPlaylists(neteaseUserId);
    } catch (error) {
        displayError(`获取歌单失败: ${error.message}`);
        process.exit(1);
    }
    
    if (!playlists || playlists.length === 0) {
      displayError('未找到用户的专辑或歌单');
      process.exit(1);
    }
    displaySuccess(`成功获取到 ${playlists.length} 个专辑/歌单`);

    // ==========================================
    // 2. QQ音乐登录
    // ==========================================
    console.log('\n--- 准备连接 QQ 音乐 ---');
    displayProgress('正在检查QQ音乐登录状态...');
    const savedCookies = await authService.loadSession();
    let qqLoginSuccess = false;

    if (savedCookies) {
        if (await authService.validateSession(savedCookies)) {
            displaySuccess('QQ音乐自动登录成功!');
            qqLoginSuccess = true;
        } else {
            console.log('QQ音乐登录状态已失效，需要重新扫码。');
        }
    }

    if (!qqLoginSuccess) {
        displayProgress('正在获取QQ音乐登录二维码...');
        qqLoginSuccess = await authService.loginWithQRCode();
        if (!qqLoginSuccess) {
          displayError('QQ音乐登录失败，无法自动创建歌单');
          process.exit(1);
        }
        displaySuccess('QQ音乐登录成功!');
    }

    // ==========================================
    // 3. 开始迁移
    // ==========================================
    const result = await migrationService.migratePlaylists(playlists);

    if (result.failed > 0) {
      console.log('\n导出的异常报告:');
      result.failedList.forEach(item => {
        console.log(`- ${item.name}: ${item.error}`);
      });
    }

  } catch (error) {
    logger.error('程序运行出错:', error);
    displayError(`发生错误: ${error.message}`);
    process.exit(1);
  }
}

main().catch(error => {
  console.error('程序运行错误:', error);
  process.exit(1);
});
