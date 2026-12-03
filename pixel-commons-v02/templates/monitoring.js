import { chart } from '../lib/charts.js';
import { setCurrent } from '../lib/components.js';
import { templateShell, element, badge } from './shell.js';

const $=s=>document.querySelector(s);
const shell=templateShell({id:'monitoring',name:'신호 관제실',symbol:'pulse',links:[]});
const metrics=[
  {name:'CPU 부하',unit:'%',values:[34,41,38,45,57,49,44,42]},
  {name:'응답 시간',unit:'ms',values:[108,116,109,122,149,131,120,114]},
  {name:'요청량',unit:'건/초',values:[410,452,436,473,535,516,497,478]},
];
const samples=[[41,111,492],[48,125,504],[53,136,527],[46,119,508],[39,104,480],[44,114,496]];
let step=0,live=true,timer;
const time=()=>new Date(Date.UTC(2026,10,30,14,12,step*5)).toISOString().slice(11,19);
const stages=['조사 중','조치 중','해결'];
const incidents=[
 {id:'INC-104',name:'검색 응답 지연',service:'Search API',phase:0,times:['14:08:20',null,null]},
 {id:'INC-103',name:'캐시 연결 재시도',service:'Cache',phase:2,times:['13:36:10','13:41:35','13:49:00']},
];
const logs=[['14:11:40','INFO','API 상태 확인 완료'],['14:08:20','WARN','Search API 응답 지연 감지'],['13:49:00','INFO','Cache 연결 복구']];
const histories={
  'Search API':[{label:'정상',status:'done',detail:'13:50:00'},{label:'응답 지연',status:'error',detail:'14:08:20'}],
  Gateway:[{label:'배포 시작',status:'done',detail:'13:10:00'},{label:'헬스 체크 통과',status:'done',detail:'13:12:40'},{label:'정상',status:'done',detail:'14:00:00'}],
  Cache:[{label:'연결 실패',status:'error',detail:'13:36:10'},{label:'재접속',status:'done',detail:'13:41:35'},{label:'정상 복귀',status:'done',detail:'13:49:00'}],
};
let selected=incidents[0];
const charts=metrics.map(m=>{
  const section=element('section',undefined,'pc-panel surface compact-stack');
  const measure=element('div',undefined,'measurement'),value=element('strong',String(m.values.at(-1)));measure.append(value,element('span',m.unit));
  const host=element('div',undefined,'chart-host');section.append(element('h3',m.name),measure,host);$('#kpis').append(section);
  return {value,plot:chart(host,{type:'sparkline',values:m.values,title:m.name+' 추이',unit:m.unit,compact:true})};
});
const timeline=chart($('#timeline'),{type:'timeline',values:[],title:'대응 이력'});
const history=chart($('#history-chart'),{type:'timeline',values:[],title:'서비스 상태 이력'});
function showHistory(){
  const service=$('#history-service').value;
  history.update({values:histories[service],title:service+' 상태 이력'});
}
$('#history-service').addEventListener('change',showHistory);
function showLogs(){
  const level=$('#level').value,list=$('#logs');list.replaceChildren();
  logs.filter(row=>level==='all'||row[1]===level).forEach(([date,lvl,note])=>{
    const li=document.createElement('li');li.append(element('time',date),badge(lvl,lvl==='WARN'?'warning':'neutral'),element('span',note));list.append(li);
  });
  if(!list.childElementCount)list.append(element('li','이 수준의 로그가 없습니다.'));
}
function log(level,note){logs.unshift([time(),level,note]);if(logs.length>30)logs.pop();showLogs();}
function sample(manual=false){
  const next=samples[step%samples.length];step++;
  metrics.forEach((m,i)=>{m.values=[...m.values.slice(1),next[i]];charts[i].value.textContent=String(next[i]);charts[i].plot.update({values:m.values});});
  $('#sample-time').textContent='마지막 샘플 '+time()+' · 5초 간격';
  if(manual){log('INFO','표본을 직접 수집했습니다.');shell.notice('새 표본을 읽었습니다.');shell.state('success');}
}
function timerState(){
  clearInterval(timer);
  $('#live').setAttribute('aria-pressed',String(live));$('#live').textContent=live?'수집 일시정지':'자동 수집 재개';
  if(live&&!document.hidden)timer=setInterval(()=>sample(),5000);
}
function showTimeline(){
  const action=$('#incident-action');action.replaceChildren();
  $('#timeline').hidden=!selected;
  if(!selected){$('#timeline-name').textContent='표시할 장애가 없습니다.';return;}
  $('#timeline-name').textContent=selected.service+' · '+selected.id+' · '+selected.name;
  const labels=['감지','조치','해결'];
  timeline.update({values:labels.map((label,i)=>({label,status:i<selected.phase||selected.phase===2?'done':i===selected.phase?'active':'pending',detail:selected.times[i]||'대기'}))});
  if(selected.phase===2)return;
  const button=element('button',selected.phase===0?'조치 시작':'해결 처리','pc-button');button.type='button';button.dataset.variant='primary';
  button.addEventListener('click',()=>{
    const inc=selected;
    inc.phase++;
    inc.times[inc.phase]=time();
    histories[inc.service].push({label:inc.phase===2?'정상 복귀':'조치 시작',status:inc.phase===2?'done':'active',detail:time()});
    $('#history-service').value=inc.service;showHistory();
    log('INFO',inc.id+' '+stages[inc.phase]);
    shell.state(inc.phase===2?'success':'working');shell.notice(inc.name+' · '+stages[inc.phase]);
    renderIncidents();
    const target=inc.phase<2 ? action.querySelector('button') : $('#inc-list [aria-pressed="true"]');
    (target||$('#incident-filter')).focus();
  });
  action.append(button);
}
function renderIncidents(){
  const filter=$('#incident-filter').value;
  const list=incidents.filter(i=>filter==='all'||(filter==='open'?i.phase<2:i.phase===2));
  if(!list.includes(selected))selected=list[0]||null;
  const box=$('#inc-list');box.replaceChildren();
  for(const inc of list){
    const button=element('button',undefined,'pc-button');button.type='button';button.dataset.variant='secondary';button.dataset.incident=inc.id;
    button.setAttribute('aria-pressed',String(inc===selected));button.append(element('span',inc.name),badge(stages[inc.phase],inc.phase===2?'success':'warning'));
    button.addEventListener('click',()=>{selected=inc;for(const row of box.children)row.setAttribute('aria-pressed',String(row===button));showTimeline();$('#history-service').value=inc.service;showHistory();});box.append(button);
  }
  $('#inc-empty').hidden=Boolean(list.length);
  const open=incidents.filter(i=>i.phase<2).length;$('#health').textContent=open?'주의':'정상';$('#health').dataset.tone=open?'warning':'success';
  $('#health-note').textContent=open?'서비스 3개 중 검색 응답을 확인 중입니다.':'서비스 3개가 정상 범위입니다.';
  showTimeline();
}
$('#live').addEventListener('click',()=>{live=!live;timerState();});
$('#sample').addEventListener('click',()=>sample(true));$('#incident-filter').addEventListener('change',renderIncidents);$('#level').addEventListener('change',showLogs);
document.addEventListener('visibilitychange',timerState);window.addEventListener('pagehide',()=>clearInterval(timer));
window.addEventListener('pageshow',timerState);
const sidebar=$('.pc-sidebar');
for(const link of sidebar.querySelectorAll('a'))link.addEventListener('click',()=>setCurrent(sidebar,link,'location'));
$('#sample-time').textContent='마지막 샘플 '+time()+' · 5초 간격';
renderIncidents();showHistory();showLogs();timerState();
