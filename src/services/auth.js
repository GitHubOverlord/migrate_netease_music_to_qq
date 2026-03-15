import qrcode from 'qrcode-terminal';
import fs from 'fs-extra';
import path from 'path';

const SESSION_FILE = path.join(process.cwd(), 'qq_music_session.json');

export class AuthService {
  constructor(qqMusicAPI) {
    this.qqMusicAPI = qqMusicAPI;
    this.isAuthenticated = false;
  }

  async loginWithQRCode() {
    try {
      console.log('正在获取登录二维码，请稍候...');
      const { browser, page, qrCodeContent } = await this.qqMusicAPI.initiateLogin();
      
      console.log('\n请使用手机QQ或QQ音乐APP扫描下方二维码登录:');
      qrcode.generate(qrCodeContent, { small: true });
      console.log('\n二维码已生成，请在120秒内完成扫码登录...');
      
      const loginSuccess = await this.qqMusicAPI.waitForLogin(browser, page);
      
      if (loginSuccess) {
        this.isAuthenticated = true;
        console.log('QQ音乐登录成功!');
        await this.saveSession(this.qqMusicAPI.cookies);
        return true;
      } else {
        console.log('QQ音乐登录失败或超时');
        return false;
      }
    } catch (error) {
      console.error('QQ音乐扫码登录过程出错:', error);
      return false;
    }
  }

  isLoggedIn() {
    return this.isAuthenticated;
  }

  async saveSession(cookies) {
    try {
      await fs.writeJson(SESSION_FILE, { cookies, updatedAt: Date.now() });
      console.log('QQ音乐登录状态已保存。');
    } catch (error) {
      console.error('保存登录状态失败:', error.message);
    }
  }

  async loadSession() {
    try {
      if (await fs.pathExists(SESSION_FILE)) {
        const session = await fs.readJson(SESSION_FILE);
        return session.cookies;
      }
    } catch (error) {}
    return null;
  }

  async validateSession(cookies) {
    this.qqMusicAPI.setCookies(cookies);
    const hasUin = /uin=[o0]?\d+/.test(cookies);
    const hasKey = /(qm_keyst=|qqmusic_key=|p_lskey=|p_skey=|skey=)/.test(cookies);
    const isValid = hasUin && hasKey;
    this.isAuthenticated = isValid;
    return isValid;
  }
}
