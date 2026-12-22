const $=id=>document.getElementById(id),cv=$('c'),x=cv.getContext('2d',{willReadFrequently:true}),out=$('out');
let kind='tom',img=null,pt=null;
const C={green:['خضرا','#5f9e2f'],yellow:['صفرا','#e8c21c'],orange:['برتقالي','#e8771e'],red:['حمرا','#c8321f'],brown:['بني وغامق','#5d3b22']};
function colour(r,g,b){
  const max=Math.max(r,g,b),d=max-Math.min(r,g,b),v=max/255,s=max?d/max:0;
  if(v<.22)return kind==='ban'?'brown':null;
  if(s<.28)return null;
  let h=max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d;h=(h*60+360)%360;
  if(h>=170&&h<330)return null;
  if(kind==='ban'){
    if(h>=62)return 'green';
    if(h<35||v<.5)return 'brown';
    return 'yellow';
  }
  if(h>=55&&h<170)return 'green';
  return h<16||h>=330?'red':'orange';
}
function verdict(p){
  const g=p.green||0,r=p.red||0;
  if(kind==='ban'){
    if((p.brown||0)>=.35)return ['طايبة برشا','كولها اليوم، ولا استعملها في العصير والكيك.'];
    if(g>=.35)return ['مازالت ما طابتش','خليها يومين ولا ثلاثة خارج الفريجيدار.'];
    return ['طايبة','باهية للماكلة توّا.'];
  }
  if(r>=.7)return ['طايبة','كولها في النهارات الجاية.'];
  if(g>=.6)return ['مازالت ما طابتش',kind==='str'?'الفراولو ما يزيدش يطيب بعد القطفان، اختار وحدة حمرا.':'خليها في بلاصة دافية بعيدة على الشمس المباشرة.'];
  return ['نص طياب',kind==='str'?'اختار وحدة أحمر من هكا.':'خليها يوم ولا يومين برا.'];
}
function draw(){
  x.drawImage(img,0,0,cv.width,cv.height);
  if(!pt)return;
  x.lineWidth=4;x.strokeStyle='#fff';x.beginPath();x.arc(pt.x,pt.y,pt.r,0,7);x.stroke();
}
function analyse(){
  if(!img||!pt)return;
  x.drawImage(img,0,0,cv.width,cv.height);
  const {x:cx,y:cy,r}=pt,x0=Math.max(0,cx-r|0),y0=Math.max(0,cy-r|0);
  const w=Math.min(cv.width,cx+r|0)-x0,h=Math.min(cv.height,cy+r|0)-y0;
  const d=x.getImageData(x0,y0,w,h).data,n={};let used=0,all=0;
  for(let i=0;i<d.length;i+=4){
    const px=x0+(i/4)%w,py=y0+Math.floor(i/4/w);
    if((px-cx)**2+(py-cy)**2>r*r)continue;
    all++;const k=colour(d[i],d[i+1],d[i+2]);
    if(k){n[k]=(n[k]||0)+1;used++}
  }
  draw();out.hidden=false;
  if(used<all*.4){out.textContent='ما لقيتش لون واضح. انزل على وسط الحبة، ولا عاود صوّر في ضو خير.';return}
  const p={};for(const k in n)p[k]=n[k]/used;
  const [t,a]=verdict(p);
  const keys=Object.keys(C).filter(k=>p[k]>=.01);
  out.innerHTML=`<h2>${t}</h2><div class="bar">${keys.map(k=>`<i style="background:${C[k][1]};flex:${p[k]}"></i>`).join('')}</div><p>${keys.map(k=>C[k][0]+' '+Math.round(p[k]*100)+'%').join('، ')}</p><p>${a}</p>`;
}
document.querySelectorAll('input[type=file]').forEach(f=>f.onchange=()=>{
  const file=f.files[0];f.value='';if(!file)return;
  const rd=new FileReader();
  rd.onload=()=>{
    const im=new Image();
    im.onload=()=>{
      img=im;const s=Math.min(1,800/Math.max(im.width,im.height));
      cv.width=im.width*s;cv.height=im.height*s;cv.hidden=false;pt=null;out.hidden=true;
      $('hint').textContent='انزل بصبعك على وسط الحبة.';draw();
    };
    im.onerror=()=>{out.hidden=false;out.textContent='التصويرة ما تحلتش. جرب JPG ولا PNG.'};
    im.src=rd.result;
  };
  rd.readAsDataURL(file);
});
cv.onclick=e=>{
  const b=cv.getBoundingClientRect(),s=cv.width/b.width;
  pt={x:(e.clientX-b.left)*s,y:(e.clientY-b.top)*s,r:Math.min(cv.width,cv.height)*.1};
  analyse();
};
const v=$('v'),sm=document.createElement('canvas'),sx=sm.getContext('2d',{willReadFrequently:true});
sm.width=sm.height=64;
let stream=null,timer=0,pos=null,starting=false;
function stop(){
  clearInterval(timer);if(stream)stream.getTracks().forEach(t=>t.stop());
  stream=null;$('live').hidden=true;$('go').textContent='شغّل الكاميرا لايف';
}
function tick(){
  const w=v.videoWidth,h=v.videoHeight;if(!w)return;
  const side=Math.min(w,h)*.2;
  sx.drawImage(v,(w-side)/2,(h-side)/2,side,side,0,0,64,64);
  const d=sx.getImageData(0,0,64,64).data,n={};let used=0;
  for(let i=0;i<d.length;i+=4){const k=colour(d[i],d[i+1],d[i+2]);if(k){n[k]=(n[k]||0)+1;used++}}
  if(used<1600){$('needle').hidden=true;$('lt').textContent='حط الحبة وسط الدائرة';pos=null;return}
  const p={};for(const k in n)p[k]=n[k]/used;
  const now=kind==='ban'?(p.yellow||0)*.55+(p.brown||0):(p.orange||0)*.5+(p.red||0);
  pos=pos===null?now:pos*.7+now*.3;
  $('needle').hidden=false;$('needle').style.left=pos*100+'%';
  $('lt').textContent=verdict(p)[0];
}
function paint(){$('gauge').style.background=kind==='ban'?'linear-gradient(90deg,#5f9e2f,#e8c21c 55%,#5d3b22)':'linear-gradient(90deg,#5f9e2f,#e8771e 50%,#c8321f)'}
$('go').onclick=async()=>{
  if(stream){stop();return}
  if(starting)return;starting=true;$('err').hidden=true;
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    v.srcObject=stream;await v.play();
    if(kind==='mel'){stop();return}
    $('live').hidden=false;$('go').textContent='وقّف الكاميرا';pos=null;paint();
    timer=setInterval(tick,200);
  }catch(e){
    stop();$('err').hidden=false;
    $('err').textContent='الكاميرا لايف ما تخدمش هوني. اسمح للمتصفح يستعمل الكاميرا، ولا استعمل التصاور لوطة.';
  }finally{starting=false}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
$('kinds').onclick=e=>{
  const k=e.target.dataset.k;if(!k)return;kind=k;
  for(const b of $('kinds').children)b.setAttribute('aria-pressed',b===e.target);
  $('melon').hidden=k!=='mel';$('photo').hidden=k==='mel';if(k==='mel')stop();pos=null;paint();analyse();
};
$('melon').onchange=()=>{
  const n=$('melon').querySelectorAll(':checked').length;
  $('mv').textContent=!n?'':n>=3?'علامات باهية، الغالب طايبة.':n===2?'ممكن، أما قارنها بوحدة أخرى.':'العلامات ضعيفة، شوف غيرها.';
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
