import axios from 'axios';
import puppeteer from 'puppeteer';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { zzcSign } from '@jixun/qmweb-sign';

export class QQMusicAPI {
  constructor() {
    this.baseURL = 'https://u.y.qq.com/cgi-bin/musicu.fcg';
    this.headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Referer': 'https://y.qq.com/portal/profile.html',
      'Origin': 'https://y.qq.com',
      'Content-Type': 'application/json'
    };
    this.cookies = '';
    this.g_tk = 5381;
  }

  async postSigned(payload, { url = 'https://u6.y.qq.com/cgi-bin/musics.fcg', params = {} } = {}) {
    const payloadText = JSON.stringify(payload);
    const sign = zzcSign(payloadText);
    const requestParams = { _: Date.now(), sign, ...params };
    const headers = {
      ...this.headers,
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      Origin: 'https://y.qq.com',
      Referer: 'https://y.qq.com/',
      'X-Requested-With': 'com.tencent.qqmusic'
    };
    const response = await axios.post(url, payloadText, { headers, params: requestParams, timeout: 30000 });
    return typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
  }

  setCookies(cookies) {
    this.cookies = cookies;
    this.headers.Cookie = cookies;
    
    const cookieObj = {};
    cookies.split(';').forEach(c => {
        const parts = c.trim().split('=');
        if (parts.length >= 2) {
            const key = parts[0].trim();
            const value = parts.slice(1).join('=');
            cookieObj[key] = value;
        }
    });

    const key = cookieObj.p_skey || cookieObj.skey || cookieObj.qm_keyst || '';
    this.g_tk = this.getGTK(key);
  }

  getGTK(str) {
    var hash = 5381;
    for (var i = 0, len = str.length; i < len; ++i) {
      hash += (hash << 5) + str.charCodeAt(i);
    }
    return hash & 0x7fffffff;
  }

  getUin() {
    if (!this.cookies) return 0;
    const match = this.cookies.match(/uin=[o0]?(\d+)/);
    return match ? match[1] : 0;
  }

  async checkLoginStatus() {
    if (!this.cookies) return false;
    try {
      const uin = Number(this.getUin()) || 0;
      const data = {
        comm: {
          g_tk: this.g_tk,
          uin,
          format: 'json',
          inCharset: 'utf-8',
          outCharset: 'utf-8',
          notice: 0,
          platform: 'h5',
          needNewCode: 1,
          ct: 23,
          cv: 0,
          tmeAppID: 'qqmusic'
        },
        req_0: { module: 'music.global.GetUserProfile', method: 'Get', param: {} }
      };
      const resp = await this.postSigned(data);
      return resp?.code === 0 && resp?.req_0?.code === 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * [TODO] 导入外部歌单（通过文本）
   * 等待用户提供抓包数据后实现
   * @param {string} text - 包含歌名和歌手的文本
   */
  async importExternalPlaylist(text) {
    if (!this.cookies) {
      throw new Error('QQ 音乐未登录：缺少 Cookie');
    }

    const uin = Number(this.getUin()) || 0;
    const payload = {
      comm: {
        g_tk: this.g_tk,
        uin,
        format: 'json',
        inCharset: 'utf-8',
        outCharset: 'utf-8',
        notice: 0,
        platform: 'h5',
        needNewCode: 1,
        ct: 23,
        cv: 0,
        tmeAppID: 'qqmusic'
      },
      req_0: {
        module: 'music.songListImport2.SongListImportSvr',
        method: 'SongListImport',
        param: {
          task_type: 1,
          texts: text,
          pics: [],
          urls: [],
          original_texts: text
        }
      }
    };

    const payloadText = JSON.stringify(payload);
    const sign = zzcSign(payloadText);
    const url = 'https://u6.y.qq.com/cgi-bin/musics.fcg';
    const params = {
      _webcgikey: 'SongListImport',
      _: Date.now(),
      sign
    };

    const headers = {
      ...this.headers,
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      Origin: 'https://y.qq.com',
      Referer: 'https://y.qq.com/',
      'X-Requested-With': 'com.tencent.qqmusic',
      'User-Agent': 'Mozilla/5.0 (Linux; Android 16; 2211133C Build/BP2A.250605.031.A3; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/121.0.6167.71 MQQBrowser/6.2 TBS/048463 Mobile Safari/537.36 QQJSSDK/1.3 /ANDROIDQQMUSIC/20000108 QQMusic/20.0.1.8 H5/1 NetType/WIFI'
    };

    try {
      const response = await axios.post(url, payloadText, { headers, params, timeout: 30000 });
      const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
      if (data?.code === 0) return data;
      const errCode = data?.code ?? 'unknown';
      const errMsg = data?.msg || data?.message || JSON.stringify(data);
      throw new Error(`导入外部歌单失败: ${errCode} ${errMsg}`);
    } catch (error) {
      if (error?.response?.data) {
        const raw = error.response.data;
        const msg = typeof raw === 'string' ? raw : JSON.stringify(raw);
        throw new Error(`导入外部歌单失败: HTTP ${error.response.status} ${msg}`);
      }
      throw error;
    }
  }

  async createPlaylist(name, description = '') {
    try {
      try {
          return await this.createPlaylistV2(name, description);
      } catch (e) {}

      const data = {
        comm: { g_tk: this.g_tk, ct: 24, cv: 0, format: 'json' },
        playlist: {
          method: "CreatePlaylist",
          param: { name: name, desc: description || '', privacy: 0 },
          module: "music.playlist.PlaylistServer"
        }
      };
      const response = await axios.post(this.baseURL, data, { headers: this.headers });
      
      if (response.data.code === 0 && response.data.playlist && response.data.playlist.code === 0) {
        return response.data.playlist.data;
      } else {
        const errorMsg = response.data.playlist ? (response.data.playlist.msg || response.data.playlist.code) : response.data.code;
        throw new Error(`创建歌单失败: ${errorMsg}`);
      }
    } catch (error) {
      throw error;
    }
  }

  async createPlaylistV2(name, description) {
      const url = 'https://c.y.qq.com/splcloud/fcgi-bin/create_playlist.fcg';
      const uin = this.getUin();
      const params = {
          g_tk: this.g_tk, loginUin: uin, hostUin: 0, format: 'json', inCharset: 'utf8', outCharset: 'utf-8', notice: 0, platform: 'yqq', needNewCode: 0
      };
      const data = new URLSearchParams();
      data.append('dirname', name);
      data.append('dirid', 0);
      data.append('desc', description);
      data.append('formsender', 1);
      data.append('source', 100);
      data.append('r2', 0);
      data.append('r3', 1);
      
      const response = await axios.post(url, data, { params, headers: { ...this.headers, 'Content-Type': 'application/x-www-form-urlencoded' } });
      if (response.data.code === 0) return { dirid: response.data.dirid };
      throw new Error(`Code ${response.data.code}`);
  }

  async addSongsToPlaylist(playlistId, songIds) {
    try {
      const songMidList = Array.isArray(songIds) ? songIds : [songIds];
      const data = {
        comm: { g_tk: this.g_tk, ct: 24, cv: 0, format: 'json' },
        playlist: {
          method: "AddSongToPlaylist",
          param: { dirid: Number(playlistId), song_id: songMidList.map(id => Number(id)) },
          module: "music.playlist.PlaylistServer"
        }
      };
      const response = await axios.post(this.baseURL, data, { headers: this.headers });
      if (response.data.code === 0 && response.data.playlist.code === 0) {
        return response.data.playlist.data;
      } else {
        throw new Error(`添加歌曲失败: ${response.data.playlist?.msg || response.data.code}`);
      }
    } catch (error) {
      throw error;
    }
  }

  async searchMusic(keyword, limit = 5) {
    try {
      const data = {
        comm: { g_tk: this.g_tk, ct: 24, cv: 0, format: 'json' },
        search: {
          method: "DoSearchForQQMusicDesktop",
          param: { query: keyword, num_per_page: limit, page_num: 1, search_type: 0 },
          module: "music.search.SearchServer"
        }
      };
      const response = await axios.post(this.baseURL, data, { headers: this.headers });
      if (response.data.code === 0 && response.data.search.code === 0) {
        const songs = response.data.search.data.body.song.list;
        return songs.map(song => ({
          id: song.id,
          mid: song.mid,
          name: song.name,
          artists: song.singer.map(s => ({ id: s.id, name: s.name })),
          album: { id: song.album.id, name: song.album.name }
        }));
      }
      return [];
    } catch (error) {
      return [];
    }
  }

  async initiateLogin() {
    try {
      const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'], defaultViewport: null });
      const page = await browser.newPage();
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
      let qrCodeBuffer = null;
      page.on('response', async response => {
        const url = response.url();
        if (url.includes('ptqrshow') && url.includes('appid=716027609')) {
          try { qrCodeBuffer = await response.buffer(); } catch (e) {}
        }
      });
      await page.goto('https://y.qq.com/', { waitUntil: 'networkidle2' });
      try { await page.waitForSelector('.top_login__link', { timeout: 5000 }); await page.click('.top_login__link'); } catch (e) {}
      
      let retries = 0;
      while (!qrCodeBuffer && retries < 30) {
        await new Promise(r => setTimeout(r, 500));
        retries++;
        if (retries === 6 && !qrCodeBuffer) {
             const frames = page.frames();
             for (const frame of frames) {
                 try {
                     const switchBtns = await frame.$$('a, span, div[onclick], img');
                     for (const btn of switchBtns) {
                        const text = await frame.evaluate(el => el.innerText || el.title || el.alt, btn);
                        if (text && (text.includes('QQ登录') || text === 'QQ')) {
                             await btn.click();
                             await new Promise(r => setTimeout(r, 1000));
                             if (qrCodeBuffer) break;
                        }
                     }
                 } catch(e) {}
                 if (qrCodeBuffer) break;
             }
        }
      }
      if (!qrCodeBuffer) throw new Error('未捕获到二维码请求');
      const png = PNG.sync.read(qrCodeBuffer);
      const code = jsQR(png.data, png.width, png.height);
      if (code) return { browser, page, qrCodeContent: code.data };
      throw new Error('无法解析二维码');
    } catch (error) { throw error; }
  }

  async waitForLogin(browser, page) {
    try {
      return new Promise((resolve, reject) => {
        let checkCount = 0;
        const maxChecks = 120;
        const checkInterval = setInterval(async () => {
          checkCount++;
          try {
            if (browser.isConnected() === false) { clearInterval(checkInterval); reject(new Error('Browser disconnected')); return; }
            
            const cookies = await page.cookies('https://y.qq.com', 'https://qq.com', 'https://c.y.qq.com');
            
            const cookieString = cookies.map(cookie => `${cookie.name}=${cookie.value}`).join('; ');
            if (cookieString.includes('uin=') && (cookieString.includes('qm_keyst=') || cookieString.includes('psrf_qqopenid='))) {
              clearInterval(checkInterval);
              this.setCookies(cookieString);
              await browser.close();
              resolve(true);
            }
            if (checkCount >= maxChecks) { clearInterval(checkInterval); await browser.close(); resolve(false); }
          } catch (err) { clearInterval(checkInterval); try { await browser.close(); } catch (e) {} reject(err); }
        }, 1000);
      });
    } catch (error) { try { await browser.close(); } catch (e) {} throw error; }
  }
}
