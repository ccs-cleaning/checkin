// ใช้ร่วมกันระหว่างหน้าลงเวลาและ Dashboard
window.App = (function(){
  function configured(){
    return CONFIG.LIFF_ID && CONFIG.LIFF_ID.indexOf('ใส่') < 0 && CONFIG.API_URL && CONFIG.API_URL.indexOf('ใส่') < 0;
  }

  async function init(){
    if (!configured()) throw new Error('ยังไม่ได้ตั้งค่า LIFF_ID / API_URL ในไฟล์ config.js');
    await liff.init({liffId: CONFIG.LIFF_ID});
    if (!liff.isLoggedIn()){
      liff.login({redirectUri: location.href});
      return false;   // กำลังพาไปหน้าเข้าสู่ระบบ LINE
    }
    return true;
  }

  async function api(action, data){
    var body = JSON.stringify(Object.assign({action: action, idToken: liff.getIDToken()}, data || {}));
    var res;
    try {
      // ไม่ใส่ Content-Type เพื่อให้เป็น simple request (Apps Script ไม่รองรับ preflight)
      res = await fetch(CONFIG.API_URL, {method: 'POST', body: body});
    } catch (e){
      throw new Error('เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่');
    }
    var j;
    try { j = await res.json(); } catch (e){ throw new Error('ระบบตอบกลับผิดปกติ กรุณาลองใหม่'); }
    if (j.auth){ var err = new Error(j.error); err.auth = true; throw err; }
    return j;
  }

  /** เมื่อการยืนยันตัวตนหมดอายุ: เปิดใหม่ */
  function relogin(){
    if (liff.isInClient()) { location.reload(); return; }
    liff.logout();
    liff.login({redirectUri: location.href});
  }

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  function todayStr(){
    var d = new Date(Date.now() + 7*3600*1000);
    return d.toISOString().slice(0,10);
  }

  function thaiDate(iso, opt){
    var p = String(iso).split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1]-1, p[2], 5));
    return d.toLocaleDateString('th-TH', Object.assign({timeZone:'Asia/Bangkok', day:'numeric', month:'short', year:'2-digit'}, opt||{}));
  }

  function hm(min){
    if (min == null || min === '') return '';
    min = Math.round(min);
    return Math.floor(min/60) + ':' + String(min % 60).padStart(2, '0');
  }

  return {init:init, api:api, relogin:relogin, esc:esc, todayStr:todayStr, thaiDate:thaiDate, hm:hm, configured:configured};
})();
