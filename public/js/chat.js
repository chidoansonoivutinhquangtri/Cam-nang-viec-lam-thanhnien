/* =====================================================================
   CHATBOT AI "TRỢ LÝ VIỆC LÀM" – hiển thị ở Trang chủ
   Gửi câu hỏi tới /api/chat (Netlify Server + AI Gateway). Máy chủ đọc cùng
   bảng tính Google Sheets của trang để trả lời theo dữ liệu đang hiển thị.
   ===================================================================== */
(function(){
 let uid=0;
 const robot=(cls="")=>{const i="rb"+(++uid);return `<svg class="robot3d ${cls}" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <defs>
   <radialGradient id="${i}h" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#e3eeff"/><stop offset="1" stop-color="#8fb0e8"/></radialGradient>
   <linearGradient id="${i}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a6b"/><stop offset="1" stop-color="#050b2e"/></linearGradient>
   <radialGradient id="${i}e" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#7ff6ff"/><stop offset="1" stop-color="#00a8ff" stop-opacity="0"/></radialGradient>
   <radialGradient id="${i}a" cx="40%" cy="35%" r="65%"><stop offset="0" stop-color="#fff7b0"/><stop offset=".5" stop-color="#ffd400"/><stop offset="1" stop-color="#ff8a00"/></radialGradient>
   <linearGradient id="${i}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f7cf6"/><stop offset="1" stop-color="#0b3ea8"/></linearGradient>
   <linearGradient id="${i}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <ellipse cx="60" cy="112" rx="30" ry="5" fill="#0a2f7a" opacity=".18"/>
  <path d="M60 24 V12" stroke="#7d98c9" stroke-width="4" stroke-linecap="round"/>
  <circle class="rb-ant" cx="60" cy="10" r="7" fill="url(#${i}a)"/>
  <circle cx="57.5" cy="7.5" r="2.2" fill="#fff" opacity=".9"/>
  <rect x="8" y="46" width="14" height="28" rx="7" fill="url(#${i}s)"/>
  <rect x="98" y="46" width="14" height="28" rx="7" fill="url(#${i}s)"/>
  <rect x="16" y="22" width="88" height="76" rx="30" fill="url(#${i}h)" stroke="#6f93d6" stroke-width="1.5"/>
  <path d="M30 30 Q60 20 90 30 Q72 27 60 27 Q46 27 30 30Z" fill="url(#${i}g)" opacity=".9"/>
  <rect x="26" y="40" width="68" height="40" rx="18" fill="url(#${i}v)"/>
  <rect x="30" y="43" width="60" height="10" rx="5" fill="#fff" opacity=".1"/>
  <g class="rb-eyes"><ellipse cx="46" cy="60" rx="9" ry="10" fill="url(#${i}e)"/><ellipse cx="74" cy="60" rx="9" ry="10" fill="url(#${i}e)"/>
  <ellipse cx="46" cy="60" rx="4" ry="5.5" fill="#dffcff"/><ellipse cx="74" cy="60" rx="4" ry="5.5" fill="#dffcff"/></g>
  <path d="M50 71 Q60 77 70 71" stroke="#7ff6ff" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="30" cy="86" r="3" fill="#ffd400"/><circle cx="90" cy="86" r="3" fill="#ffd400"/>
 </svg>`};

 const SUGG=["Có việc làm nào đang tuyển ở Quảng Trị?","Đi làm việc ở Nhật Bản, Hàn Quốc cần điều kiện gì?","Cách tính trợ cấp thất nghiệp?","Có khóa học nghề nào được hỗ trợ?","Sàn giao dịch việc làm sắp tới khi nào?"];
 const HKEY="cn_chat_v1";
 let msgs=[];try{msgs=JSON.parse(sessionStorage.getItem(HKEY)||"[]")}catch(e){msgs=[]}
 let busy=false;

 const root=document.createElement("div");root.className="cb";root.innerHTML=`
  <button type="button" class="cb-fab" aria-label="Mở Trợ lý AI hỏi đáp việc làm" aria-expanded="false" aria-controls="cb-panel">
   <span class="cb-fab-bot">${robot()}</span><span class="cb-fab-tip">Xin chào! Hỏi mình nhé 👋</span>
  </button>
  <section class="cb-panel" id="cb-panel" role="dialog" aria-label="Trợ lý AI Việc làm" hidden>
   <header class="cb-head"><span class="cb-av">${robot()}</span><div><b>Trợ lý AI Việc làm</b><span><i class="dot"></i>Trực tuyến · trả lời theo dữ liệu trên trang</span></div>
    <button type="button" class="cb-x cb-clear" title="Xóa cuộc trò chuyện" aria-label="Xóa cuộc trò chuyện">⟲</button>
    <button type="button" class="cb-x cb-close" aria-label="Đóng">✕</button></header>
   <div class="cb-body" aria-live="polite"></div>
   <form class="cb-form"><textarea rows="1" maxlength="1500" placeholder="Nhập câu hỏi của bạn…" aria-label="Nhập câu hỏi"></textarea><button type="submit" class="cb-send" aria-label="Gửi">➤</button></form>
   <div class="cb-foot">Thông tin do AI tổng hợp, mang tính tham khảo.</div>
  </section>`;
 document.body.appendChild(root);
 const fab=root.querySelector(".cb-fab"),panel=root.querySelector(".cb-panel"),body=root.querySelector(".cb-body"),form=root.querySelector(".cb-form"),ta=form.querySelector("textarea");

 const e=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 function md(t){
  let h=e(t);
  h=h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  h=h.replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  h=h.replace(/(^|[\s(])(#(?:home|jobs|abroad|training|policies|docs|bhtn))\b/g,'$1<a href="$2">$2</a>');
  h=h.replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/^#{1,4}\s*(.+)$/gm,"<b>$1</b>");
  const lines=h.split("\n");let out="",inl=false;
  for(const l of lines){const m=/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l);
   if(m){if(!inl){out+="<ul>";inl=true}out+=`<li>${m[1]}</li>`}
   else{if(inl){out+="</ul>";inl=false}out+=l.trim()?`<p>${l}</p>`:""}}
  if(inl)out+="</ul>";return out}

 function paint(){
  let h=`<div class="cb-msg bot"><span class="cb-av sm">${robot()}</span><div class="cb-bub"><p>Xin chào! Mình là <b>Trợ lý AI</b> của Cẩm nang Việc làm Thanh niên Quảng Trị. Bạn có thể hỏi về việc làm trong nước, ngoài nước, học nghề, chính sách hỗ trợ hay cách tính trợ cấp thất nghiệp.</p></div></div>`;
  h+=msgs.map(m=>m.role==="user"?`<div class="cb-msg me"><div class="cb-bub">${e(m.content).replace(/\n/g,"<br>")}</div></div>`:`<div class="cb-msg bot"><span class="cb-av sm">${robot()}</span><div class="cb-bub">${md(m.content)||'<span class="cb-typing"><i></i><i></i><i></i></span>'}</div></div>`).join("");
  if(!msgs.length)h+=`<div class="cb-sugg">${SUGG.map(s=>`<button type="button">${e(s)}</button>`).join("")}</div>`;
  body.innerHTML=h;body.scrollTop=body.scrollHeight}

 function save(){try{sessionStorage.setItem(HKEY,JSON.stringify(msgs.slice(-20)))}catch(x){}}

 async function ask(q){
  q=(q||"").trim();if(!q||busy)return;busy=true;form.classList.add("busy");
  msgs.push({role:"user",content:q});const a={role:"assistant",content:""};msgs.push(a);paint();
  try{
   const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:msgs.slice(0,-1).slice(-12)})});
   if(!res.ok||!res.body){let m="Xin lỗi, Trợ lý đang bận. Vui lòng thử lại sau ít phút.";try{const j=await res.json();if(j.error)m=j.error}catch(x){}a.content=m}
   else{const rd=res.body.getReader(),dec=new TextDecoder();let last=0;
    for(;;){const {done,value}=await rd.read();if(done)break;a.content+=dec.decode(value,{stream:true});const now=Date.now();if(now-last>60){last=now;paint()}}}
   if(!a.content.trim())a.content="Xin lỗi, mình chưa có câu trả lời. Bạn thử hỏi lại theo cách khác nhé.";
  }catch(x){a.content="Không kết nối được tới Trợ lý. Vui lòng kiểm tra mạng và thử lại."}
  busy=false;form.classList.remove("busy");save();paint()}

 function open(q){panel.hidden=false;root.classList.add("open");fab.setAttribute("aria-expanded","true");paint();if(q)ask(q);else setTimeout(()=>ta.focus(),50)}
 function close(){panel.hidden=true;root.classList.remove("open");fab.setAttribute("aria-expanded","false");fab.focus()}
 fab.onclick=()=>panel.hidden?open():close();
 root.querySelector(".cb-close").onclick=close;
 root.querySelector(".cb-clear").onclick=()=>{if(busy)return;msgs=[];save();paint()};
 body.addEventListener("click",ev=>{const b=ev.target.closest(".cb-sugg button");if(b)ask(b.textContent)});
 form.onsubmit=ev=>{ev.preventDefault();const q=ta.value;ta.value="";ta.style.height="";ask(q)};
 ta.addEventListener("keydown",ev=>{if(ev.key==="Enter"&&!ev.shiftKey){ev.preventDefault();form.requestSubmit()}});
 ta.addEventListener("input",()=>{ta.style.height="";ta.style.height=Math.min(ta.scrollHeight,110)+"px"});
 document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&!panel.hidden)close()});

 /* Nút robot chỉ hiện ở Trang chủ; mục Tính trợ cấp vẫn mở được khung chat qua nút "Hỏi Trợ lý AI" */
 function sync(){const p=location.hash.slice(1)||"home";root.classList.toggle("on-home",p==="home");if(p!=="home"&&p!=="bhtn"&&!panel.hidden)close()}
 addEventListener("hashchange",sync);sync();
 setTimeout(()=>root.classList.add("hello"),1200);setTimeout(()=>root.classList.remove("hello"),7000);
 window.ChatBot={open,close};
})();
