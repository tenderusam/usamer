(function(){
'use strict';
const $=id=>document.getElementById(id),KHOA='usams-the',MUC={sdk:'SĐK',kq:'Kết quả thầu',bg:'Báo giá',tk:'Tài khoản'};
const nho={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
let the=nho.get(KHOA),ML=null,mlLuc=0,email='',khung={},hienTai='',caiDat=null,demLai=0;

/* ---------- máy chủ ---------- */
class Loi extends Error{constructor(ma,t){super(t);this.ma=ma}}
async function goi(viec,d){
  const b=JSON.stringify(Object.assign({viec},d));let k;
  if(window.USAMS_GIA_LAP)k=await window.USAMS_GIA_LAP(b);
  else{
    if(!window.USAMS_MAY_CHU)throw new Loi('chua_cai','Ứng dụng chưa được nối với máy chủ.');
    try{const r=await fetch(window.USAMS_MAY_CHU,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:b,credentials:'omit'});k=await r.json()}
    catch(e){throw new Loi('mang','Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')}
  }
  if(!k.ok)throw new Loi(k.ma,k.loi);return k;
}

/* ---------- kho dữ liệu trên máy: chỉ SĐK và kết quả thầu, không có báo giá ---------- */
const kho={
  mo(){return this.p||(this.p=new Promise((ok,ko)=>{const r=indexedDB.open('usams',1);r.onupgradeneeded=()=>r.result.createObjectStore('goi');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}))},
  async lam(che,f){try{const db=await this.mo();return await new Promise((ok,ko)=>{const t=db.transaction('goi',che),r=f(t.objectStore('goi'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ko(t.error)})}catch(e){return undefined}},
  doc(k){return this.lam('readonly',s=>s.get(k))},ghi(k,v){return this.lam('readwrite',s=>s.put(v,k))},
  xoa(){return this.lam('readwrite',s=>s.clear())}
};
async function sha12(u){if(!(window.crypto&&crypto.subtle))return null;const h=new Uint8Array(await crypto.subtle.digest('SHA-256',u));return Array.from(h.slice(0,6),x=>x.toString(16).padStart(2,'0')).join('')}
const giai=u=>new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip')));
async function taiGoi(g){
  const luu=g.nhom!=='bg';
  if(luu){const c=await kho.doc(g.ten);if(c&&c.sha===g.sha)return c.u}
  const k=await goi('goi',{the,ten:g.ten}),s=atob(k.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  const h=await sha12(u);if(h&&h!==k.sha)throw new Loi('hong','Dữ liệu tải về bị lỗi. Vui lòng thử lại.');
  if(luu)await kho.ghi(g.ten,{sha:k.sha,u});return u;
}
async function lay(ten){
  const g=ML&&ML.goi.find(x=>x.ten===ten);if(!g)throw new Loi('thieu_goi','Chưa có dữ liệu cho mục này.');
  try{const r=giai(await taiGoi(g));return ten.endsWith('.html')?await r.text():await r.json()}
  catch(e){if(e.ma==='het_phien')hetPhien(e.message);throw e}
}
window.USAMS={lay};

/* ---------- màn hình ---------- */
function hien(id){['cho','dn','ud'].forEach(x=>$(x).hidden=x!==id)}
function baoLoi(t){$('dn-loi').textContent=t||'';$('dn-loi').hidden=!t}
function xoaKhung(){khung={};hienTai='';$('khung').textContent=''}
async function hetPhien(t){the=null;ML=null;nho.del(KHOA);xoaKhung();await kho.xoa();buocEmail();hien('dn');baoLoi(t)}
function buocEmail(){$('f-email').hidden=false;$('f-ma').hidden=true;$('ma').value='';baoLoi('')}
async function ban(nut,f){nut.disabled=true;baoLoi('');try{await f()}catch(e){baoLoi(e.message)}finally{nut.disabled=false}}
function tenMay(){
  const a=navigator.userAgent,may=/iPhone/.test(a)?'iPhone':/iPad/.test(a)?'iPad':/Android/.test(a)?'Điện thoại Android':/Windows/.test(a)?'Máy tính Windows':/Mac/.test(a)?'Máy Mac':'Thiết bị khác';
  const tr=/Edg\//.test(a)?'Edge':/CocCoc|coc_coc/i.test(a)?'Cốc Cốc':/Chrome|CriOS/.test(a)?'Chrome':/Firefox|FxiOS/.test(a)?'Firefox':/Safari/.test(a)?'Safari':'trình duyệt khác';return may+' - '+tr}
function choGuiLai(){clearInterval(demLai);let n=60;const v=()=>{$('lai').disabled=n>0;$('lai').textContent=n>0?'Gửi lại mã ('+n+' giây)':'Gửi lại mã';if(n--<=0)clearInterval(demLai)};v();demLai=setInterval(v,1000)}
async function xinMa(){await goi('gui_ma',{email});$('ma-email').textContent=email;$('f-email').hidden=true;$('f-ma').hidden=false;choGuiLai();$('ma').focus()}
$('f-email').onsubmit=e=>{e.preventDefault();email=$('email').value.trim();ban(e.submitter||$('f-email').querySelector('button'),xinMa)};
$('lai').onclick=()=>{baoLoi('');goi('gui_ma',{email}).then(choGuiLai,e=>baoLoi(e.message))};
$('doi').onclick=()=>{buocEmail();$('email').focus()};
$('f-ma').onsubmit=e=>{e.preventDefault();ban($('f-ma').querySelector('.chinh'),async()=>{
  const ma=$('ma').value.replace(/\s/g,'');if(!/^\d{6}$/.test(ma))throw new Loi('','Nhập đủ 6 số trong email.');
  const k=await goi('xac_nhan',{email,ma,may:tenMay()});the=k.the;nho.set(KHOA,the);buocEmail();await moUngDung()})};
$('cho-lai').onclick=()=>moUngDung();

async function layMucLuc(){ML=await goi('muc_luc',{the});mlLuc=Date.now()}
async function moUngDung(){
  hien('cho');$('cho-t').textContent='Đang mở USAMers…';$('cho-lai').hidden=true;
  try{await layMucLuc()}catch(e){
    if(e.ma==='het_phien')return hetPhien(e.message);
    $('cho-t').textContent=e.message;$('cho-lai').hidden=false;return}
  veMuc();hien('ud');const cu=nho.get('usams-muc');mo(cu!=='tk'&&ML.nhom.includes(cu)?cu:ML.nhom[0]);
}
function veMuc(){$('muc').textContent='';[...ML.nhom,'tk'].forEach(k=>{const b=document.createElement('button');b.textContent=MUC[k];b.dataset.k=k;b.onclick=()=>mo(k);$('muc').append(b)})}
function mo(k){
  hienTai=k;nho.set('usams-muc',k);
  $('muc').querySelectorAll('button').forEach(b=>b.dataset.k===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(k==='tk'&&khung.tk){khung.tk.remove();delete khung.tk}
  if(!khung[k]){khung[k]=k==='tk'?veTaiKhoan():k==='bg'?veBaoGia():veTrang(k);$('khung').append(khung[k])}
  Object.entries(khung).forEach(([x,e])=>e.hidden=x!==k);
}
function veTrang(k){const f=document.createElement('iframe');f.title=MUC[k];if(window.USAMS_TRANG)f.srcdoc=window.USAMS_TRANG[k];else f.src=k+'.html';return f}
function veBaoGia(){
  const o=document.createElement('div');o.className='bao';o.textContent='Đang mở báo giá…';
  lay('bg/bao_gia.html').then(h=>{
    if(khung.bg!==o)return;const f=document.createElement('iframe');f.title=MUC.bg;f.setAttribute('sandbox','allow-scripts');f.srcdoc=h;f.hidden=hienTai!=='bg';khung.bg=f;o.replaceWith(f)
  },e=>{o.textContent='';const p=document.createElement('p'),b=document.createElement('button');p.textContent=e.message;b.className='nut';b.textContent='Thử lại';b.onclick=()=>{o.remove();delete khung.bg;mo('bg')};o.append(p,b)});
  return o}
function veTaiKhoan(){
  const o=document.createElement('div'),h=document.createElement('div');o.className='tk';o.append(h);
  const them=(t,c,cha)=>{const e=document.createElement(t);if(c)e.textContent=c;(cha||h).append(e);return e};
  them('h2',ML.ten||ML.email);const d=them('dl');
  [['Email',ML.email],['Vai trò',ML.vaiTro],...ML.nhom.map(n=>['Dữ liệu '+MUC[n],ML.ngay[n]?'đến '+ML.ngay[n]:'không có'])].forEach(([a,b])=>{them('dt',a,d);them('dd',b,d)});
  if(ML.bang){const a=them('a','Mở bảng quản lý người dùng');a.className='nut';a.href=ML.bang;a.target='_blank';a.rel='noopener'}
  const x=them('button','Đăng xuất máy này');x.className='nut';x.onclick=async()=>{x.disabled=true;try{await goi('dang_xuat',{the});await hetPhien('')}catch(e){x.disabled=false;x.textContent='Chưa đăng xuất được, thử lại'}};
  if(!matchMedia('(display-mode:standalone)').matches&&!navigator.standalone){
    them('h3','Cài lên điện thoại, máy tính');
    if(caiDat){const b=them('button','Cài ứng dụng USAMers');b.className='nut';b.onclick=()=>{caiDat.prompt();caiDat=null;b.disabled=true}}
    them('p','iPhone: mở bằng Safari, bấm nút Chia sẻ, chọn “Thêm vào MH chính”.');
    them('p','Android: mở bằng Chrome, bấm dấu ba chấm, chọn “Thêm vào màn hình chính” hoặc “Cài đặt ứng dụng”.');
  }
  return o}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();caiDat=e;if(hienTai==='tk')mo('tk')});

/* mở lại ứng dụng sau hơn 10 phút: kiểm tra quyền và dữ liệu mới */
document.addEventListener('visibilitychange',async()=>{
  if(document.hidden||!the||!ML||Date.now()-mlLuc<6e5)return;
  const cu=JSON.stringify([ML.nhom,ML.goi]);
  try{await layMucLuc();if(JSON.stringify([ML.nhom,ML.goi])!==cu){const k=hienTai;xoaKhung();veMuc();mo(k==='tk'||ML.nhom.includes(k)?k:ML.nhom[0])}}
  catch(e){if(e.ma==='het_phien')hetPhien(e.message)}
});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
if(the)moUngDung();else{hien('dn')}
})();
