import pkg from 'NeteaseCloudMusicApi';
const { login_qr_key, login_qr_create, login_qr_check } = pkg;

async function testLib() {
  try {
    console.log('Generating Key...');
    const resKey = await login_qr_key({});
    console.log('Key:', resKey.body);
    
    if (resKey.body.code === 200) {
      const key = resKey.body.data.unikey;
      console.log('Generating QR...');
      const resQr = await login_qr_create({ key, qrimg: true });
      console.log('QR Data Length:', resQr.body.data.qrimg.length);
      
      console.log('Checking Status...');
      const resCheck = await login_qr_check({ key });
      console.log('Status:', resCheck.body);
    }
  } catch (e) {
    console.error('Error:', e);
  }
}

testLib();
