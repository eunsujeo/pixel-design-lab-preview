import { createAnimator, loadMascot, mascotStatus, SETTINGS } from './animation.js';
import { mountDataPanel } from './metrics.js';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
const storage = {
  read(key) { try { return localStorage.getItem(key); } catch { return null; } },
  write(key,value) { try { localStorage.setItem(key,value); } catch { /* Optional preference. */ } },
};
const icons = {
 sun:['0001000','0100010','0011100','1011101','0011100','0100010','0001000'],
 moon:['0011100','0110000','1100000','1100000','1110001','0111110','0011100'],
 arrow:['0001000','0000100','0000010','1111111','0000010','0000100','0001000'],
 sample:['1111111','1000001','1011101','1010101','1011101','1000001','1111111'],
 wallet:['0011110','0110010','1111111','1000001','1011011','1011111','1000001','1111111'],
 pulse:['00000000','00011000','00011000','01010100','10100111','00000000','11111111'],
 shelf:['1110110','1010101','1010101','1110101','1010101','1110111','0000000'],
 reload:['0011100','0110010','1100001','1100111','1000000','0100010','0011100'],
 info:['0011100','0111110','1110111','1111111','1110111','0110110','0011100'],
 tick:['0000001','0000011','1000110','1101100','0111000','0010000','0000000'],
 error:['0011100','0111110','1110111','1110111','1111111','0110110','0011100'],
 loading:['0011100','0110000','1100000','1000000','1100011','0110110','0011100'],
 search:['0111000','1101100','1000100','1101100','0111100','0000110','0000011'],
 box:['0000000','0111110','0100010','1000001','1110111','1000001','1111111'],
 deposit:['0001000','0001000','0101010','0011100','0001000','1000001','1111111'],
 chip:['0101010','1111111','0100010','1101011','0100010','1111111','0101010'],
 paper:['1111100','1000110','1000111','1011101','1000001','1011101','1111111'],
};
const maskCache=new Map();
function icon(node,key){
  if(!maskCache.has(key)){
    const cv=document.createElement('canvas'),rows=icons[key];
    cv.width=rows[0].length*4;cv.height=rows.length*4;
    const g=cv.getContext('2d');
    rows.forEach((row,y)=>Array.from(row).forEach((value,x)=>{
      if(value==='1')g.fillRect(x*4,y*4,4,4);
    }));
    maskCache.set(key,'url("'+cv.toDataURL()+'")');
  }
  node.style.setProperty('--icon',maskCache.get(key));
}
all('[data-icon]').forEach(el=>icon(el,el.dataset.icon));

// A sign cut on a 12-row grid. Every letter gets its own bearings at the native size.
const letters={
 P:['11111100','11000110','11000011','11000011','11000011','11000110','11111100','11000000','11000000','11000000','11000000','11000000'],
 i:['11','11','00','00','11','11','11','11','11','11','11','11'],
 x:['0000000','0000000','0000000','0000000','1100011','1100011','0110110','0011100','0011100','0110110','1100011','1100011'],
 e:['0000000','0000000','0000000','0000000','0111110','1100011','1100011','1111111','1100000','1100000','1111110','0111110'],
 l:['110','110','110','110','110','110','110','110','110','110','110','011'],
 C:['001111110','011111111','111000011','110000000','110000000','110000000','110000000','110000000','110000000','111000011','011111111','001111110'],
 o:['0000000','0000000','0000000','0000000','0111110','1100011','1100011','1100011','1100011','1100011','1100011','0111110'],
 m:['000000000','000000000','000000000','000000000','111101110','110111011','110011011','110011011','110011011','110011011','110011011','110011011'],
 n:['0000000','0000000','0000000','0000000','1111110','1100011','1100011','1100011','1100011','1100011','1100011','1100011'],
 s:['0000000','0000000','0000000','0000000','0111111','1100000','1100000','0111110','0000011','0000011','1111110','1111100'],
 '.':['00','00','00','00','00','00','00','00','00','00','11','11'],
};
function titleArt(){
  const el=$('#hero-title'),small=matchMedia('(max-width:680px)').matches;
  const words=['Pixel','Commons.'].map(word=>{
    const cv=document.createElement('canvas'),palette=getComputedStyle(root);
    cv.className='hero-word';cv.setAttribute('aria-hidden','true');
    cv.width=Array.from(word).reduce((w,ch)=>w+letters[ch][0].length+1,1);
    cv.height=14;
    const g=cv.getContext('2d');
    function print(dx,dy,shadow){
      let x=0;
      for(const ch of word){
        g.fillStyle=palette.getPropertyValue(shadow?'--hero-shadow':(ch==='.'?'--hero-dot':'--hero-ink'));
        letters[ch].forEach((r,y)=>Array.from(r).forEach((bit,i)=>{if(bit==='1')g.fillRect(x+i+dx,y+dy,1,1);}));
        x+=letters[ch][0].length+1;
      }
    }
    print(1,1,true);print(0,0,false);
    return cv;
  });
  const width=$('.hero-copy').clientWidth;
  const limit=small?4:(matchMedia('(max-width:900px)').matches?5:7);
  const scale=Math.max(1,Math.min(limit,Math.floor((width-(small?8:0))/(small?words[0].width+words[1].width:words[1].width))));
  words.forEach(cv=>{cv.style.width=cv.width*scale+'px';cv.style.height=cv.height*scale+'px';});
  const spoken=document.createElement('span');spoken.className='sr';spoken.textContent='Pixel Commons';
  el.classList.add('lettered');
  el.replaceChildren(spoken,...words);
}

const pref={ theme:storage.read(SETTINGS.theme)||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'),
  visible:storage.read(SETTINGS.visible)!=='false',outline:storage.read(SETTINGS.outline)==='true' };
let edition='current',heroClip='idle',helperClip='idle',asset,hero,helper,artRequest=0;
let activeMotion='hero',heroInView=false,helperInView=false,heroHeld=false;
const motionPreference=matchMedia('(prefers-reduced-motion:reduce)');
function syncHeroPlayback(){
  if(!hero||!pref.visible||motionPreference.matches)return;
  if(!heroInView || (activeMotion==='helper'&&helperInView))hero.pause();
  else if(!heroHeld)hero.play();
}
const visibleSlots=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.target.id==='hero-actor')heroInView=entry.isIntersecting;
    else helperInView=entry.isIntersecting;
  }
  syncHeroPlayback();
});
visibleSlots.observe($('#hero-actor'));visibleSlots.observe($('#helper-actor'));
const effectiveOutline=()=>pref.theme==='dark'&&pref.outline;
const legacyMap={walking:'walk',searching:'thinking',error:'thinking',sleeping:'idle'};
function available(id){
  const mapped=edition==='former'?(legacyMap[id]||id):id;
  return asset?.clips[mapped]?mapped:'idle';
}
function setHelperClip(next){
  helperClip=next;
  const animate=!['idle','thinking'].includes(next);
  if(animate){activeMotion='helper';syncHeroPlayback();}
  else if(activeMotion==='helper'){activeMotion='hero';syncHeroPlayback();}
  helper?.setClip(available(next),{autoplay:pref.visible&&animate});
}
function setHeroClip(userAction=false){
  if(!asset)return;
  if(userAction){
    activeMotion='hero';
    helper?.setClip(available(helperClip),{autoplay:false});
  }
  heroHeld=false;
  hero?.setClip(available(heroClip),{autoplay:pref.visible&&(activeMotion==='hero'||!helperInView)});
  $('#hero-actor').setAttribute('aria-label',(edition==='current'?'CHAR-03R 대표 원화':'CHAR-02 이전 원화')+' · '+$('#hero-motion').selectedOptions[0].textContent);
  $('#open-motion').href='motion.html?state='+encodeURIComponent(heroClip);
}
function fit(){
  titleArt();
  if(!asset)return;
  const size=64,zoom=matchMedia('(max-width:680px)').matches?2:3;
  const cv=$('#hero-actor');
  cv.style.setProperty('--display',size*zoom+'px');
  $('.character-ground').style.setProperty('--shadow-size',(size*zoom*.24).toFixed(0)+'px');
  cv.style.setProperty('--sole',asset.baselines[size]*zoom+'px');
}
async function mountArt(){
  const request=++artRequest;
  hero?.destroy();helper?.destroy();hero=helper=asset=null;
  $('#hero-actor').hidden=true;$('#helper-actor').hidden=true;
  const note=$('#hero-note');
  note.textContent=pref.visible?mascotStatus(null):'캐릭터 표시 꺼짐';
  note.hidden=!pref.visible;
  try{
    const model=await loadMascot(edition==='former'?new URL('../CHAR-02/art/manifest.json',location.href):undefined);
    if(request!==artRequest)return;
    asset=model;
    const opt={enabled:pref.visible,outline:effectiveOutline()};
    hero=createAnimator($('#hero-actor'),asset,{...opt,size:64,clip:available(heroClip),autoplay:pref.visible&&activeMotion==='hero',onChange(info){
      if(request!==artRequest)return;
      note.hidden=info.ready||!pref.visible;
      if(!note.hidden)note.textContent=mascotStatus(info.error);
      if(info.ready&&info.enabled&&!info.playing&&info.frame===info.count-1&&!asset.clips[info.clip]?.loop)heroHeld=true;
    }});
    helper=createAnimator($('#helper-actor'),asset,{...opt,size:32,clip:available(helperClip),autoplay:pref.visible&&activeMotion==='helper',onChange(info){
      if(request!==artRequest||activeMotion!=='helper'||!info.ready||!info.enabled)return;
      if(!info.playing&&info.frame===info.count-1&&!asset.clips[info.clip]?.loop){
        activeMotion='hero';
        queueMicrotask(syncHeroPlayback);
      }
    }});
    fit();setHeroClip();
  }catch(error){
    if(request!==artRequest)return;
    note.hidden=!pref.visible;
    note.textContent=mascotStatus(error);
  }
}
function applyPrefs(){
  root.dataset.theme=pref.theme;
  const dark=pref.theme==='dark',button=$('#theme');
  button.setAttribute('aria-pressed',String(dark));button.querySelector('span').textContent=dark?'어둡게':'밝게';
  icon(button.querySelector('i'),dark?'moon':'sun');
  $('#visible').checked=pref.visible;$('#outline').checked=effectiveOutline();
  $('#outline').closest('label').hidden=!dark;
  titleArt();
}
async function updatePref(key,value,save=true){
  pref[key]=value;
  if(save)storage.write(SETTINGS[key],String(value));
  applyPrefs();
  if(key==='outline'||key==='theme'){const rim=effectiveOutline();await Promise.all([hero?.setOutline(rim),helper?.setOutline(rim)]);return;}
  if(key==='visible'){
    $('#hero-note').hidden=true;
    await Promise.all([hero?.setEnabled(value),helper?.setEnabled(value)]);
    if(pref.visible){setHeroClip();setHelperClip(helperClip);}
  }
}
$('#theme').addEventListener('click',()=>updatePref('theme',pref.theme==='dark'?'light':'dark'));
$('#visible').addEventListener('change',ev=>updatePref('visible',ev.target.checked));
$('#outline').addEventListener('change',ev=>updatePref('outline',ev.target.checked));
all('[name=edition]').forEach(el=>el.addEventListener('change',()=>{edition=el.value;mountArt();}));
$('#hero-motion').addEventListener('change',ev=>{heroClip=ev.target.value;setHeroClip(true);});
addEventListener('storage',ev=>{
  const key=Object.keys(SETTINGS).find(k=>SETTINGS[k]===ev.key);
  if(!key||ev.newValue==null)return;
  updatePref(key,key==='theme'?ev.newValue:ev.newValue==='true',false);
});
applyPrefs();mountArt();
new ResizeObserver(fit).observe($('.hero-scene'));

const domains={
 finance:{title:'11월 23일 입금 명세',search:'명세 검색',placeholder:'거래명 또는 시간대',action:'입금 합산',icon:'deposit',
   guide:'명세를 선택하면 거래의 시간과 금액을 확인할 수 있어요.',
   rows:[
     {id:'f1',title:'오전 정산',meta:'09:10 · 오전',value:42000,unit:'원',desc:'정산 계좌로 받은 입금입니다.'},
     {id:'f2',title:'정기 이체',meta:'14:40 · 오후',value:28000,unit:'원',desc:'등록한 일정에 따라 들어온 이체입니다.'},
     {id:'f3',title:'저녁 정산',meta:'19:30 · 저녁',value:35000,unit:'원',desc:'저녁 마감 후 받은 입금입니다.'},
   ]},
 monitoring:{title:'11월 23일 CPU 표본',search:'표본 검색',placeholder:'노드 이름 또는 측정 시간',action:'부하 분석',icon:'chip',
   guide:'측정값을 선택하면 노드별 부하를 확인할 수 있어요.',
   rows:[
     {id:'m1',title:'Cedar',meta:'09:00 · 오전',value:35,unit:'%',desc:'API 요청을 처리하는 노드입니다.'},
     {id:'m2',title:'Alder',meta:'14:00 · 오후',value:64,unit:'%',desc:'검색 색인을 만드는 노드입니다.'},
     {id:'m3',title:'Birch',meta:'20:00 · 저녁',value:47,unit:'%',desc:'집계를 저장하는 노드입니다.'},
   ]},
 content:{title:'편집부의 읽을거리',search:'콘텐츠 검색',placeholder:'제목이나 주제로 검색',action:'보관하기',icon:'paper',
   guide:'제목을 눌러 소개를 읽고 보관함에 담아 보세요.',
   rows:[
     {id:'c1',title:'도시의 색을 채집하는 법',meta:'색채 · 에세이',value:5,unit:'분',desc:'건물과 강물에 비친 네 가지 색으로 동네의 팔레트를 만듭니다.'},
     {id:'c2',title:'운하를 걷는 오후',meta:'산책 · 포토 노트',value:3,unit:'분',desc:'돌다리를 지나 작은 선착장까지, 물가의 빛을 따라 걷습니다.'},
     {id:'c3',title:'작은 화면의 큰 숫자',meta:'디자인 · 노트',value:6,unit:'분',desc:'숫자와 단위 사이의 거리를 조절해 읽기 쉬운 지표를 만듭니다.'},
     {id:'c4',title:'창문에 비친 두 번째 도시',meta:'색채 · 관찰',value:4,unit:'분',desc:'같은 거리를 아침과 저녁에 다시 바라본 관찰 기록입니다.'},
   ]},
};
let domain='finance',shown=[],selected=null,query='',shelf=false,connected=true,job=0;
let timer;
const saved=new Set();
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const panel=mountDataPanel($('#service-metrics'),{domain,compact:true,motion:!reduced.matches});
reduced.addEventListener('change',event=>panel.setMotion(!event.matches));
const statusIcons={guide:'info',loading:'loading',working:'chip',searching:'search',ready:'info',empty:'box',success:'tick',error:'error'};
const statusMotion={guide:'thinking',loading:'loading',working:'working',searching:'searching',ready:'idle',empty:'thinking',success:'success',error:'error'};

function status(id,title,description){
  $('.notice').dataset.status=id;
  $('#state-title').textContent=title;
  $('#state-detail').textContent=description;
  $('#announce').textContent=title+'. '+description;
  icon($('#status-icon'),statusIcons[id]);
  setHelperClip(statusMotion[id]);
}
function cancelJob(){clearTimeout(timer);return ++job;}
function schedule(state,title,description,callback,delay=600){
  const current=cancelJob();
  if(!connected){offline();return;}
  status(state,title,description);
  timer=setTimeout(()=>{if(job===current&&connected)callback();},delay);
}
function offline(){
  cancelJob();
  $('#connected').checked=false;
  $('#recover').hidden=false;
  status('error','샘플 연결이 끊겼습니다','다시 연결하면 현재 목록을 새로 읽습니다.');
}
function formatRow(row){return number.format(row.value)+row.unit;}
function filtered(){
  const needle=query.trim().toLocaleLowerCase('ko');
  return domains[domain].rows.filter(row=>(domain!=='content'||!shelf||saved.has(row.id))&&
    [row.title,row.meta,row.desc].some(v=>v.toLocaleLowerCase('ko').includes(needle)));
}
function buttons(){
  $('#run').disabled=!connected || (domain==='content'?!selected:!shown.length);
  $('#run').textContent=domain==='content'&&saved.has(selected?.id)?'보관 해제':domains[domain].action;
  $('#shelf').hidden=domain!=='content';
  $('#shelf').textContent='보관함 '+saved.size;
  $('#shelf').setAttribute('aria-pressed',String(shelf));
}
function renderList(){
  shown=filtered();
  if(!shown.includes(selected))selected=null;
  const list=$('#items');list.replaceChildren();
  for(const row of shown){
    const li=document.createElement('li'),button=document.createElement('button'),mark=document.createElement('i'),
      text=document.createElement('span'),title=document.createElement('strong'),meta=document.createElement('small'),
      value=document.createElement('span');
    button.type='button';button.dataset.item=row.id;button.setAttribute('aria-current',String(selected===row));
    mark.className='record-icon';mark.dataset.icon=domains[domain].icon;mark.setAttribute('aria-hidden','true');icon(mark,domains[domain].icon);
    text.className='record-title';title.textContent=row.title;meta.textContent=row.meta;
    value.className='record-value';value.textContent=formatRow(row);
    text.append(title,meta);button.append(mark,text,value);li.append(button);list.append(li);
    button.addEventListener('click',()=>showItem(row));
  }
  $('#no-items').hidden=shown.length>0;
  $('#no-items p').textContent=shelf&&!saved.size?'보관한 콘텐츠가 없습니다.':'일치하는 항목이 없습니다.';
  buttons();
}
function showItem(row){
  if(!connected){offline();return;}
  cancelJob();
  selected=row;
  all('[data-item]').forEach(el=>el.setAttribute('aria-current',String(el.dataset.item===row.id)));
  status('ready',row.title,domain==='content'?row.desc:row.meta+' · '+formatRow(row)+' · '+row.desc);
  buttons();
}
function displayResults(reason){
  renderList();
  if(!shown.length){
    const emptyShelf=shelf&&!saved.size;
    status('empty',emptyShelf?'보관함이 비어 있습니다':'검색 결과 0건',emptyShelf?'전체 목록에서 읽을거리를 선택해 보관하세요.':'검색어를 바꾸거나 전체 보기를 선택하세요.');
  }else if(query.trim())status('ready','검색 결과 '+shown.length+'건','목록의 항목을 선택해 자세히 볼 수 있어요.');
  else if(shelf)status('ready','보관한 콘텐츠 '+shown.length+'편','제목을 눌러 보관한 글의 소개를 다시 읽을 수 있어요.');
  else status('guide',reason==='reload'?'목록을 새로 읽었습니다':'항목을 선택하세요',domains[domain].guide);
}
function refresh(){
  selected=null;
  schedule('loading','목록을 불러오는 중','샘플 기록을 읽고 있습니다.',()=>displayResults('reload'),700);
}
function restore(){
  connected=true;$('#connected').checked=true;$('#recover').hidden=true;buttons();refresh();
}
function enterDomain(next){
  cancelJob();
  domain=next;query='';selected=null;shelf=false;$('#query').value='';
  const meta=domains[domain];
  $('#register-title').textContent=meta.title;$('#query-label').textContent=meta.search;
  $('#query').placeholder=meta.placeholder;
  all('[data-domain][role=tab]').forEach(tab=>{
    const active=tab.dataset.domain===domain;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    if(active)$('#service-panel').setAttribute('aria-labelledby',tab.id);
  });
  panel.setDomain(domain);
  displayResults();
  if(!connected)offline();
}
all('[data-domain][role=tab]').forEach((tab,index,tabs)=>{
  tab.addEventListener('click',()=>enterDomain(tab.dataset.domain));
  tab.addEventListener('keydown',event=>{
    const to={ArrowRight:(index+1)%3,ArrowLeft:(index+2)%3,Home:0,End:2}[event.key];
    if(to==null)return;
    event.preventDefault();tabs[to].focus();enterDomain(tabs[to].dataset.domain);
  });
});
$('#search-form').addEventListener('submit',ev=>{
  ev.preventDefault();
  const next=$('#query').value;
  schedule('searching','검색 중',next.trim()?'입력한 문구와 일치하는 기록을 찾고 있어요.':'전체 기록을 찾고 있어요.',
    ()=>{query=next;selected=null;displayResults();},460);
});
$('#clear-query').addEventListener('click',()=>{
  cancelJob();query='';selected=null;shelf=false;$('#query').value='';displayResults();if(!connected)offline();$('#query').focus();
});
$('#shelf').addEventListener('click',()=>{
  cancelJob();shelf=!shelf;query='';selected=null;$('#query').value='';displayResults();if(!connected)offline();
});
$('#reload').addEventListener('click',refresh);
$('#recover').addEventListener('click',restore);
$('#connected').addEventListener('change',ev=>{
  connected=ev.target.checked;if(connected)restore();else{offline();buttons();}
});
$('#run').addEventListener('click',()=>{
  const rows=[...shown],item=selected;
  if(domain==='content'){
    if(!item)return;
    const remove=saved.has(item.id);
    schedule('working',remove?'보관 해제 중':'보관 중',item.title,()=>{
      if(remove)saved.delete(item.id);else saved.add(item.id);
      renderList();
      status('success',remove?'보관을 해제했습니다':'보관함에 담았습니다',item.title+' · 보관한 콘텐츠 '+saved.size+'편');
    });
    return;
  }
  if(!rows.length)return;
  schedule('working',domain==='finance'?'입금 합산 중':'부하 분석 중',rows.length+'개 표본을 계산합니다.',()=>{
    const total=rows.reduce((sum,row)=>sum+row.value,0);
    if(domain==='finance')status('success','입금 합계 '+number.format(total)+'원','현재 목록 '+rows.length+'건을 합산했습니다.');
    else{
      const peak=rows.reduce((a,b)=>a.value>=b.value?a:b);
      status('success','평균 CPU '+number.format(total/rows.length)+'%','표본 '+rows.length+'건 · 최고 '+peak.title+' '+formatRow(peak));
    }
  },800);
});
enterDomain(domain);

// On a phone the status and the native-size actor stay beside the register heading.
const narrow = matchMedia('(max-width:680px)');
function arrangeRegister(){
  const grid=$('.register-grid'),summary=$('.assistant');
  if(narrow.matches)grid.prepend(summary);
  else grid.append(summary);
}
narrow.addEventListener('change',arrangeRegister);
arrangeRegister();
