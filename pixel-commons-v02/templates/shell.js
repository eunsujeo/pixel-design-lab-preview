import { enhance, showToast, setCurrent } from '../lib/components.js';
import { character } from '../lib/character.js';
import { icon } from '../lib/icons.js';

export function icons(root=document){
  root.querySelectorAll('[data-ico]').forEach(node=>{
    if(!node.firstElementChild)node.append(icon(node.dataset.ico,{size:Number(node.dataset.size)||16}));
  });
}
export function badge(label,tone='neutral'){
  const el=document.createElement('span');el.className='pc-badge';el.dataset.tone=tone;el.textContent=label;return el;
}
export function element(tag,text,className){
  const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;
}
export function read(key,fallback=null){
  try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}
}
export function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));}catch{/* This session remains usable. */}
}
export function templateShell({id,name,symbol,links=[],helper=false}){
  const root=document.documentElement;
  const key='pc-v02.template.'+id;
  const defaults={palette:root.dataset.palette,theme:root.dataset.theme,pixel:root.dataset.pixel,accent:root.dataset.accent,helper};
  const pref={...defaults,...read(key,{})};
  const fields={palette:['bloom','slate','apricot'],theme:['light','dark'],pixel:['quiet','expressive'],accent:['teal','amber','blue']};
  for(const [field,options] of Object.entries(fields)){
    if(!options.includes(pref[field]))pref[field]=defaults[field];
    root.dataset[field]=pref[field];
  }
  const bar=document.querySelector('.top-inner');
  const brand=element('a',undefined,'site-brand');brand.href='#main';brand.append(icon(symbol,{size:23}),name);
  const nav=element('nav',undefined,'pc-nav page-nav');nav.setAttribute('aria-label',name+' 내 이동');
  links.forEach(([text,url])=>{const a=element('a',text);a.href=url;a.addEventListener('click',()=>setCurrent(nav,a,'location'));nav.append(a);});
  const controls=element('div',undefined,'controls'),back=element('a','템플릿 목록','return-link');
  back.href='../index.html#templates';
  const settings=element('button',undefined,'pc-icon-button');settings.type='button';settings.dataset.pcOpen='template-settings';settings.setAttribute('aria-label','화면 설정');settings.append(icon('sun'));
  controls.append(back,settings);bar.append(brand);if(links.length)bar.append(nav);bar.append(controls);
  const prefs=document.createElement('dialog');
  prefs.className='pc-dialog';prefs.id='template-settings';prefs.setAttribute('aria-labelledby','settings-title');
  prefs.innerHTML='<div class="dialog-flow"><div class="dialog-title"><h2 id="settings-title">화면 설정</h2><form method="dialog"><button class="pc-icon-button" aria-label="설정 닫기" data-ico="close"></button></form></div><label class="pc-field">테마<select name="theme" class="pc-select"><option value="light">밝게</option><option value="dark">어둡게</option></select></label><label class="pc-field">픽셀 강도<select name="pixel" class="pc-select"><option value="quiet">절제</option><option value="expressive">강조</option></select></label><label class="pc-field">팔레트<select name="palette" class="pc-select"><option value="bloom">블룸</option><option value="slate">슬레이트</option><option value="apricot">애프리콧</option></select></label><label class="pc-field">강조색<select name="accent" class="pc-select"><option value="teal">청록</option><option value="amber">호박</option><option value="blue">파랑</option></select></label><label class="pc-switch"><input type="checkbox" name="helper" role="switch">상태 옆 캐릭터</label></div>';
  document.body.append(prefs);
  const toast=element('div',undefined,'pc-toasts');toast.setAttribute('aria-label','작업 알림');document.body.append(toast);
  const canvas=document.querySelector('[data-character]');
  let player,state='idle',loading=false;
  async function syncCharacter(){
    if(!canvas)return;
    if(!pref.helper){canvas.hidden=true;await player?.setEnabled(false);return;}
    if(!player){
      if(loading)return;
      loading=true;
      try{player=await character(canvas,{state,size:32,outline:pref.theme==='dark',autoplay:false});}
      catch{canvas.hidden=true;return;}
      finally{loading=false;}
    }
    await player.setEnabled(Boolean(pref.helper));
    if(pref.helper){await player.setOutline(pref.theme==='dark');player.setClip(state,{autoplay:state!=='idle'});}
  }
  for(const field of prefs.querySelectorAll('select,input')){
    if(field.name==='helper')field.checked=Boolean(pref.helper);
    else field.value=pref[field.name];
    field.addEventListener('change',()=>{
      pref[field.name]=field.name==='helper'?field.checked:field.value;
      if(field.name!=='helper')root.dataset[field.name]=field.value;
      save(key,pref);
      syncCharacter();
      document.dispatchEvent(new Event('template-settings'));
    });
  }
  icons();enhance(document);syncCharacter();
  return {
    notice(text,tone='success'){showToast(toast,text,{tone,duration:3000});},
    state(next){state=next;if(pref.helper&&player)player.setClip(next,{autoplay:next!=='idle'});},
  };
}
