const $=id=>document.getElementById(id);
const MONTHS=['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const NOW=new Date().getMonth()+1;
const inSeason=(it,m=NOW)=>{
  if(!it.months)return false;
  const [a,b]=it.months.split('-').map(Number);
  return a<=b?m>=a&&m<=b:m>=a||m<=b;
};
// البحث: نوحّدو الهمزات والتاء المربوطة والحركات
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ڨڤ]/g,'ق').trim();

let favs=new Set();
try{favs=new Set(JSON.parse(localStorage.getItem('favs'))||[])}catch{}
const saveFavs=()=>{try{localStorage.setItem('favs',JSON.stringify([...favs]))}catch{}};

/* ---------- القائمة ---------- */
let filter='all',current=null,homeScroll=0;
function renderGrid(){
  const q=norm($('q').value);
  const list=ITEMS.filter(i=>(!q||norm(i.name+' '+i.alias).includes(q))&&
    (filter==='all'||(filter==='now'?inSeason(i):filter==='scan'?i.scan:filter==='fav'?favs.has(i.id):i.cat===filter)))
    .sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  $('grid').innerHTML=list.map(i=>`<a href="#${i.id}" style="--c:${i.color}">${i.emoji?`<span aria-hidden="true">${i.emoji}</span>`:`<span class="dot" aria-hidden="true">${i.name[0]}</span>`}${i.name}</a>`).join('');
  $('count').textContent=list.length?`${list.length} منتوج`:filter==='fav'&&!q?'ما عندك حتى مفضلة. حل منتوج وانزل على «زيدها للمفضلة».':'ما لقينا شي. جرب اسم آخر ولا ارجع لـ «الكل».';
}
$('q').oninput=renderGrid;
$('filters').onclick=e=>{
  const f=e.target.dataset.f;if(!f)return;filter=f;
  for(const b of $('filters').children)b.setAttribute('aria-pressed',b===e.target);
  renderGrid();
};

/* ---------- صفحة المنتوج ---------- */
function paintFav(){
  const on=favs.has(current.id);
  $('fav').setAttribute('aria-pressed',on);
  $('fav').textContent=on?'في المفضلة':'زيدها للمفضلة';
}
$('fav').onclick=()=>{favs.has(current.id)?favs.delete(current.id):favs.add(current.id);saveFavs();paintFav()};
function route(){
  const it=ITEMS.find(i=>i.id===location.hash.slice(1));
  stop();
  if(!current)homeScroll=scrollY;
  current=it||null;
  $('home').hidden=!!it;$('item').hidden=!it;
  if(!it){document.title='طايب ولا لا؟';renderGrid();scrollTo(0,homeScroll);return}
  document.title=it.name+' | طايب ولا لا؟';
  $('name').textContent=(it.emoji?it.emoji+' ':'')+it.name;
  $('season').textContent=!it.months?'ما عندوش موسم محدد عندنا.':it.months==='1-12'?'موجودة طول العام.':inSeason(it)?'في وقتها توّا.':'موش في وقتها توّا.';
  $('months').innerHTML=MONTHS.map((m,k)=>`<i class="${inSeason(it,k+1)?'on':''} ${k+1===NOW?'cur':''}" title="${m}">${k+1}</i>`).join('');
  $('months').hidden=!it.months;
  $('note').hidden=!it.note;$('note').textContent=it.note||'';
  $('signs').innerHTML=it.signs.map(s=>`<label><input type="checkbox"><span>${s}</span></label>`).join('');
  $('verdict').textContent='';
  $('bad').textContent=it.bad;$('store').textContent=it.store;
  $('ripens').textContent=it.ripens===1?'تزيد تطيب بعد القطفان.':it.ripens===0?'ما تزيدش تطيب بعد القطفان، اشريها طايبة.':'';
  $('scan').hidden=!it.scan;
  img=pt=null;cv.hidden=true;out.hidden=true;$('err').hidden=true;
  paintFav();scrollTo(0,0);$('name').focus({preventScroll:true});
}
$('signs').onchange=()=>{
  const all=$('signs').querySelectorAll('input').length,n=$('signs').querySelectorAll(':checked').length;
  $('verdict').textContent=!n?'':n/all>=.75?'علامات باهية برشا، خوذها.':n/all>=.5?'لا بأس، أما قارنها بوحدة أخرى.':'العلامات ضعيفة، شوف غيرها.';
};

/* ---------- فحص اللون ---------- */
const C={green:['أخضر','#5f9e2f'],yellow:['أصفر','#e8c21c'],orange:['برتقالي','#e8771e'],red:['أحمر','#c8321f'],purple:['بنفسجي','#6e2f6b'],brown:['بني وغامق','#5d3b22']};
function colour(r,g,b){
  const max=Math.max(r,g,b),d=max-Math.min(r,g,b),v=max/255,s=max?d/max:0;
  if(v<.22)return 'brown';
  if(s<.28)return null;
  let h=max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d;h=(h*60+360)%360;
  if(h>=170&&h<260)return null;
  if(h>=260&&h<330)return 'purple';
  if(h>=62&&h<170)return 'green';
  if(h<16||h>=330)return v<.35?'brown':'red';
  if(v<.55)return 'brown';
  return h<40?'orange':'yellow';
}
// يرجع null كان اللون ما ينطبقش على المنتوج هذا
function measure(data,keep){
  const w=current.scan.w,n={};let used=0,all=0,sum=0;
  for(let i=0;i<data.length;i+=4){
    if(keep&&!keep(i/4))continue;
    all++;const k=colour(data[i],data[i+1],data[i+2]);
    if(k&&k in w){n[k]=(n[k]||0)+1;sum+=w[k];used++}
  }
  if(used<all*.4)return null;
  const score=sum/used;
  return {score,stage:current.scan.s.find(s=>score<=s[0]+1e-9),p:Object.fromEntries(Object.entries(n).map(([k,c])=>[k,c/used]))};
}

const cv=$('c'),x=cv.getContext('2d',{willReadFrequently:true}),out=$('out');
let img=null,pt=null,pick=0;
function analyse(){
  x.drawImage(img,0,0,cv.width,cv.height);
  const {x:cx,y:cy,r}=pt,x0=Math.max(0,cx-r|0),y0=Math.max(0,cy-r|0);
  const w=Math.min(cv.width,cx+r|0)-x0,h=Math.min(cv.height,cy+r|0)-y0;
  const res=measure(x.getImageData(x0,y0,w,h).data,i=>(x0+i%w-cx)**2+(y0+Math.floor(i/w)-cy)**2<=r*r);
  x.lineWidth=4;x.strokeStyle='#fff';x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();
  out.hidden=false;
  if(!res){out.textContent='ما لقيتش لون واضح. انزل على وسط الحبة، ولا عاود صوّر في ضو خير.';return}
  const keys=Object.keys(C).filter(k=>res.p[k]>=.01);
  out.innerHTML=`<h3>${res.stage[1]}</h3><div class="bar">${keys.map(k=>`<i style="background:${C[k][1]};flex:${res.p[k]}"></i>`).join('')}</div><p>${keys.map(k=>C[k][0]+' '+Math.round(res.p[k]*100)+'%').join('، ')}</p><p>${res.stage[2]}</p>`;
}
const fail=t=>{out.hidden=false;out.textContent=t};
document.querySelectorAll('input[type=file]').forEach(f=>f.onchange=()=>{
  const file=f.files[0];f.value='';if(!file)return;
  const id=++pick,url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{
    URL.revokeObjectURL(url);if(id!==pick)return;
    stop();img=im;pt=null;out.hidden=true;
    const s=Math.min(1,800/Math.max(im.width,im.height));
    cv.width=im.width*s;cv.height=im.height*s;cv.hidden=false;
    x.drawImage(im,0,0,cv.width,cv.height);
  };
  im.onerror=()=>{URL.revokeObjectURL(url);fail('التصويرة ما تحلتش. جرب JPG ولا PNG.')};
  im.src=url;
});
cv.onclick=e=>{
  const b=cv.getBoundingClientRect(),s=cv.width/b.width;
  pt={x:(e.clientX-b.left)*s,y:(e.clientY-b.top)*s,r:Math.min(cv.width,cv.height)*.1};
  analyse();
};

/* ---------- الكاميرا لايف ---------- */
const v=$('v'),sm=document.createElement('canvas'),sx=sm.getContext('2d',{willReadFrequently:true});
sm.width=sm.height=64;
let stream=null,timer=0,pos=null,session=0,starting=false;
function stop(){
  session++;pick++;starting=false;
  clearInterval(timer);if(stream)stream.getTracks().forEach(t=>t.stop());
  stream=null;$('live').hidden=true;$('go').textContent='شغّل الكاميرا';
}
function tick(){
  const w=v.videoWidth,h=v.videoHeight;if(!w)return;
  const side=Math.min(w,h)*.2;
  sx.drawImage(v,(w-side)/2,(h-side)/2,side,side,0,0,64,64);
  const res=measure(sx.getImageData(0,0,64,64).data);
  if(!res){$('needle').hidden=true;$('lt').textContent='حط الحبة وسط الدائرة';pos=null;return}
  pos=pos===null?res.score:pos*.7+res.score*.3;
  $('needle').hidden=false;$('needle').style.left=pos*100+'%';
  $('lt').textContent=current.scan.s.find(s=>pos<=s[0]+1e-9)[1];
}
$('go').onclick=async()=>{
  if(stream){stop();return}
  if(starting)return;starting=true;$('err').hidden=true;
  const mine=++session;
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    if(mine!==session){s.getTracks().forEach(t=>t.stop());return}
    stream=s;v.srcObject=s;await v.play();
    if(mine!==session)return;
    $('live').hidden=false;$('go').textContent='وقّف الكاميرا';pos=null;
    timer=setInterval(tick,200);
  }catch{
    if(mine!==session)return;
    stop();$('err').hidden=false;
    $('err').textContent='الكاميرا ما تخدمش. اسمح للمتصفح يستعملها، ولا استعمل التصاور لوطة.';
  }finally{if(mine===session)starting=false}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
addEventListener('hashchange',route);
route();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
