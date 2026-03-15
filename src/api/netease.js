import fs from 'fs-extra';
import path from 'path';
import qrcode from 'qrcode-terminal';
import pkg from 'NeteaseCloudMusicApi';
const { 
  login_qr_key, 
  login_qr_create, 
  login_qr_check, 
  user_playlist, 
  playlist_detail, 
  cloudsearch,
  login_status 
} = pkg;

const NETEASE_SESSION_FILE = path.join(process.cwd(), 'netease_session.json');

export class NeteaseAPI {
  constructor() {
    this.cookie = '';
  }

  // 初始化：尝试加载本地 Session
  async init() {
    return await this.loadSession();
  }

  async loadSession() {
    try {
      if (await fs.pathExists(NETEASE_SESSION_FILE)) {
        const session = await fs.readJson(NETEASE_SESSION_FILE);
        this.cookie = session.cookie;
        
        // 验证有效性
        const res = await login_status({ cookie: this.cookie });
        if (res.body.data.code === 200 && res.body.data.profile) {
            // console.log(`网易云登录有效: ${res.body.data.profile.nickname}`);
            return true;
        } else {
            console.log('网易云登录已失效');
            this.cookie = '';
            return false;
        }
      }
    } catch (error) {
      console.error('加载网易云 Session 失败:', error.message);
    }
    return false;
  }

  async saveSession(cookie) {
    try {
      await fs.writeJson(NETEASE_SESSION_FILE, { cookie, updatedAt: Date.now() });
      this.cookie = cookie;
      console.log('网易云登录状态已保存');
    } catch (error) {
      console.error('保存网易云 Session 失败:', error.message);
    }
  }

  async getCurrentUser() {
    try {
      // 即使 cookie 为空，login_status 也可能返回匿名用户信息，需要检查 profile
      const res = await login_status({ cookie: this.cookie });
      if (res.body.data.code === 200 && res.body.data.profile) {
        return res.body.data.profile;
      }
    } catch (error) {
      console.error('获取当前用户信息失败:', error.message);
    }
    return null;
  }

  async loginWithQRCode() {
    try {
      const timestamp = Date.now();
      // 1. 生成 Key
      const resKey = await login_qr_key({ timestamp });
      const key = resKey.body.data.unikey;
      
      // 2. 生成二维码
      const resQr = await login_qr_create({ key, qrimg: true, timestamp });
      
      // 在终端显示二维码
      console.log('\n请使用网易云音乐APP扫码登录:');
      qrcode.generate(resQr.body.data.qrurl, { small: true });
      
      // 3. 轮询状态
      let checkRes;
      let retries = 0;
      while (retries < 60) { // 30秒超时
        await new Promise(r => setTimeout(r, 1000)); // 每秒轮询
        checkRes = await login_qr_check({ key, timestamp: Date.now() });
        const code = checkRes.body.code;
        
        if (code === 800) {
          console.log('二维码已过期，请重试');
          return false;
        }
        if (code === 803) {
          console.log('网易云音乐登录成功!');
          await this.saveSession(checkRes.body.cookie);
          return true;
        }
        retries++;
      }
      console.log('网易云登录超时');
      return false;
    } catch (error) {
      console.error('网易云扫码登录失败:', error);
      return false;
    }
  }

  async getUserPlaylists(userId) {
    try {
      const res = await user_playlist({ uid: userId, limit: 1000, cookie: this.cookie });
      if (res.body.code === 200) {
        return res.body.playlist.map(playlist => ({
          id: playlist.id,
          name: playlist.name,
          description: playlist.description,
          trackCount: playlist.trackCount,
          playCount: playlist.playCount,
          coverImgUrl: playlist.coverImgUrl,
          creator: {
            id: playlist.creator.userId,
            name: playlist.creator.nickname
          }
        }));
      } else {
        throw new Error(`Code: ${res.body.code}`);
      }
    } catch (error) {
      console.error('获取网易云歌单失败:', error.message);
      throw error;
    }
  }

  async getPlaylistDetail(playlistId) {
    try {
      const res = await playlist_detail({ id: playlistId, cookie: this.cookie });
      if (res.body.code === 200) {
        const playlist = res.body.playlist;
        return {
          id: playlist.id,
          name: playlist.name,
          description: playlist.description,
          tracks: playlist.tracks.map(track => ({
            id: track.id,
            name: track.name,
            artists: track.ar.map(artist => ({
              id: artist.id,
              name: artist.name
            })),
            album: {
              id: track.al.id,
              name: track.al.name,
              picUrl: track.al.picUrl
            },
            duration: track.dt,
            mv: track.mv
          }))
        };
      } else {
        throw new Error(`Code: ${res.body.code}`);
      }
    } catch (error) {
      // console.error('获取歌单详情失败:', error.message);
      throw error;
    }
  }

  async searchMusic(keyword, limit = 10) {
    try {
      const res = await cloudsearch({ keywords: keyword, limit, type: 1, cookie: this.cookie });
      if (res.body.code === 200) {
        return res.body.result.songs.map(song => ({
          id: song.id,
          name: song.name,
          artists: song.ar.map(artist => ({
            id: artist.id,
            name: artist.name
          })),
          album: {
            id: song.al.id,
            name: song.al.name
          },
          duration: song.dt
        }));
      } else {
        throw new Error(`Code: ${res.body.code}`);
      }
    } catch (error) {
      console.error('搜索音乐失败:', error.message);
      throw error;
    }
  }
}
