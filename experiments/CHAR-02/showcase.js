import { createAnimator, loadMascot, mascotOriginLabel, mascotStatus } from './animation.js';

const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const themeKey = 'char-02.theme';
const visibleKey = 'char-02.character-visible';
const icons = {
  mark: ['00011000','00111100','01100110','11011011','11011011','01100110','00111100','00011000'],
  register: ['0001000','0011100','0101010','1110111','0101010','0011100','0001000'],
  arrow: ['0001000','0000100','0000010','1111111','0000010','0000100','0001000'],
  ne: ['0011111','0000011','0000111','0001011','0010000','0100000','1000000'],
  sun: ['0001000','0100010','0011100','1011101','0011100','0100010','0001000'],
  moon:['0011100','0110000','1100000','1100000','1110001','0111110','0011100'],
  crop:['1100011','1000001','0000000','0001000','0000000','1000001','1100011'],
  print:['0111110','0100010','1111111','1000001','1111111','0100010','0111110'],
  tray:['0000000','0111110','0100010','1000001','1110111','1000001','1111111'],
  tick:['0000001','0000011','1000110','1101100','0111000','0010000','0000000'],
  error:['0011100','0111110','1110111','1110111','1111111','0110110','0011100'],
  loading:['0011100','0110000','1100000','1000000','1100011','0110110','0011100'],
  eye:['0000000','0011100','0100010','1001001','0100010','0011100','0000000'],
  eyeoff:['1000000','0111100','0110010','1001001','0100110','0011110','0000001'],
};
const masks = new Map();
function paintIcon(node, key) {
  if (!masks.has(key)) {
    const rows = icons[key];
    const cv = document.createElement('canvas');
    const step = 4;
    cv.width = rows[0].length * step;
    cv.height = rows.length * step;
    const ctx = cv.getContext('2d');
    rows.forEach((row,y) => Array.from(row).forEach((bit,x) => {
      if (bit === '1') ctx.fillRect(x*step, y*step, step, step);
    }));
    masks.set(key, 'url("' + cv.toDataURL() + '")');
  }
  node.style.setProperty('--icon', masks.get(key));
}
document.querySelectorAll('[data-icon]').forEach(node => paintIcon(node, node.dataset.icon));

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Preferences remain active in this tab. */ }
}

// A print desk in a 240 × 152 pixel field. The center above the baseline is bare stock.
function drawDesk(dark) {
  const ctx = $('#scenery').getContext('2d');
  const c = dark
    ? {stock:'#364440', edge:'#778881', tick:'#9aa59b', low:'#2a3531', mid:'#495850', lit:'#748478',
       sheet:'#a4ad99', white:'#c6cbad', ink:'#26332f', warm:'#c98c6c', middle:'#bc8164', highlight:'#ecc9a0'}
    : {stock:'#edeedc', edge:'#a9ad97', tick:'#838f83', low:'#d3d4bd', mid:'#bec3ae', lit:'#e8e6d1',
       sheet:'#dde0c9', white:'#fbf9e6', ink:'#626f62', warm:'#b57855', middle:'#c38f69', highlight:'#efcc98'};
  const box = (x,y,w,h,color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  };
  const horizontal = (x,y,width,color) => box(x,y,width,1,color);
  const vertical = (x,y,height,color) => box(x,y,1,height,color);
  const line = (x0,y0,x1,y1,color) => {
    const n = Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
    for(let i=0; i<=n; i++) box(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),1,1,color);
  };
  const marker = (x,y) => {
    horizontal(x-4,y,9,c.edge); vertical(x,y-4,9,c.edge);
    box(x-1,y-1,3,3,c.stock); box(x,y,1,1,c.tick);
  };
  box(0,0,240,152,c.stock);
  marker(9,9);marker(230,9);
  for(let x=17;x<226;x+=5) vertical(x,0,(x-17)%25 === 0?4:2,c.edge);
  // Three stubs of taped screenprint, visible at the margins like a mounted proof.
  for(let i=0;i<3;i++) {
    box(8+i*6,19,4,6,[c.tick,c.mid,c.warm][i]);
    if(i===1) for(let y=19;y<25;y++)box(14+(y%2)*2,y,1,1,c.stock);
  }
  horizontal(0,114,240,c.edge);
  box(0,115,240,37,c.low);
  horizontal(0,115,240,c.lit);
  for(let x=0;x<240;x+=2) box(x,150,1,2,c.mid);
  // Two rolled proof sheets. Each horizontal rung is aligned to the drawing grid.
  function roll(x,y,w,h) {
    box(x+2,y,w-4,h,c.mid);box(x,y+3,w,h-6,c.mid);
    box(x+2,y+1,w-4,3,c.white);box(x+1,y+4,w-3,4,c.lit);
    box(x+2,y+h-2,w-3,1,c.edge);
    const cap=x+w-8;
    for(let r=0;r<h;r++){
      const inset=Math.round(3*(Math.abs(r-(h-1)/2)/((h-1)/2))**2);
      box(cap+inset,y+r,8-2*inset,1,c.edge);
      if(r>1&&r<h-2)box(cap+1+inset,y+r,6-2*inset,1,c.sheet);
      if(r>4&&r<h-5)box(cap+3,y+r,2,1,c.ink);
    }
  }
  roll(-12,112,44,13);roll(-25,103,47,12);
  // Small dark glass ink pot, stopper, two reflected edges, and its paper label.
  box(20,129,29,2,c.mid);box(23,113,22,16,c.ink);box(24,110,20,19,c.ink);
  box(25,112,18,14,c.warm);box(26,110,15,3,c.middle);box(25,115,2,9,c.highlight);
  box(28,107,12,4,c.ink);box(27,104,14,4,c.ink);horizontal(28,105,12,c.lit);
  box(26,117,16,6,c.sheet);horizontal(29,119,9,c.tick);horizontal(29,121,5,c.tick);
  // Swatch fan, corners stair-step in native pixels.
  for(let s=0;s<3;s++) {
    const x=181+s*4, y=120+s*3;
    for(let row=0;row<10;row++) {
      const dx=Math.floor(row*.65);
      horizontal(x+dx,y+row,42,s===1?c.highlight:c.white);
      box(x+dx+2,y+row,6,1,s===1?c.middle:c.mid);
    }
    horizontal(x+6,y+10,42,c.edge);
  }
  // A carpenter's pencil, with separate wood, lead, lacquer, and glint.
  for(let i=0;i<30;i++) {
    const x=208+i, y=119-Math.floor(i*.43);
    box(x,y,1,2,c.highlight);box(x,y+2,1,2,c.middle);box(x,y+4,1,1,c.ink);
  }
  line(201,125,208,119,c.edge);line(202,125,209,120,c.highlight);
  line(203,125,209,122,c.highlight);line(201,125,204,124,c.ink);
}

let mascot, stagePlayer, statusPlayer;
let visible = read(visibleKey) !== 'false';
let stageClip = 'idle';
const clipName = { idle:'기본', walk:'걷기', success:'성공' };
const stageCanvas = $('#hero-actor');
const statusCanvas = $('#status-actor');
const stageNote = $('#stage-note');
let printState = 'empty';

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === 'dark';
  const button = $('#theme-toggle');
  button.setAttribute('aria-pressed', String(dark));
  button.querySelector('span').textContent = dark ? '어둡게' : '밝게';
  paintIcon(button.querySelector('i'), dark ? 'moon' : 'sun');
  drawDesk(dark);
  stagePlayer?.setTheme(theme);
  statusPlayer?.setTheme(theme);
}
const storedTheme = read(themeKey);
setTheme(storedTheme === 'dark' || (!storedTheme && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
$('#theme-toggle').addEventListener('click', () => {
  const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  write(themeKey,theme);
  setTheme(theme);
});
function setStateClip() {
  if (!mascot || !visible) return;
  const stateClip = { empty:'idle', loading:'loading', error:'thinking', success:'success' }[printState];
  statusPlayer.setClip(stateClip,{autoplay:printState !== 'empty'});
}
function fitStage() {
  if (!mascot) return;
  const size = mascot.sizes.at(-1);
  const stage = $('.scene').getBoundingClientRect();
  const standingHeight = size - (mascot.baselines[size] || 0);
  const zoom = Math.max(1,Math.min(3,Math.floor((stage.height*.75 - 6)/standingHeight)));
  stageCanvas.style.setProperty('--display',size*zoom+'px');
  stageCanvas.style.setProperty('--baseline-adjust',(mascot.baselines[size] || 0)*zoom+'px');
}
function showStageClip(id) {
  if (!visible || !stagePlayer) return;
  stageClip=id;
  document.querySelectorAll('[data-motion-link]').forEach(link => {
    link.href = id === 'idle' ? 'motion.html' : 'motion.html?clip=' + encodeURIComponent(id);
  });
  stagePlayer.setClip(id, {autoplay:true});
  stageCanvas.setAttribute('aria-label',mascot.name+' · '+clipName[id]);
  for(const button of document.querySelectorAll('[data-clip]')) {
    button.setAttribute('aria-pressed',String(button.dataset.clip===id));
  }
}
async function syncVisibility() {
  if (!mascot) return;
  const toggle = $('#show-actor');
  toggle.hidden = false;
  toggle.setAttribute('aria-pressed',String(visible));
  toggle.title = visible?'캐릭터 숨기기':'캐릭터 표시하기';
  paintIcon(toggle.querySelector('i'),visible?'eye':'eyeoff');
  $('.state-switch').hidden = !visible;
  if (!visible || stageCanvas.hidden) {
    stageNote.hidden = false;
    stageNote.textContent = mascotStatus(null, visible);
  }
  await Promise.all([stagePlayer.setEnabled(visible),statusPlayer.setEnabled(visible)]);
  if(visible) { showStageClip(stageClip); setStateClip(); }
}
async function mountArt() {
  try {
    mascot=await loadMascot();
    const theme=root.dataset.theme;
    const small=mascot.sizes.includes(32)?32:mascot.sizes[0];
    stagePlayer=createAnimator(stageCanvas,mascot,{
      size:mascot.sizes.at(-1),theme,enabled:visible,
      onChange({error,ready}){
        if(!visible)return;
        stageNote.textContent = mascotStatus(error, visible);
        stageNote.hidden = ready;
      }
    });
    statusPlayer=createAnimator(statusCanvas,mascot,{size:small,theme,enabled:visible});
    statusCanvas.style.width=small+'px';
    statusCanvas.style.height=small+'px';
    $('#plate-name').textContent=mascotOriginLabel(mascot.origin);
    $('#plate-name').title=[mascot.name,mascot.origin.source].filter(Boolean).join(' · ');
    fitStage();
    new ResizeObserver(fitStage).observe($('.scene'));
    await syncVisibility();
  } catch (error) {
    stageNote.hidden=false;
    stageNote.textContent=mascotStatus(error, visible);
    stageCanvas.hidden=true;
    statusCanvas.hidden=true;
  }
}
document.querySelectorAll('[data-clip]').forEach(button => button.addEventListener('click',()=>showStageClip(button.dataset.clip)));
$('#show-actor').addEventListener('click',()=>{
  visible=!visible;
  write(visibleKey,String(visible));
  syncVisibility();
});
addEventListener('storage',event=>{
  if(event.key===themeKey && ['light','dark'].includes(event.newValue))setTheme(event.newValue);
  if(event.key===visibleKey){visible=event.newValue!=='false';syncVisibility();}
});
mountArt();

const sampleInput = $('#sample-input');
const sample = $('#type-sample');
const receipt = $('.print-status');
const printButton = $('#print');
let ink = 'ink';
let typeface = 'pixel';
let pendingPrint;
function editSample() {
  sample.textContent=sampleInput.value || '\u00a0';
  sampleInput.removeAttribute('aria-invalid');
  $('#char-count').textContent=sampleInput.value.length+' / '+sampleInput.maxLength;
}
sampleInput.addEventListener('input',editSample);
editSample();
document.querySelectorAll('.ink-list button').forEach(button=>button.addEventListener('click',()=>{
  ink=button.dataset.ink;
  $('.type-proof').style.setProperty('--sample','var(--'+ink+')');
  $('#ink-name').textContent=button.getAttribute('aria-label');
  document.querySelectorAll('.ink-list button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
}));
document.querySelectorAll('[name=typeface]').forEach(input=>input.addEventListener('change',()=>{
  typeface=input.value;
  $('.type-proof').dataset.typeface=typeface;
  $('#specimen-name').textContent=typeface==='pixel'?'Galmuri11 Bold':'Pretendard';
}));
function updateReceipt(state,title,description) {
  printState=state;
  receipt.dataset.status=state;
  $('#print-title').textContent=title;
  $('#print-message').textContent=description;
  $('#announcer').textContent=title+'. '+description;
  $('#clear-print').hidden=state==='empty';
  const icon={empty:'tray',loading:'loading',error:'error',success:'tick'}[state];
  paintIcon($('.status-icon'),icon);
  printButton.setAttribute('aria-busy',String(state==='loading'));
  paintIcon(printButton.querySelector('i'),state==='loading'?'loading':'print');
  setStateClip();
}
function printSample() {
  if(printState==='loading')return;
  const text=sampleInput.value.trim();
  const message=$('#print-message');
  message.classList.remove('printed-proof');
  message.style.removeProperty('color');
  message.style.removeProperty('font-family');
  if(!text){
    sampleInput.setAttribute('aria-invalid','true');
    updateReceipt('error','인쇄할 문구가 없습니다','견본 문구를 입력해 주세요.');
    sampleInput.focus();
    return;
  }
  const saved={text,ink,typeface};
  updateReceipt('loading','인쇄 중','선택한 잉크로 견본을 찍고 있어요.');
  pendingPrint=setTimeout(()=>{
    updateReceipt('success','인쇄 완료',saved.text);
    message.classList.add('printed-proof');
    message.style.color='var(--'+saved.ink+')';
    message.style.fontFamily=saved.typeface==='pixel'?'var(--pixel-font)':'var(--body-font)';
  },900);
}
printButton.addEventListener('click',printSample);
sampleInput.addEventListener('keydown',event=>{
  if(event.key==='Enter' && !event.isComposing)printSample();
});
$('#clear-print').addEventListener('click',()=>{
  clearTimeout(pendingPrint);
  sampleInput.removeAttribute('aria-invalid');
  const message=$('#print-message');
  message.classList.remove('printed-proof');
  message.style.removeProperty('color');
  message.style.removeProperty('font-family');
  updateReceipt('empty','인쇄함이 비어 있어요','인쇄한 견본이 여기에 놓입니다.');
  printButton.focus();
});

// Display lettering for the title. The outer bearings and each counter occupy whole cells.
const letters = {
  P: ['111111100','111111110','110000111','110000011','110000011','110000111','111111110','111111100','110000000','110000000','110000000','110000000','110000000','110000000'],
  A: ['000111000','001111100','001101100','011000110','011000110','110000011','110000011','110000011','111111111','111111111','110000011','110000011','110000011','110000011'],
  i: ['11','11','00','00','11','11','11','11','11','11','11','11','11','11'],
  x: ['00000000','00000000','00000000','00000000','11000011','11000011','01100110','00111100','00011000','00111100','01100110','11000011','11000011','11000011'],
  e: ['00000000','00000000','00000000','00000000','00111100','01111110','11000011','11000011','11111111','11111111','11000000','11000000','01111110','00111110'],
  l: ['1100','1100','1100','1100','1100','1100','1100','1100','1100','1100','1100','1100','1110','0111'],
  t: ['000000','001100','001100','001100','111111','111111','001100','001100','001100','001100','001100','001100','001110','000111'],
  r: ['0000000','0000000','0000000','0000000','1100111','1101111','1111000','1110000','1100000','1100000','1100000','1100000','1100000','1100000'],
  '.':['000','000','000','000','000','000','000','000','000','000','000','111','111','111'],
};
function makeWord(word,oblique) {
  const canvas=document.createElement('canvas');
  canvas.className='cover-word';
  canvas.setAttribute('aria-hidden','true');
  const tracking=2;
  canvas.width=Array.from(word).reduce((n,c)=>n+letters[c][0].length+tracking,-tracking)+(oblique?2:0);
  canvas.height=14;
  const ctx=canvas.getContext('2d');
  const colors=getComputedStyle(root);
  let pos=0;
  for(const char of word){
    ctx.fillStyle=colors.getPropertyValue(char==='.'?'--accent':'--ink').trim();
    letters[char].forEach((row,y)=>{
      const shift=oblique?Math.floor((13-y)/5):0;
      for(let x=0;x<row.length;x++)if(row[x]==='1')ctx.fillRect(pos+x+shift,y,1,1);
    });
    pos+=letters[char][0].length+tracking;
  }
  return canvas;
}
const title=$('#atelier-title');
function letterTitle(){
  const words=[makeWord('Pixel',false),makeWord('Atelier.',true)];
  const width=title.clientWidth;
  const mobile=matchMedia('(max-width:620px)').matches;
  const maxWidth=mobile?words[0].width+words[1].width:Math.max(...words.map(w=>w.width));
  const scale=Math.max(1,Math.min(mobile?4:7,Math.floor((width-(mobile?10:0))/maxWidth)));
  for(const word of words){
    word.style.width=word.width*scale+'px';
    word.style.height=word.height*scale+'px';
  }
  title.classList.add('lettered');
  const spoken=document.createElement('span');
  spoken.className='sr';
  spoken.textContent='Pixel Atelier';
  title.replaceChildren(spoken,...words);
}
let lastWidth=0;
new ResizeObserver(([entry])=>{
  if(lastWidth!==entry.contentRect.width){
    lastWidth=entry.contentRect.width;
    letterTitle();
  }
}).observe(title);
new MutationObserver(letterTitle).observe(root,{attributes:true,attributeFilter:['data-theme']});
letterTitle();
