/* =====================================================================
   ỨNG DỤNG CÀI LÊN MÀN HÌNH ĐIỆN THOẠI + THÔNG BÁO ĐẨY
   - Gợi ý cài ứng dụng (Android: nút Cài đặt; iPhone: hướng dẫn "Thêm vào MH chính")
   - Khi mở từ màn hình chính: mời bật thông báo về Phiên giao dịch việc làm và thông tin mới
   ===================================================================== */
(function(){
 if(!("serviceWorker" in navigator))return;
 const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 const canPush="PushManager" in window&&"Notification" in window;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 const DK="cn_pwa_hide",later=()=>{try{localStorage.setItem(DK,String(Date.now()))}catch(e){}};
 const hidden=()=>{try{return Date.now()-(+localStorage.getItem(DK)||0)<7*864e5}catch(e){return false}};
 let reg=null,deferred=null,bar=null;

 const b64=s=>{s=s.replace(/-/g,"+").replace(/_/g,"/");s+="=".repeat((4-s.length%4)%4);return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};

 function show(icon,html,actions){
  hide();bar=document.createElement("div");bar.className="pwa-bar";bar.setAttribute("role","dialog");bar.setAttribute("aria-label","Thông báo ứng dụng");
  bar.innerHTML=`<span class="pwa-ic" aria-hidden="true">${icon}</span><div class="pwa-txt">${html}</div><div class="pwa-act"></div><button type="button" class="pwa-x" aria-label="Đóng">✕</button>`;
  const box=bar.querySelector(".pwa-act");
  actions.forEach(([t,fn,alt])=>{const b=document.createElement("button");b.type="button";b.className="btn"+(alt?" alt":"");b.textContent=t;b.onclick=fn;box.appendChild(b)});
  bar.querySelector(".pwa-x").onclick=()=>{later();hide()};
  document.body.appendChild(bar);requestAnimationFrame(()=>bar&&bar.classList.add("in"))}
 function hide(){if(bar){bar.remove();bar=null}}
 function toast(t){show("✅",t,[]);setTimeout(hide,4500)}

 async function subscribe(){
  const r=reg||await navigator.serviceWorker.ready;
  const {publicKey}=await (await fetch("/api/push/key")).json();
  let sub=await r.pushManager.getSubscription();
  if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(publicKey)});
  const res=await fetch("/api/push/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({subscription:sub})});
  if(!res.ok)throw new Error("subscribe")}

 async function enable(){
  hide();
  try{
   const p=await Notification.requestPermission();
   if(p!=="granted"){if(p==="denied")show("🔕","Bạn đã chặn thông báo. Có thể bật lại trong <b>Cài đặt › Thông báo</b> của điện thoại.",[["Đã hiểu",hide]]);return}
   await subscribe();toast("Đã bật thông báo! Bạn sẽ nhận nhắc lịch <b>Phiên giao dịch việc làm</b> và tin mới.")
  }catch(e){show("⚠️","Chưa bật được thông báo, vui lòng thử lại.",[["Thử lại",enable],["Để sau",()=>{later();hide()},1]])}}

 function offerPush(){
  if(!canPush||Notification.permission!=="default"||hidden())return;
  show("🔔","<b>Bật thông báo</b> để được nhắc lịch Phiên giao dịch việc làm và nhận tin việc làm, chính sách mới.",[["Bật thông báo",enable],["Để sau",()=>{later();hide()},1]])}

 function offerInstall(){
  if(standalone||hidden())return;
  if(deferred)show("📲","<b>Cài ứng dụng</b> Cẩm nang việc làm lên màn hình chính để nhận thông báo Phiên giao dịch việc làm và thông tin mới.",[["Cài đặt",async()=>{hide();deferred.prompt();const c=await deferred.userChoice.catch(()=>null);deferred=null;if(!c||c.outcome!=="accepted")later()}],["Để sau",()=>{later();hide()},1]]);
  else if(ios&&/safari/i.test(navigator.userAgent)&&!/crios|fxios|edgios/i.test(navigator.userAgent))
   show("📲","<b>Cài ứng dụng</b> để nhận thông báo Phiên giao dịch việc làm: bấm nút <b>Chia sẻ</b> <span aria-hidden=\"true\">⎋</span> rồi chọn <b>“Thêm vào MH chính”</b>.",[["Đã hiểu",()=>{later();hide()}]])}

 addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;setTimeout(offerInstall,4000)});
 addEventListener("appinstalled",()=>{hide();deferred=null});
 navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.type==="open"&&e.data.url)location.href=e.data.url});

 addEventListener("load",async()=>{
  try{reg=await navigator.serviceWorker.register("/sw.js",{scope:"/"})}catch(e){return}
  if(standalone){
   if(canPush&&Notification.permission==="granted")subscribe().catch(()=>{}); // đồng bộ lại đăng ký mỗi lần mở
   else setTimeout(offerPush,2500)}
  else if(ios)setTimeout(offerInstall,6000)});

 window.PWA={enable,offerPush};
})();
