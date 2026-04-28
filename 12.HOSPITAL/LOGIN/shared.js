/* ═══════════════════════════════════════════════════════
   HOPES System — Shared JavaScript
═══════════════════════════════════════════════════════ */

/* ── Shared page helper functions ── */
/* No sidebar active link logic required for top-nav only layout. */

/* ── Calendar renderer ── */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
let calDate=new Date(2026,2,1);
const EVENT_DAYS=[3,7,10,12,15,18,20,22,25,28];

function renderCalendar(){
  const grid=document.getElementById('calGrid');
  const label=document.getElementById('calMonthLabel');
  if(!grid||!label) return;
  label.textContent=MONTHS[calDate.getMonth()]+' '+calDate.getFullYear();
  const days=['Su','Mo','Tu','We','Th','Fr','Sa'];
  let html=days.map(d=>`<div class="cal-day-name">${d}</div>`).join('');
  const firstDay=new Date(calDate.getFullYear(),calDate.getMonth(),1).getDay();
  const totalDays=new Date(calDate.getFullYear(),calDate.getMonth()+1,0).getDate();
  const prevDays=new Date(calDate.getFullYear(),calDate.getMonth(),0).getDate();
  const today=new Date();
  for(let i=0;i<firstDay;i++) html+=`<div class="cal-cell other-month">${prevDays-firstDay+1+i}</div>`;
  for(let d=1;d<=totalDays;d++){
    const isT=d===today.getDate()&&calDate.getMonth()===today.getMonth()&&calDate.getFullYear()===today.getFullYear();
    const ev=EVENT_DAYS.includes(d);
    html+=`<div class="cal-cell${isT?' today':''}${ev?' has-event':''}" onclick="selectDay(this)">${d}</div>`;
  }
  const rem=42-firstDay-totalDays;
  for(let i=1;i<=rem;i++) html+=`<div class="cal-cell other-month">${i}</div>`;
  grid.innerHTML=html;
}
function selectDay(el){
  document.querySelectorAll('#calGrid .cal-cell').forEach(c=>c.classList.remove('selected'));
  el.classList.add('selected');
}
function changeMonth(dir){
  calDate.setMonth(calDate.getMonth()+dir);
  renderCalendar();
}

/* ── Time slot selection ── */
function initTimeSlots(){
  document.querySelectorAll('.time-slot:not(.booked)').forEach(s=>{
    s.addEventListener('click',()=>{
      document.querySelectorAll('.time-slot').forEach(x=>x.classList.remove('selected'));
      s.classList.add('selected');
    });
  });
}

/* ── Star rating ── */
function initStarRating(id){
  const el=document.getElementById(id);
  if(!el) return;
  el.addEventListener('click',e=>{
    const rect=el.getBoundingClientRect();
    const n=Math.ceil(((e.clientX-rect.left)/rect.width)*5);
    el.textContent='★'.repeat(n)+'☆'.repeat(5-n);
  });
}

/* auto-init on load */
document.addEventListener('DOMContentLoaded',()=>{
  renderCalendar();
  initTimeSlots();
  initStarRating('starRating');
});
