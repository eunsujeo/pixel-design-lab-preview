import { templateShell, element, read, save } from './shell.js';

const $=s=>document.querySelector(s);
const shell=templateShell({id:'community',name:'모눈 광장',symbol:'grid',helper:true,links:[['작품 발견','#discover']]});
const artists={
 soi:{name:'소이',avatar:'avatar-soi.png',bio:'산책하며 유리창과 강물의 색을 모읍니다.'},
 hangyeol:{name:'한결',avatar:'avatar-hangyeol.png',bio:'사라지기 쉬운 빛을 작은 픽셀 장면에 남깁니다.'},
 daon:{name:'다온',avatar:'avatar-daon.png',bio:'자주 머무는 방과 건물의 얼개를 그립니다.'},
 self:{name:'나',bio:'이 브라우저에서 남긴 활동입니다.'},
};
const posts=[
 {id:'canal',name:'운하의 두 가지 빛',subject:'풍경',author:'soi',image:'canal-day.webp',alt:'민트색 물 위에 비친 돌다리와 강변 건물',body:'같은 다리와 수면을 낮과 해 질 무렵에 그렸습니다. 물의 밝은 칸은 남겨 두고 창의 온도를 바꿨습니다.',likes:24},
 {id:'desk',name:'작업실 창가',subject:'일상',author:'daon',image:'studio.webp',alt:'햇빛이 들어오는 작업실의 책상과 컴퓨터',body:'잎과 모니터에 들어오는 빛의 방향을 맞추면서 오후의 책상을 정리했습니다.',likes:18},
 {id:'green',name:'유리 온실의 선',subject:'건축',author:'hangyeol',image:'greenhouse.png',alt:'녹색 온실의 지붕과 가는 흰 기둥',body:'유리창의 간격을 좁히고 기둥을 한 칸 남겼습니다. 녹색 네 단계로 식물과 구조를 나눴습니다.',likes:15},
 {id:'train',name:'막차가 지나간 자리',subject:'풍경',author:'hangyeol',image:'night-train.png',alt:'보랏빛 밤에 창문이 빛나는 열차',body:'정지된 풍경에 창문이 반복되는 간격만으로 열차의 속도를 담아 보았습니다.',likes:21},
];
const cacheKey='pc-v02.community.activity';
const state=read(cacheKey,{})||{};
for(const k of ['likes','bookmarks','follows','comments','notices'])if(!Array.isArray(state[k]))state[k]=[];
if(!state.initialized){
 state.notices=[{id:1,text:'소이가 운하의 두 가지 빛을 공개했습니다.',read:false}];state.initialized=true;
}
let current=posts[0],profile='self',query='',topic='all',savedOnly=false;
function persist(){save(cacheKey,state);}
function imgFor(p){
  if(p.id==='canal')return '../media/'+(document.documentElement.dataset.theme==='dark'?'canal-night.webp':'canal-day.webp');
  return 'assets/'+p.image;
}
function avatar(id){
 const image=document.createElement('img');image.className='avatar';image.alt='';image.width=image.height=32;image.src='assets/'+artists[id].avatar;return image;
}
function setProfile(id){
 profile=id;const a=artists[id];$('#profile-name').textContent=a.name;$('#profile-description').textContent=a.bio;
 const me=id==='self';$('#profile-meta').textContent=me?'보관 '+state.bookmarks.length+'편 · 팔로우 '+state.follows.length+'명 · 댓글 '+state.comments.length+'개':'공개한 작품 '+posts.filter(p=>p.author===id).length+'편';
 $('#follow').hidden=me;const followed=state.follows.includes(id);$('#follow').textContent=followed?'팔로우 해제':'팔로우';$('#follow').setAttribute('aria-pressed',String(followed));
}
function authorLink(id){
 const b=element('button',undefined,'author');b.type='button';b.dataset.pcOpen='profile-dialog';b.setAttribute('aria-label',artists[id].name+' 프로필');
 b.append(avatar(id),element('strong',artists[id].name));b.addEventListener('click',()=>setProfile(id));return b;
}
function decoratePost(){
 const liked=state.likes.includes(current.id),bookmarked=state.bookmarks.includes(current.id);
 $('#like').setAttribute('aria-pressed',String(liked));$('#like span:last-child').textContent='좋아요 '+(current.likes+Number(liked));
 $('#bookmark').setAttribute('aria-pressed',String(bookmarked));$('#bookmark span:last-child').textContent=bookmarked?'보관 해제':'보관';
 const list=$('#comments');list.replaceChildren();
 const comments=state.comments.filter(c=>c.post===current.id);
 for(const c of comments){const li=document.createElement('li');li.append(element('strong','나'),element('span',c.text));list.append(li);}
 if(!comments.length)list.append(element('li','첫 댓글을 남겨 보세요.','support'));
}
function openPost(p){
 current=p;$('#post-title').textContent=p.name;$('#post-tag').textContent=artists[p.author].name+' · '+p.subject;
 $('#post-img').src=imgFor(p);$('#post-img').alt=p.alt;$('#post-body').textContent=p.body;$('#comment').value='';decoratePost();
}
function renderFeed(){
 const list=$('#posts');list.replaceChildren();
 const filtered=posts.filter(p=>(!savedOnly||state.bookmarks.includes(p.id))&&(topic==='all'||p.subject===topic)&&[p.name,p.subject,artists[p.author].name].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())));
 for(const p of filtered){
   const li=element('li',undefined,'pc-panel post-card');
   const media=element('button',undefined,'open-art');media.type='button';media.dataset.pcOpen='post-dialog';media.setAttribute('aria-label',p.name+' 작품 열기');
   const img=document.createElement('img');img.src=imgFor(p);img.alt=p.alt;img.className='post-image';img.loading='lazy';media.append(img);media.addEventListener('click',()=>openPost(p));
   const body=element('div',undefined,'card-body'),title=element('button',undefined,'open-art');
   title.type='button';title.dataset.pcOpen='post-dialog';title.append(element('small',p.subject),element('h3',p.name));title.addEventListener('click',()=>openPost(p));
   body.append(title,authorLink(p.author));li.append(media,body);list.append(li);
 }
 $('#board-name').textContent=savedOnly?'내 보관함':'작업 발견';$('#stored').setAttribute('aria-pressed',String(savedOnly));$('#stored-count').textContent=state.bookmarks.length;$('#empty').hidden=Boolean(filtered.length);
 const noBookmarks=savedOnly&&!state.bookmarks.length;
 $('#empty-title').textContent=noBookmarks?'보관한 작품이 없습니다.':'조건에 맞는 작품이 없습니다.';
 $('#empty p').textContent=noBookmarks?'작품을 열고 보관을 누르면 이곳에서 다시 볼 수 있어요.':'검색어나 주제를 바꿔 보세요.';
 return filtered.length;
}
function updateInbox(){
 const list=$('#inbox');list.replaceChildren();
 state.notices.forEach(n=>{const li=document.createElement('li');li.append(element('strong',n.read?'읽음':'새 알림'),element('span',n.text));list.append(li);});
 const count=state.notices.filter(n=>!n.read).length;$('#unread-count').textContent=count;$('#read-inbox').disabled=count===0;
}
function note(text){
 $('#community-note').textContent=text;shell.state('success');
 state.notices.unshift({text,read:false});if(state.notices.length>12)state.notices.pop();persist();updateInbox();
}
function toggle(arr,id){
 const i=arr.indexOf(id);if(i<0){arr.push(id);return true;}arr.splice(i,1);return false;
}
$('#like').addEventListener('click',()=>{toggle(state.likes,current.id);persist();decoratePost();});
$('#bookmark').addEventListener('click',()=>{
 const added=toggle(state.bookmarks,current.id);note(current.name+(added?' 작품을 보관했습니다.':' 작품을 보관함에서 뺐습니다.'));decoratePost();
 // Keep the opener in place for native dialog focus restoration until the dialog closes.
 $('#stored-count').textContent=state.bookmarks.length;
});
$('#post-dialog').addEventListener('close',()=>{
 if(savedOnly){renderFeed();$('#stored').focus();}
});
$('#comment-form').addEventListener('submit',ev=>{
 ev.preventDefault();const input=$('#comment'),text=input.value.trim();
 if(!text){input.setCustomValidity('댓글을 입력해 주세요.');input.reportValidity();return;}
 state.comments.push({post:current.id,text});note(current.name+' 작품에 댓글을 남겼습니다.');input.value='';decoratePost();
});
$('#comment').addEventListener('input',ev=>ev.target.setCustomValidity(''));
$('#stored').addEventListener('click',()=>{savedOnly=!savedOnly;renderFeed();});
$('#find').addEventListener('submit',ev=>{ev.preventDefault();query=$('#query').value;const count=renderFeed();$('#community-note').textContent='검색 결과 '+count+'편입니다.';shell.state(count?'success':'thinking');});
$('#topic').addEventListener('change',ev=>{topic=ev.target.value;query=$('#query').value;renderFeed();});
$('#reset-find').addEventListener('click',()=>{query='';topic='all';savedOnly=false;$('#query').value='';$('#topic').value='all';renderFeed();$('#query').focus();});
$('#feature-open').addEventListener('click',()=>openPost(posts[0]));
$('#follow').addEventListener('click',()=>{const follows=toggle(state.follows,profile);note(artists[profile].name+(follows?' 작가를 팔로우했습니다.':' 작가의 팔로우를 해제했습니다.'));setProfile(profile);});
$('#my-profile').addEventListener('click',()=>setProfile('self'));
$('#notifications').addEventListener('click',updateInbox);
$('#read-inbox').addEventListener('click',()=>{state.notices.forEach(n=>n.read=true);persist();updateInbox();});
for(const id of Object.keys(artists).filter(k=>k!=='self')){const li=document.createElement('li');li.append(authorLink(id));$('#authors').append(li);}
function artworkTheme(){
 $('#cover-image').src=imgFor(posts[0]);$('#post-img').src=imgFor(current);renderFeed();
}
document.addEventListener('template-settings',artworkTheme);
persist();updateInbox();artworkTheme();
