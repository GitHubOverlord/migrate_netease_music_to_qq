import axios from 'axios';

async function testNeteaseLoginAPI() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Referer': 'https://music.163.com/',
    'Content-Type': 'application/x-www-form-urlencoded',
    'Cookie': 'os=pc'
  };

  try {
    console.log('Testing /api/login/qr/key ...');
    const resKey = await axios.post('https://music.163.com/api/login/qr/key', { type: 1 }, { headers });
    console.log('Key Response:', resKey.data);
    
    if (resKey.data.code === 200) {
        const unikey = resKey.data.unikey;
        console.log('Got unikey:', unikey);
        
        console.log('Testing /api/login/qr/create ...');
        const resQr = await axios.post('https://music.163.com/api/login/qr/create', { key: unikey, qrimg: true }, { headers });
        console.log('QR Response:', resQr.data);
        
        console.log('Testing /api/login/qr/check ...');
        const resCheck = await axios.post('https://music.163.com/api/login/qr/check', { key: unikey }, { headers });
        console.log('Check Response:', resCheck.data);
    }
  } catch (error) {
    console.error('Error:', error.message);
    if (error.response) console.error(error.response.data);
  }
}

testNeteaseLoginAPI();
