/* =====================================================================
   MODULE: THỬ TÍNH TRỢ CẤP THẤT NGHIỆP
   Căn cứ: Luật Việc làm số 74/2025/QH15 (hiệu lực 01/01/2026);
           Nghị định số 374/2025/NĐ-CP ngày 31/12/2025 của Chính phủ
           quy định chi tiết một số điều của Luật Việc làm về bảo hiểm thất nghiệp;
           Nghị định số 293/2025/NĐ-CP (lương tối thiểu vùng từ 01/01/2026).
   Kết quả chỉ mang tính tham khảo; số tiền chính thức theo quyết định của Sở Nội vụ.
   ===================================================================== */
const LTTV={I:5310000,II:4730000,III:4140000,IV:3700000};
const CALC={hd:"dai",ly:"hop_phap",dk:"",tong:"",same:true,luong:"",l6:["","","","","",""],vung:"III",ngay_nghi:"",ngay_nop:""};
const money=n=>Math.round(n).toLocaleString("vi-VN")+" đ";
const num=s=>+String(s||"").replace(/[^\d]/g,"")||0;
const fmtIn=s=>{const n=num(s);return n?n.toLocaleString("vi-VN"):""};
const dmy=d=>String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear();
const pISO=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||"");return m?new Date(+m[1],+m[2]-1,+m[3]):null};
/* Cộng tháng theo dương lịch; tháng sau không có ngày tương ứng thì lấy ngày cuối tháng (Điều 15 khoản 2 NĐ 374) */
function addMonths(d,n){const y=d.getFullYear(),m=d.getMonth()+n,last=new Date(y,m+1,0).getDate();return new Date(y,m,Math.min(d.getDate(),last))}
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
function addWorkDays(d,n){const x=new Date(d);while(n>0){x.setDate(x.getDate()+1);const w=x.getDay();if(w!==0&&w!==6)n--}return x}

/* Số tháng hưởng: đủ 12–36 tháng → 3 tháng; mỗi 12 tháng tiếp theo +1 tháng; tối đa 12 tháng */
function duration(t){if(t<12)return{m:0,used:0,keep:t};const m=Math.min(12,3+Math.max(0,Math.floor((t-36)/12)));const used=m===3?Math.min(t,36):36+(m-3)*12;return{m,used,keep:Math.max(0,t-used)}}

function calcResult(){
 const s=CALC,out={ok:true,warn:[],err:[]};
 const dk=num(s.dk),tong=num(s.tong)||dk;
 const ky=s.hd==="ngan"?36:24;
 if(s.ly==="trai_luat")out.err.push("Người lao động đơn phương chấm dứt hợp đồng lao động/hợp đồng làm việc trái pháp luật không được hưởng trợ cấp thất nghiệp.");
 if(s.ly==="huu")out.err.push("Người đang hưởng lương hưu hằng tháng không thuộc đối tượng hưởng trợ cấp thất nghiệp.");
 if(s.dk!==""&&dk<12)out.err.push(`Cần đóng bảo hiểm thất nghiệp đủ 12 tháng trở lên trong ${ky} tháng trước khi chấm dứt hợp đồng (bạn nhập ${dk} tháng).`);
 if(dk>ky)out.warn.push(`Số tháng đóng trong ${ky} tháng gần nhất không thể vượt quá ${ky}; vui lòng kiểm tra lại.`);
 if(tong&&dk&&tong<dk)out.warn.push("Tổng số tháng đóng chưa hưởng đang nhỏ hơn số tháng đóng gần nhất; hệ thống lấy theo số lớn hơn.");
 const total=Math.max(tong,dk);
 const vals=s.same?Array(6).fill(num(s.luong)):s.l6.map(num);
 const filled=vals.filter(Boolean);
 const avg6=s.same?num(s.luong):vals.reduce((a,b)=>a+b,0)/6;
 if(!s.same&&filled.length&&filled.length<6)out.warn.push("Bạn chưa nhập đủ 6 tháng lương; tháng để trống được tính là 0 đồng.");
 const cap=5*LTTV[s.vung];
 const raw=avg6*0.6,monthly=Math.min(raw,cap);
 const dur=duration(total);
 out.total=total;out.avg=avg6;out.raw=raw;out.cap=cap;out.capped=raw>cap;out.monthly=monthly;out.dur=dur;out.sum=monthly*dur.m;out.ky=ky;
 out.missing=!avg6||!total;
 const nghi=pISO(s.ngay_nghi),nop=pISO(s.ngay_nop);
 if(nghi){out.han=addMonths(nghi,3);
  if(nop&&nop>out.han)out.err.push(`Hạn nộp hồ sơ là trong 03 tháng kể từ ngày chấm dứt hợp đồng (đến ${dmy(out.han)}). Ngày nộp dự kiến đã quá hạn; thời gian đóng sẽ được bảo lưu.`);
  if(nop&&nop<nghi)out.warn.push("Ngày nộp hồ sơ đang trước ngày chấm dứt hợp đồng; vui lòng kiểm tra lại.");}
 if(nop&&dur.m){out.check=addWorkDays(nop,10);out.start=addDays(out.check,1);out.end=addDays(addMonths(out.start,dur.m),-1)}
 out.ok=!out.err.length;return out}

function calcResultHTML(){
 const r=calcResult();
 if(r.missing&&r.ok)return `<div class="calc-empty"><div class="calc-empty-ic" aria-hidden="true">🧮</div><b>Nhập thông tin để xem kết quả</b><span>Kết quả cập nhật ngay khi bạn điền số tháng đóng và mức lương đóng bảo hiểm thất nghiệp.</span></div>`;
 const st=r.ok?(r.warn.length?"warn":"ok"):"no";
 const head={ok:"✅ Bạn có thể đủ điều kiện hưởng trợ cấp thất nghiệp",warn:"⚠️ Có thể đủ điều kiện – cần kiểm tra lại thông tin",no:"❌ Chưa đủ điều kiện hưởng trợ cấp thất nghiệp"}[st];
 let h=`<div class="calc-status ${st}">${head}</div>`;
 if(r.err.length||r.warn.length)h+=`<ul class="calc-msgs">${r.err.map(x=>`<li class="e">${esc(x)}</li>`).join("")}${r.warn.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
 if(!r.missing){
  h+=`<div class="calc-kpi ${r.ok?"":"dim"}">
   <div class="k main"><span>Mức hưởng mỗi tháng</span><b>${money(r.monthly)}</b></div>
   <div class="k"><span>Số tháng được hưởng</span><b>${r.dur.m} tháng</b></div>
   <div class="k"><span>Tổng trợ cấp dự kiến</span><b>${money(r.sum)}</b></div>
  </div>
  <details class="calc-steps" open><summary>Cách tính chi tiết</summary>
   <ol>
    <li>Bình quân tiền lương đóng BHTN 06 tháng liền kề: <b>${money(r.avg)}</b></li>
    <li>60% × ${money(r.avg)} = <b>${money(r.raw)}</b></li>
    <li>Mức tối đa: 05 × lương tối thiểu vùng ${esc(CALC.vung)} (${money(LTTV[CALC.vung])}) = <b>${money(r.cap)}</b>${r.capped?` → <span class="hl">áp dụng mức tối đa</span>`:" → chưa vượt mức tối đa"}</li>
    <li>Tổng thời gian đóng BHTN chưa hưởng: <b>${r.total} tháng</b> → được hưởng <b>${r.dur.m} tháng</b>${r.dur.m?` (tính ${r.dur.used} tháng)`:""}${r.dur.keep?`; <span class="hl">bảo lưu ${r.dur.keep} tháng</span> cho lần hưởng sau`:""}</li>
   </ol>
  </details>`;
  if(r.han||r.start)h+=`<div class="calc-time"><b>📅 Mốc thời gian dự kiến</b>
   ${r.han?`<div><span>Hạn cuối nộp hồ sơ</span><b>${dmy(r.han)}</b></div>`:""}
   ${r.start?`<div><span>Bắt đầu hưởng (nếu sau 10 ngày làm việc chưa có việc làm)</span><b>${dmy(r.start)}</b></div><div><span>Kết thúc hưởng</span><b>${dmy(r.end)}</b></div>`:""}
  </div>`;
 }
 h+=`<button type="button" class="btn alt calc-ask" data-ask-calc>🤖 Hỏi Trợ lý AI về kết quả này</button>`;
 return h}

function bhtn(){
 const s=CALC;
 const sel=(id,opts)=>`<select id="${id}" data-c="${id}">${opts.map(([v,t])=>`<option value="${v}" ${s[id]===v?"selected":""}>${t}</option>`).join("")}</select>`;
 return `<h2>Thử tính trợ cấp thất nghiệp</h2>
 <div class="note">Công cụ tính thử theo <b>Luật Việc làm số 74/2025/QH15</b> và <b>Nghị định số 374/2025/NĐ-CP</b> ngày 31/12/2025 của Chính phủ quy định chi tiết về bảo hiểm thất nghiệp. Kết quả chỉ mang tính tham khảo; mức hưởng chính thức do Sở Nội vụ quyết định căn cứ hồ sơ và dữ liệu của cơ quan bảo hiểm xã hội.</div>
 <div class="calc">
  <form class="calc-form" id="calc" autocomplete="off" onsubmit="return false">
   <fieldset><legend><span>1</span> Hợp đồng và lý do nghỉ việc</legend>
    <label>Loại hợp đồng đã ký${sel("hd",[["dai","Không xác định thời hạn / xác định thời hạn từ 12 tháng"],["ngan","Có thời hạn từ đủ 01 tháng đến dưới 12 tháng"]])}</label>
    <label>Lý do chấm dứt hợp đồng${sel("ly",[["hop_phap","Hết hạn, thỏa thuận, công ty cho nghỉ, nghỉ đúng luật…"],["trai_luat","Tự ý nghỉ việc trái pháp luật"],["huu","Đang hưởng lương hưu hằng tháng"]])}</label>
   </fieldset>
   <fieldset><legend><span>2</span> Thời gian đóng bảo hiểm thất nghiệp</legend>
    <label>Số tháng đã đóng BHTN trong <b id="ky">${s.hd==="ngan"?36:24}</b> tháng trước khi nghỉ<input id="dk" data-c="dk" type="number" min="0" max="36" inputmode="numeric" placeholder="Ví dụ: 20" value="${esc(s.dk)}"></label>
    <label>Tổng số tháng đóng BHTN chưa hưởng <small>(gồm cả thời gian bảo lưu; để trống nếu bằng số trên)</small><input id="tong" data-c="tong" type="number" min="0" max="600" inputmode="numeric" placeholder="Ví dụ: 50" value="${esc(s.tong)}"></label>
   </fieldset>
   <fieldset><legend><span>3</span> Tiền lương tháng đóng BHTN (06 tháng cuối)</legend>
    <div class="seg" role="group" aria-label="Kiểu nhập lương"><button type="button" data-same="1" aria-pressed="${s.same}">Lương như nhau</button><button type="button" data-same="0" aria-pressed="${!s.same}">Lương khác nhau</button></div>
    ${s.same?`<label>Mức lương đóng BHTN mỗi tháng<span class="vnd"><input id="luong" data-c="luong" inputmode="numeric" placeholder="Ví dụ: 7.000.000" value="${esc(fmtIn(s.luong))}"><i>đ</i></span></label>`
    :`<div class="l6">${s.l6.map((v,i)=>`<label>Tháng ${["thứ 6","thứ 5","thứ 4","thứ 3","thứ 2","cuối"][i]}<span class="vnd"><input data-l6="${i}" inputmode="numeric" placeholder="0" value="${esc(fmtIn(v))}"><i>đ</i></span></label>`).join("")}</div>`}
    <label>Vùng lương tối thiểu nơi làm việc${sel("vung",[["I","Vùng I – 5.310.000 đ/tháng"],["II","Vùng II – 4.730.000 đ/tháng"],["III","Vùng III – 4.140.000 đ/tháng"],["IV","Vùng IV – 3.700.000 đ/tháng"]])}<small>Theo Nghị định 293/2025/NĐ-CP, áp dụng từ 01/01/2026. Dùng để xác định mức hưởng tối đa (05 lần).</small></label>
   </fieldset>
   <fieldset><legend><span>4</span> Ngày tháng <small>(không bắt buộc)</small></legend>
    <div class="two"><label>Ngày chấm dứt hợp đồng<input id="ngay_nghi" data-c="ngay_nghi" type="date" value="${esc(s.ngay_nghi)}"></label>
    <label>Ngày dự kiến nộp hồ sơ<input id="ngay_nop" data-c="ngay_nop" type="date" value="${esc(s.ngay_nop)}"></label></div>
   </fieldset>
   <button type="button" class="btn alt calc-reset" data-reset>↺ Nhập lại</button>
  </form>
  <aside class="calc-res" aria-live="polite"><div id="calc-out">${calcResultHTML()}</div></aside>
 </div>
 <div class="calc-info">
  <details><summary>Điều kiện hưởng trợ cấp thất nghiệp</summary>
   <ul>
    <li>Chấm dứt hợp đồng lao động/hợp đồng làm việc hoặc chấm dứt làm việc theo quy định (trừ trường hợp đơn phương chấm dứt trái pháp luật hoặc đang hưởng lương hưu hằng tháng).</li>
    <li>Đã đóng bảo hiểm thất nghiệp đủ 12 tháng trở lên trong 24 tháng trước khi chấm dứt hợp đồng; với hợp đồng từ đủ 01 tháng đến dưới 12 tháng: đủ 12 tháng trong 36 tháng.</li>
    <li>Nộp hồ sơ trong thời hạn 03 tháng kể từ ngày chấm dứt hợp đồng.</li>
    <li>Chưa tìm được việc làm sau 10 ngày làm việc kể từ ngày nộp hồ sơ.</li>
   </ul></details>
  <details><summary>Cách tính mức hưởng và thời gian hưởng</summary>
   <ul>
    <li><b>Mức hưởng hằng tháng = 60% × bình quân tiền lương tháng đóng BHTN của 06 tháng liền kề trước khi thất nghiệp</b>. Nếu những tháng cuối bị gián đoạn, lấy bình quân 06 tháng đã đóng gần nhất trước khi chấm dứt hợp đồng (Điều 15 Nghị định 374/2025/NĐ-CP).</li>
    <li>Mức hưởng tối đa không quá 05 lần mức lương tối thiểu vùng tại thời điểm chấm dứt hợp đồng.</li>
    <li>Đóng đủ 12 – 36 tháng: hưởng 03 tháng; sau đó cứ đóng đủ thêm 12 tháng được hưởng thêm 01 tháng; tối đa 12 tháng. Số tháng lẻ chưa tính được bảo lưu.</li>
    <li>Tháng hưởng tính theo tháng dương lịch: từ ngày bắt đầu hưởng đến ngày đó của tháng sau trừ 01 ngày.</li>
   </ul></details>
  <details><summary>Quyền lợi và trách nhiệm của người lao động khi hưởng trợ cấp thất nghiệp</summary>
   <p><b>Quyền lợi</b></p>
   <ul>
    <li>Được hưởng trợ cấp thất nghiệp hằng tháng theo quyết định của Sở Nội vụ khi đủ điều kiện.</li>
    <li>Được cơ quan bảo hiểm xã hội đóng bảo hiểm y tế từ quỹ bảo hiểm thất nghiệp trong thời gian hưởng trợ cấp.</li>
    <li>Được tư vấn, giới thiệu việc làm miễn phí tại Trung tâm Dịch vụ việc làm.</li>
    <li>Được hỗ trợ đào tạo, bồi dưỡng, nâng cao trình độ kỹ năng nghề theo quy định.</li>
    <li>Được bảo lưu thời gian đóng bảo hiểm thất nghiệp chưa hưởng (hoặc khi bị chấm dứt hưởng trong một số trường hợp) để tính cho lần hưởng sau.</li>
    <li>Được khiếu nại, tố cáo về bảo hiểm thất nghiệp theo quy định của pháp luật.</li>
   </ul>
   <p><b>Trách nhiệm</b></p>
   <ul>
    <li>Kê khai trung thực, đầy đủ thông tin và nộp hồ sơ đúng thời hạn.</li>
    <li>Trực tiếp đến nhận quyết định hưởng và nhận tiền trợ cấp theo lịch hẹn; quá thời hạn mà không đến nhận được coi là không có nhu cầu hưởng.</li>
    <li>Thông báo hằng tháng về việc tìm kiếm việc làm với Trung tâm Dịch vụ việc làm trong thời gian hưởng trợ cấp theo lịch hẹn.</li>
    <li>Thông báo kịp thời khi có việc làm, thực hiện nghĩa vụ quân sự/công an, đi học từ 12 tháng trở lên, ra nước ngoài định cư hoặc thuộc các trường hợp chấm dứt hưởng khác.</li>
    <li>Tham gia tư vấn, giới thiệu việc làm, đào tạo nghề khi được Trung tâm Dịch vụ việc làm giới thiệu; không từ chối việc làm phù hợp không có lý do chính đáng.</li>
    <li>Hoàn trả số tiền trợ cấp đã nhận không đúng quy định (nếu có).</li>
   </ul>
  </details>
  <details><summary>Hồ sơ và nơi nộp</summary>
   <ul>
    <li>Đề nghị hưởng trợ cấp thất nghiệp theo <b>Mẫu số 10</b> ban hành kèm theo Nghị định 374/2025/NĐ-CP.</li>
    <li>Bản chính hoặc bản sao có chứng thực (hoặc bản điện tử) giấy tờ xác nhận chấm dứt hợp đồng: hợp đồng hết hạn, quyết định thôi việc, thông báo/thỏa thuận chấm dứt hợp đồng…</li>
    <li>Sổ bảo hiểm xã hội.</li>
    <li>Nộp trực tiếp tại Trung tâm Dịch vụ việc làm tỉnh Quảng Trị hoặc qua Cổng Dịch vụ công Quốc gia. Nếu không còn nhu cầu hưởng, nộp đề nghị không hưởng (Mẫu số 11) trong 10 ngày làm việc kể từ ngày nộp hồ sơ.</li>
    <li><b>Phòng Bảo hiểm thất nghiệp</b> – Điện thoại: <a href="tel:02333565568">02333 565 568</a> – <a href="tel:02326250990">02326 250 990</a> – Hotline 24/7: <a href="tel:0914407368">0914 407 368</a> (Chuyên viên).</li>
   </ul>
   <div class="row"><a class="btn" href="https://dichvucong.gov.vn" target="_blank" rel="noopener">Cổng Dịch vụ công Quốc gia</a><a class="btn yt" href="https://www.youtube.com/watch?v=zlSMtS8ZU-w" target="_blank" rel="noopener">▶ Video hướng dẫn nộp hồ sơ</a><a class="btn alt" href="#docs">Xem văn bản, biểu mẫu</a></div>
   <div class="calc-video"><iframe src="https://www.youtube-nocookie.com/embed/zlSMtS8ZU-w" title="Video hướng dẫn nộp hồ sơ hưởng trợ cấp thất nghiệp qua Cổng Dịch vụ công Quốc gia" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
  </details>
 </div>`}

function calcRefresh(){const o=document.getElementById("calc-out");if(o)o.innerHTML=calcResultHTML();const k=document.getElementById("ky");if(k)k.textContent=CALC.hd==="ngan"?36:24}
function bindBhtn(){
 const f=document.getElementById("calc");if(!f)return;
 f.querySelectorAll("[data-c]").forEach(el=>{const ev=el.tagName==="SELECT"||el.type==="date"?"change":"input";el.addEventListener(ev,()=>{
  if(el.id==="luong"){const p=el.value.length-el.selectionStart;el.value=fmtIn(el.value);const c=Math.max(0,el.value.length-p);try{el.setSelectionRange(c,c)}catch(e){}}
  CALC[el.dataset.c]=el.value;calcRefresh()});if(ev==="change"&&el.type==="date")el.addEventListener("input",()=>{CALC[el.dataset.c]=el.value;calcRefresh()})});
 f.querySelectorAll("[data-l6]").forEach(el=>el.addEventListener("input",()=>{const p=el.value.length-el.selectionStart;el.value=fmtIn(el.value);const c=Math.max(0,el.value.length-p);try{el.setSelectionRange(c,c)}catch(e){}CALC.l6[+el.dataset.l6]=el.value;calcRefresh()}));
 f.querySelectorAll("[data-same]").forEach(b=>b.onclick=()=>{const v=b.dataset.same==="1";if(v===CALC.same)return;
  if(!v&&CALC.luong)CALC.l6=CALC.l6.map(x=>x||CALC.luong);
  if(v&&!CALC.luong){const a=CALC.l6.map(num).filter(Boolean);if(a.length)CALC.luong=String(Math.round(a.reduce((x,y)=>x+y,0)/6))}
  CALC.same=v;render()});
 const rs=f.querySelector("[data-reset]");if(rs)rs.onclick=()=>{Object.assign(CALC,{hd:"dai",ly:"hop_phap",dk:"",tong:"",same:true,luong:"",l6:["","","","","",""],vung:"III",ngay_nghi:"",ngay_nop:""});render()};
 const out=document.getElementById("calc-out");
 if(out)out.addEventListener("click",e=>{if(!e.target.closest("[data-ask-calc]"))return;const r=calcResult();
  const q=`Tôi vừa dùng công cụ tính thử trợ cấp thất nghiệp: loại hợp đồng "${CALC.hd==="ngan"?"từ 1 đến dưới 12 tháng":"từ 12 tháng trở lên/không xác định thời hạn"}", đóng BHTN ${num(CALC.dk)} tháng trong ${r.ky} tháng gần nhất, tổng ${r.total} tháng chưa hưởng, lương bình quân 6 tháng ${money(r.avg||0)}, vùng ${CALC.vung}. Kết quả: ${money(r.monthly||0)}/tháng trong ${r.dur?r.dur.m:0} tháng. Hãy giải thích kết quả và cho tôi biết cần chuẩn bị hồ sơ gì.`;
  if(window.ChatBot)window.ChatBot.open(q)})}
