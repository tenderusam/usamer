/* Trang con (kq.html, sdk.html) lấy dữ liệu qua ứng dụng, chỉ có sau khi đăng nhập. */
(function(){
  let cha=null;try{cha=window.parent!==window&&window.parent.USAMS}catch(e){}
  if(!cha){location.replace('./');return}
  const goc=window.fetch.bind(window);
  window.USAMS_LAY=ten=>cha.lay(ten);
  window.fetch=(u,o)=>typeof u==='string'&&/^([\w-]+|data\/\d{4}-\d\d)\.json$/.test(u)
    ?cha.lay('kq/'+u).then(d=>({ok:true,status:200,json:async()=>d})):goc(u,o);
})();
