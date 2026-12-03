import {icon} from './icons.js';
import {cardCoverPath} from './cover-assets.js';
import {canonicalAudioURL,retryAudioURL,retryableMediaError} from './media-source.js';
import {chapterProgress,continueIndex,validRate,bookStatus,shelves,chapterWasFinished,allChaptersFinished,updateChapterProgress,reconcileBookProgress,setBookShelf} from './progress.js';
import {initAppearance} from './preferences.js';
import {initAmbience} from './ambience.js';
import {bindMediaSession} from './media-session.js';
import {createPlaybackHealth,createPlaybackClock} from './playback-health.js';
import {createAudioSession} from './audio-session.js';
import {createPlaybackDiagnostics} from './playback-diagnostics.js';
import {initPlayerView} from './player-view.js';
import {createSleepTimer} from './sleep-timer.js';
import {bindBackSwipe} from './navigation-gesture.js';
const $=id=>document.getElementById(id),audio=$('audio'),storageKey='daily-reading-github:v1';
const currentSource=()=>canonicalAudioURL(audio.currentSrc);
const audioSession=createAudioSession();
const appearance=initAppearance();const ambience=initAmbience();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finite=(n,f=0)=>Number.isFinite(n)&&n>=0?n:f;
const time=n=>Math.floor(finite(n)/60)+':'+String(Math.floor(finite(n)%60)).padStart(2,'0');
const professional='AI 講師與顧問專業養成',exploration='跨領域知識探索';
const professionalLabel='AI 架構師與 AI 顧問';
const categoryLabel=category=>category===professional?professionalLabel:category;
const shelfInfo={unread:{label:'未讀',caption:'讓好奇心，從這裡發芽。',intro:'還沒翻開的故事，靜靜等你出發。',landscape:'forest'},reading:{label:'正在讀',caption:'沿著自己的節奏，慢慢走。',intro:'接上上次停留的地方，繼續這一段旅程。',landscape:'coast'},completed:{label:'已讀完',caption:'走過的風景，留在心裡。',intro:'讀過、聽過的篇章，隨時歡迎你再回來。',landscape:'mountains'}};
let state={schema:1,books:{}},catalog,book,index=0,loading=false,lastSave=0,reader=null,viewBook=null,selection=0,playbackSelection=0,pendingRestore=null,restoreCurrent=null,previewSeek=null,recoveryCount=0,wantsPlayback=false,requestedSeek=null,refreshLibrary=null,shelfSignature='',pendingUserSeek=null,userSeekStarted=0,endedRecorded=false;
try{const s=JSON.parse(localStorage.getItem(storageKey));if(s?.schema===1&&s.books&&typeof s.books==='object'&&!Array.isArray(s.books))state=s;}catch{/* Playback remains available without storage. */}
const playbackClock=createPlaybackClock();let clockJumpPending=null;
const playbackLog=createPlaybackDiagnostics(audio,{read:()=>({bookId:book?.bookId,chapterId:book?.chapters[index]?.chapterId,intent:wantsPlayback,loading})});
const playerView=initPlayerView(audio,{current:()=>book?{book,index,favorite:localBook(book.bookId).favorite===true,started:bookStatus(book,localBook(book.bookId))!=='unread'}:null,favorite:()=>{if(book){const b=localBook(book.bookId);b.favorite=!b.favorite;store();}},select:(next,b)=>{const saved=localBook(b.bookId),ch=b.chapters[next];saved.chapters[ch.chapterId]={...saved.chapters[ch.chapterId],rate:validRate(audio.playbackRate)};selectForUser(next,b);},read:(b,id)=>{if(viewBook?.bookId===b.bookId)read(b,id);else{window.addEventListener('hashchange',()=>read(b,id),{once:true});location.hash='book/'+b.bookId;}}});
const sleepTimer=createSleepTimer({pause:()=>{wantsPlayback=false;audio.pause();persist();$('status').textContent='睡眠定時已停止播放 · 原進度已保留';},changed:value=>{$('sleep-label').textContent=value.chapter?'本章播完停止':value.deadline?'定時已開啟':'睡眠定時';}});
for(const button of document.querySelectorAll('[data-sleep]'))button.onclick=()=>{sleepTimer.set(button.dataset.sleep);button.closest('details').open=false;};
function localBook(id){const b=state.books[id]||={chapters:{}};b.chapters||={};return b;}
function store(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{$('status').textContent='瀏覽器無法保存進度；仍可播放';}}
function guardPlaybackClock(force=false){
 if(!book||audio.error||audio.seeking||!audio.readyState||currentSource()!==book.chapters[index].audioUrl||(!force&&(loading||pendingRestore||pendingUserSeek!==null)))return true;
 const observe=()=>playbackClock.observe({token:selection,position:audio.currentTime,playing:wantsPlayback&&!audio.paused&&!audio.ended});
 const result=observe();if(result.valid)return true;
 if(!clockJumpPending||clockJumpPending.token!==selection){
  const pending={token:selection,position:result.position};clockJumpPending=pending;
  // Allow native seeking events to arrive before treating an unannounced jump as a decoder fault.
  setTimeout(()=>{
   if(clockJumpPending!==pending)return;clockJumpPending=null;
   if(pending.token!==selection||!book||audio.error||audio.seeking||currentSource()!==book.chapters[index].audioUrl)return;
   const final=observe();if(final.valid){if(audio.ended)chapterEnded();else persist();return;}
   requestedSeek=final.position;pendingUserSeek=final.position;loading=true;pendingRestore=null;
   console.info('audio-clock-discontinuity '+JSON.stringify({bookId:book.bookId,chapterId:book.chapters[index].chapterId,observed:audio.currentTime,safePosition:final.position}));
   if(recoveryCount<2)recoverAudio('clock-discontinuity');
   else{wantsPlayback=false;audio.pause();display();$('retry-load').hidden=false;$('status').textContent='音訊定位異常；原進度已保留，可重新連線';}
  },200);
 }
 return false;
}
function recordNativeEnd(){
 if(endedRecorded||!book||!audio.ended||audio.error||currentSource()!==book.chapters[index].audioUrl)return;
 if(!guardPlaybackClock(true))return;
 endedRecorded=true;loading=false;pendingRestore=null;restoreCurrent=null;pendingUserSeek=null;requestedSeek=null;
 const s=localBook(book.bookId),ch=book.chapters[index];
 s.chapters[ch.chapterId]=updateChapterProgress(s.chapters[ch.chapterId],ch.durationSec,{positionSec:finite(audio.duration,finite(audio.currentTime)),pendingSeekSec:undefined,rate:audio.playbackRate,completed:true},true);
}
function persist(){
 if(!guardPlaybackClock())return;
 recordNativeEnd();
 if(loading&&audio.readyState>=1)restoreCurrent?.();
 if(book&&!loading&&pendingUserSeek===null&&!audio.seeking&&!audio.error&&audio.readyState&&currentSource()===book.chapters[index].audioUrl){const s=localBook(book.bookId),ch=book.chapters[index],positionSec=finite(audio.currentTime);s.activeChapter=ch.chapterId;state.activeBook=book.bookId;s.chapters[ch.chapterId]=updateChapterProgress(s.chapters[ch.chapterId],ch.durationSec,{positionSec,pendingSeekSec:undefined,rate:audio.playbackRate,completed:audio.ended||(s.chapters[ch.chapterId]?.completed===true&&(positionSec>=audio.duration-1||(audio.paused&&positionSec===0)))});}
 if(reader){const s=localBook(reader.bookId);s.readChapter=reader.chapterId;s.chapters[reader.chapterId]={...s.chapters[reader.chapterId],readingY:window.scrollY};}
 store();lastSave=Date.now();refreshProgressLabels();
}
function display(){const position=previewSeek??(loading&&book?resumePosition():audio.currentTime);$('current').textContent=time(position);$('duration').textContent=time(audio.duration);$('rate-label').textContent=audio.playbackRate+'×';$('seek').max=String(finite(audio.duration));$('seek').value=String(finite(position));$('seek').style.setProperty('--played',(audio.duration>0?Math.min(100,finite(position)/audio.duration*100):0)+'%');document.querySelector('.player').dataset.playing=String(!audio.paused);$('play').setAttribute('aria-label',audio.paused?'播放':'暫停');for(const b of $('rate').children)b.setAttribute('aria-pressed',String(Number(b.dataset.rate)===audio.playbackRate));}
function started(b){const s=localBook(b.bookId);s.started=true;state.lastReadingBook=b.bookId;if(s.shelfOverride==='unread')s.shelfOverride='reading';store();refreshShelves();}
function interruptionStatus(){persist();$('status').textContent='系統暫時中斷音訊 · 原進度已保留';}
async function play(userInitiated=false){if(!book)return;playbackLog.record(userInitiated?'user-play':'auto-play');wantsPlayback=true;playbackSelection=selection;if(pendingRestore)pendingRestore.allowAdvance=true;if(!audioSession.prepare({userInitiated})){interruptionStatus();return;}if(audio.ended&&pendingUserSeek===null){restartChapter(userInitiated);return;}const token=selection;audio.preload='auto';try{await audio.play();if(token===selection){restoreCurrent?.();started(book);playerView.update();$('status').textContent='播放中 · 本機進度自動保存';}}catch(e){if(token===selection&&e.name!=='AbortError'){if(audioSession.interrupted()){interruptionStatus();return;}/* A pre-open failure can reject play() before its native error event. Preserve user intent while the same bounded media-error handler reconnects. */if(e.name!=='NotAllowedError'&&navigator.onLine!==false&&retryableMediaError(audio.error)&&recoveryCount<2){mediaError();return;}$('status').textContent=e.name==='NotAllowedError'?'瀏覽器暫停了自動接播；按播放繼續本章。':'無法播放：'+e.message;wantsPlayback=false;$('retry-load').hidden=false;}}}
function finishRestore(){
 const pending=pendingRestore;if(!pending||pending.seekPending||pending.token!==selection||currentSource()!==book?.chapters[index]?.audioUrl||audio.seeking||audio.error||!Number.isFinite(audio.currentTime))return;
 if(pending.position>0&&audio.readyState<2)return;
 // A native event can arrive after playback has already advanced from its saved
 // starting point. Accept that real elapsed playback, while rejecting zero or a
 // position before the requested point. Never seek back after restore succeeds.
 const advanced=pending.allowAdvance?Math.max(0,performance.now()-pending.startedAt)/1000*2:0;
 if(audio.currentTime<pending.position-.5||audio.currentTime>pending.position+.5+advanced)return;
 playbackClock.reset(selection,audio.currentTime,wantsPlayback&&!audio.paused&&!audio.ended);
 pendingRestore=null;pendingUserSeek=null;requestedSeek=null;loading=false;display();persist();$('status').textContent=audio.paused?'已就緒 · 進度只儲存在本機':'播放中 · 本機進度自動保存';
}
function selectChapter(next,autoplay=false,targetBook=book,restart=false,recovering=false,userInitiated=false){
 if(!targetBook||next<0||next>=targetBook.chapters.length)return;
 const same=book?.bookId===targetBook.bookId&&index===next;
 if(same&&!restart&&!recovering&&!audio.error){if(autoplay)void play(userInitiated);return;}
 // Restart a ready chapter by seeking its existing stream. Reloading the same
 // URL needlessly tears down Firefox's decoder and can report old abort errors.
 if(same&&restart&&!recovering&&!loading&&!audio.error&&audio.readyState>=2&&Number.isFinite(audio.duration)&&currentSource()===targetBook.chapters[next].audioUrl){seekTo(0);if(autoplay)void play(userInitiated);return;}
 persist();if(!recovering){recoveryCount=0;requestedSeek=null;pendingUserSeek=null;}wantsPlayback=autoplay;loading=true;pendingRestore=null;previewSeek=null;const token=++selection;audio.pause();book=targetBook;index=next;const ch=book.chapters[index],s=localBook(book.bookId),saved=chapterProgress(s.chapters[ch.chapterId],ch.durationSec),position=recovering&&requestedSeek!==null?requestedSeek:restart?0:saved.positionSec;
 // Keep the selected start before metadata. A connection failure can arrive
 // before pendingRestore exists; a finished chapter may still store its old end.
 requestedSeek=position;playbackClock.reset(token,position,false);clockJumpPending=null;
 if(restart)s.chapters[ch.chapterId]=updateChapterProgress(s.chapters[ch.chapterId],ch.durationSec,{positionSec:0,completed:false});
 // Selection is user intent and can be saved before bytes arrive. Position stays
 // untouched until restoration is verified, so a quick reopen cannot pick the
 // previously selected chapter while the current chapter is still loading.
 s.activeChapter=ch.chapterId;state.activeBook=book.bookId;store();
 $('now-title').textContent=ch.title;$('status').textContent='載入原始音訊…';$('retry-load').hidden=true;$('previous').disabled=index===0;$('next').disabled=index===book.chapters.length-1;
 const loadStarted=performance.now();
 const restore=()=>{if(token!==selection||!loading||audio.error||currentSource()!==ch.audioUrl||audio.readyState<1||!Number.isFinite(audio.duration))return;if(pendingRestore){if(pendingRestore.seekPending)return;if(!pendingRestore.dataRetry&&!audio.seeking&&audio.readyState>=2&&audio.currentTime<pendingRestore.position-.5){pendingRestore.dataRetry=true;pendingRestore.seekPending=true;audio.currentTime=pendingRestore.position;}finishRestore();return;}const target=Math.min(position,Math.max(0,audio.duration-.1)),latest=localBook(book.bookId).chapters[ch.chapterId];if(saved.completed&&!restart)s.chapters[ch.chapterId]={...s.chapters[ch.chapterId],completed:true};pendingRestore={token,position:target,startedAt:loadStarted,allowAdvance:playbackSelection===token};const rate=validRate(latest?.rate);if(audio.playbackRate!==rate)audio.playbackRate=rate;finishRestore();if(!loading)return;if(Math.abs(audio.currentTime-target)>.01){pendingRestore.seekPending=true;audio.currentTime=target;}finishRestore();display();};
 // Some media backends can miss metadata delivery around an interrupted load.
 // Native data/canplay events retry the same guarded restore; a completed restore
 // is never applied again, and a source from an older selection is ignored.
 restoreCurrent=restore;audio.onloadedmetadata=restore;audio.onloadeddata=restore;audio.oncanplay=restore;
 audio.defaultPlaybackRate=validRate(s.chapters[ch.chapterId]?.rate);audio.removeAttribute('src');audio.load();audio.preload=autoplay||recovering?'auto':'metadata';audio.src=retryAudioURL(ch.audioUrl,recovering?Math.max(1,recoveryCount):0,Date.now()+'-'+token);audio.load();endedRecorded=false;/* Reset the previous native resource synchronously; restore only from the selected resource metadata/data events. */restore();display();markActive();playerView.update();if(autoplay)void play(userInitiated);
}
function selectForUser(next,targetBook=book){selectChapter(next,true,targetBook,false,false,true);}
function restartChapter(userInitiated=true){if(book)selectChapter(index,true,book,true,false,userInitiated);}
function advanceChapter(){
 if(!book||index+1>=book.chapters.length)return;
 const next=book.chapters[index+1],s=localBook(book.bookId),rate=validRate(audio.playbackRate);
 // A continuous listening queue starts the next chapter at its beginning. Manual
 // selection still restores that chapter's own position. Never change source bytes.
 s.chapters[next.chapterId]={...s.chapters[next.chapterId],rate};
 selectChapter(index+1,true,book,true);audio.playbackRate=rate;
}
function chapterEnded(){
 if(!book||!audio.ended||audio.error||currentSource()!==book.chapters[index].audioUrl)return;
 if(!guardPlaybackClock(true))return;
 // A verified native end is authoritative even if the final seek/data callback
 // was late. Record completion before sleep/OS handling or advancing the source.
 recordNativeEnd();persist();const s=localBook(book.bookId),complete=allChaptersFinished(book,s);
 if(s.shelfOverride==='reading'&&complete){delete s.shelfOverride;store();refreshShelves();}
 sleepTimer.chapterEnded();if(audioSession.interrupted())return;
 if(wantsPlayback&&index+1<book.chapters.length)advanceChapter();
 else{wantsPlayback=false;$('status').textContent=complete?'本書已聽完 · 可從頭重聽':index+1===book.chapters.length?'已到本書最後一章 · 其他章節仍可選擇收聽':'本章已聽完';refreshProgressLabels();}
}
function seekTo(position){if(loading||!audio.readyState)return;requestedSeek=Math.min(Math.max(0,position),finite(audio.duration));pendingUserSeek=requestedSeek;userSeekStarted=performance.now();health.reset();if(book&&currentSource()===book.chapters[index].audioUrl){const s=localBook(book.bookId),ch=book.chapters[index];s.chapters[ch.chapterId]=updateChapterProgress(s.chapters[ch.chapterId],ch.durationSec,{positionSec:requestedSeek,pendingSeekSec:requestedSeek,rate:audio.playbackRate,completed:false});store();}playbackClock.seek(selection,requestedSeek,wantsPlayback&&!audio.paused);audio.currentTime=requestedSeek;endedRecorded=false;display();persist();}
function settleUserSeek(){
 if(loading||audio.seeking||audio.error)return;
 if(pendingUserSeek!==null){const advance=wantsPlayback&&!audio.paused?Math.max(0,performance.now()-userSeekStarted)/1000*2:0;if(audio.currentTime<pendingUserSeek-.5||audio.currentTime>pendingUserSeek+.5+advance)return;}
 pendingUserSeek=null;requestedSeek=null;
}
function nativeSeeked(){
 const pending=pendingRestore;
 if(pending?.token===selection&&currentSource()===book?.chapters[index]?.audioUrl){
  pending.seekPending=false;restoreCurrent?.();
  // The decoder completed both seeks at zero instead of the saved point.
  // Reopen the same verified stream, keeping paused intent and the saved point.
  if(pendingRestore===pending&&!pending.seekPending&&pending.dataRetry&&audio.currentTime<pending.position-.5){
   if(recoveryCount<2)recoverAudio('restore-seek-failed');
   else{wantsPlayback=false;audio.pause();$('retry-load').hidden=false;$('status').textContent='音訊定位失敗；原進度已保留，可重新連線';}
   return;
  }
 }
 finishRestore();settleUserSeek();persist();
}
function resumePosition(){return pendingUserSeek??pendingRestore?.position??requestedSeek??(!loading&&currentSource()===book?.chapters[index]?.audioUrl&&audio.readyState?finite(audio.currentTime):localBook(book.bookId).chapters[book.chapters[index].chapterId]?.positionSec??0);}
function recoverAudio(reason,manual=false,userInitiated=false){
 if(!book||(!manual&&!wantsPlayback&&pendingUserSeek===null&&!pendingRestore?.position))return;
 if(audioSession.interrupted()&&!userInitiated){interruptionStatus();return;}
 const resumePlayback=wantsPlayback||reason==='manual-play'||reason==='system-play';requestedSeek=resumePosition();if(manual)recoveryCount=0;else recoveryCount++;
 console.info('audio-recovery '+JSON.stringify({bookId:book.bookId,chapterId:book.chapters[index].chapterId,reason,resumePlayback,attempt:recoveryCount,positionSec:requestedSeek}));
 selectChapter(index,resumePlayback,book,false,true,userInitiated);$('status').textContent='正在重新連線 · 保留原章節與播放位置';
}
function mediaError(){const code=audio.error?.code,token=selection;if(!code||!book||currentSource()!==book.chapters[index].audioUrl)return;requestedSeek=resumePosition();loading=true;pendingRestore=null;display();
 if(audioSession.interrupted()){interruptionStatus();return;}
 if(book&&wantsPlayback&&navigator.onLine!==false&&retryableMediaError(audio.error)&&recoveryCount<2){queueMicrotask(()=>{if(token===selection&&wantsPlayback&&audio.error)recoverAudio('media-error-'+code);});}
 else{$('status').textContent='音訊連線中斷（'+(code||'網路')+'）；原進度已保留，可重新連線';$('retry-load').hidden=false;}
}
const health=createPlaybackHealth({read:()=>({token:selection,time:pendingUserSeek!==null?0:audio.currentTime,intent:wantsPlayback||pendingUserSeek!==null,loading:loading||audio.seeking||pendingUserSeek!==null,paused:audio.paused,ended:audio.ended,interrupted:audioSession.interrupted(),error:!!audio.error?.code,offline:navigator.onLine===false,attempt:recoveryCount}),recover:recoverAudio,status:kind=>{
 if(kind==='idle')return;
 $('retry-load').hidden=!['offline','buffering','waiting','media-error'].includes(kind);
 const messages={'media-error':'音訊回報連線錯誤 · 原進度已保留，可重新連線',healthy:audio.paused?'已就緒 · 進度只儲存在本機':'播放中 · 本機進度自動保存',interrupted:'系統暫時中斷音訊 · 原進度已保留',offline:'網路已離線 · 保留進度，連線恢復後繼續',buffering:'正在緩衝音訊 · 原進度已保留',waiting:'音源回應緩慢，仍在等待 · 可按重新連線',recovering:'正在重新連線 · 保留原章節與播放位置'};
 $('status').textContent=messages[kind];
}});
// Observe native interruptions, but let the OS resume its media element. A return
// to this page must not override a user's pause or another app's audio focus.
audioSession.subscribe(()=>{health.reset();if(!book)return;if(audioSession.interrupted()){interruptionStatus();return;}if(audio.ended)chapterEnded();else if(audio.paused&&wantsPlayback){$('status').textContent='系統中斷已結束 · 按播放從原位置繼續';$('retry-load').hidden=false;}else health.tick();});
// Native ended is primary: mobile OSes may suspend timers. Reconcile again when
// the page returns, without forcing playback over a pause or OS interruption.
setInterval(()=>{sleepTimer.tick();if(wantsPlayback||pendingUserSeek!==null){if(audio.ended)chapterEnded();else health.tick();}},1000);
window.addEventListener('online',()=>{if(wantsPlayback&&book&&!audio.ended&&(loading||audio.error))recoverAudio('online',true);else health.tick();});
$('retry-load').onclick=()=>recoverAudio('manual',true,true);
function refreshProgressLabels(){
 refreshShelves();
 if(!viewBook)return;const s=localBook(viewBook.bookId);
 for(const ch of viewBook.chapters){const p=chapterProgress(s.chapters[ch.chapterId],ch.durationSec),finished=chapterWasFinished(s.chapters[ch.chapterId],ch.durationSec),label=document.querySelector('[data-progress="'+ch.chapterId+'"]'),button=document.querySelector('[data-play="'+ch.chapterId+'"]');if(label)label.textContent=time(ch.durationSec)+(p.completed?' · 已聽完':finished?p.positionSec>0?' · 已聽完 · 重聽至 '+time(p.positionSec):' · 已聽完 · 可重聽':p.positionSec>0?' · 上次聽到 '+time(p.positionSec):' · 尚未收聽');if(button){button.textContent=p.positionSec>0?'續聽':p.completed||finished?'重聽':'播放';button.title=p.positionSec>0?'從 '+time(p.positionSec)+' 續聽':p.completed||finished?'已聽完，從頭重聽':'從頭開始';}}
 const ch=viewBook.chapters[continueIndex(viewBook,s)],p=chapterProgress(s.chapters[ch.chapterId],ch.durationSec),start=$('start-book');if(start)start.textContent=p.completed?'重新收聽':p.positionSec>0?'續聽第 '+(viewBook.chapters.indexOf(ch)+1)+' 章 · '+time(p.positionSec):'開始第 '+(viewBook.chapters.indexOf(ch)+1)+' 章';
}
function markActive(){for(const b of document.querySelectorAll('[data-play]'))b.setAttribute('aria-current',String(b.dataset.play===book?.chapters[index]?.chapterId));}
function cover(b,large=false){if(b.coverKind==='original-template')return '<div '+(large?'id="cover"':'')+' class="book-cover '+(b.category===professional?'cover-olive':'cover-clay')+' '+(large?'cover-large':'')+'" role="img" aria-label="'+esc(b.title)+'的原版型封面"><span class="cover-label">日讀原創知識書</span><div class="cover-art"><i></i><i></i><i></i><i></i></div><div class="cover-type">'+(b.category===professional?'THE ART OF<br>INTELLIGENCE':'A WORLD<br>TO DISCOVER')+'</div><strong>'+esc(b.title)+'</strong><div class="cover-footer"><span>'+esc(b.date.slice(0,4))+' EDITION</span><span>日 讀</span></div></div>';return '<div class="book-cover has-cover-image '+(large?'cover-large':'')+'"><img '+(large?'id="cover"':'')+' src="'+esc(large?b.cover:cardCoverPath(b))+'" alt="'+esc(b.title)+'的封面" width="900" height="1350" loading="'+(large?'eager':'lazy')+'"></div>';}
function card(b){return '<article class="shelf-item"><a class="book-card" data-book="'+esc(b.bookId)+'" href="#book/'+esc(b.bookId)+'">'+cover(b)+'<div class="card-category">'+esc(categoryLabel(b.category))+'</div><div class="card-title"><h3>'+esc(b.title)+'</h3><span>↗</span></div><p class="card-description">'+esc(b.description)+'</p><div class="card-meta"><span>'+b.chapters.length+' 章</span><span>♫ '+b.chapters.length+' 章可聽</span><time>'+esc(b.date)+'</time></div></a><button class="tile-play" data-card-play="'+esc(b.bookId)+'" aria-label="收聽 '+esc(b.title)+'">'+icon('play')+'</button></article>';}
function heading(k,title,sub){return '<div class="page-heading"><div><span class="eyebrow">'+k+'</span><h1>'+title+'<span class="heading-dot">.</span></h1><p>'+sub+'</p></div></div>';}
function sceneMarkup(){return '<div class="storybook-scene" data-art="image" aria-hidden="true"><div class="scene-art scene-day"></div><div class="scene-art scene-night"></div><div class="scene-cloud cloud-one"></div><div class="scene-cloud cloud-two"></div><div class="scene-water"><i></i><i></i><i></i></div><div class="scene-stars"><i></i><i></i><i></i><i></i></div><div class="scene-cabin"><span class="cabin-smoke"></span><span class="cabin-chimney"></span><span class="cabin-roof"></span><span class="cabin-wall"></span><span class="cabin-window"></span><span class="cabin-door"></span><span class="cabin-books"></span><span class="cabin-step"></span></div><canvas class="scene-particles"></canvas><span class="scene-spark"></span></div>';}
function refreshShelves(){
 if(!catalog)return;const counts=Object.fromEntries(shelves.map(s=>[s,0]));for(const b of catalog.books)counts[bookStatus(b,state.books[b.bookId])]++;
 for(const e of document.querySelectorAll('[data-shelf-count]'))e.textContent=counts[e.dataset.shelfCount];
 const signature=catalog.books.map(b=>bookStatus(b,state.books[b.bookId])).join(',');if(signature!==shelfSignature){shelfSignature=signature;if(refreshLibrary)refreshLibrary();}
 if(viewBook&&$('reading-status')){const status=bookStatus(viewBook,state.books[viewBook.bookId]);for(const button of $('reading-status').children)button.setAttribute('aria-pressed',String(button.dataset.setShelf===status));document.querySelector('.back-link').href='#library/'+status;}
}
function home(){
 const recent=catalog.books.find(b=>b.bookId===(state.lastReadingBook||state.activeBook)&&bookStatus(b,state.books[b.bookId])==='reading');
 $('view').innerHTML=heading('A LITTLE SPACE TO WANDER','今日書房','在文字與聲音之間，留一點時間給自己。')+'<section class="landscape-hero home-hero">'+sceneMarkup()+'<div class="hero-copy"><span class="eyebrow">READ AT YOUR OWN PACE</span><h2>翻開一本書，<br>走進一片新風景。</h2><p>不急著抵達，讓好奇心帶路。</p><a class="button primary" href="#library/unread">看看未讀的書 <span>↗</span></a></div></section><section class="home-section"><div class="section-title"><div><span class="eyebrow">MY READING TRAILS</span><h2>今天，想走哪一條路？</h2></div><span>'+catalog.books.length+' 本藏書 · '+catalog.books.reduce((n,b)=>n+b.chapters.length,0)+' 章可聽</span></div><div class="shelf-portals">'+shelves.map(s=>'<a class="shelf-portal '+s+'" href="#library/'+s+'"><img src="illustrations/'+shelfInfo[s].landscape+'.svg" alt="" width="1200" height="460"><div><span class="portal-count"><strong data-shelf-count="'+s+'">0</strong> 本</span><h3>'+shelfInfo[s].label+' <span>↗</span></h3><p>'+shelfInfo[s].intro+'</p></div></a>').join('')+'</div></section>'+(recent?'<section class="home-section"><a class="continue-card" href="#book/'+esc(recent.bookId)+'"><span class="continue-icon">♫</span><div><span class="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h3>'+esc(recent.title)+'</h3><p>回到上次的篇章</p></div><span>繼續 →</span></a></section>':'')+'<p class="shelf-note">三個書架分開瀏覽，進度留在目前的瀏覽器。所有藏書持續保留。</p>';
}
function library(params,shelf='unread'){
 const cat=params.get('category')==='professional'?professional:params.get('category')==='exploration'?exploration:'',q=params.get('q')||'';
 const info=shelfInfo[shelf];
 $('view').innerHTML='<section class="reference-masthead">'+sceneMarkup()+'<a class="masthead-brand" href="#library/unread">日讀</a><form class="search-box" id="search-form"><span aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m15 15 6 6" stroke="currentColor" stroke-width="1.5"/></svg></span><input id="search-input" type="search" aria-label="搜尋書籍" placeholder="搜尋書籍" value="'+esc(q)+'" maxlength="200"><button aria-label="搜尋這個書架">搜尋</button></form></section><div class="reference-shelf-heading"><h1>我的書架</h1><details class="category-menu" open><summary aria-label="選擇書籍主題">主題 '+icon('down')+'</summary><nav class="filter-tabs" aria-label="書籍分類">'+[['','全部主題'],['professional',professionalLabel],['exploration','跨領域探索']].map(([id,label])=>'<a class="'+((params.get('category')||'')===id?'active':'')+'" href="#library/'+shelf+'?category='+id+'">'+label+'</a>').join('')+'</nav></details></div><nav class="shelf-tabs" aria-label="閱讀分區">'+shelves.map(s=>'<a href="#library/'+s+'" '+(s===shelf?'aria-current="page"':'')+'>'+shelfInfo[s].label+'<span data-shelf-count="'+s+'">0</span></a>').join('')+'</nav><p id="search-count" class="sr-only" role="status"></p><div id="book-select" class="book-grid library-grid" data-shelf="'+shelf+'"></div><p class="shelf-note">進度保存在目前瀏覽器 · 所有藏書持續保留</p>';
 document.querySelector('.category-menu').open=!matchMedia('(max-width:560px)').matches;
 $('book-select').onclick=e=>{const button=e.target.closest('[data-card-play]');if(!button)return;const b=catalog.books.find(b=>b.bookId===button.dataset.cardPlay);if(b){selectForUser(continueIndex(b,localBook(b.bookId)),b);playerView.expand(true);}};
 const filter=value=>{const query=value.trim().toLocaleLowerCase(),all=catalog.books.filter(b=>bookStatus(b,state.books[b.bookId])===shelf),books=all.filter(b=>(!cat||b.category===cat)&&[b.title,b.description,...b.chapters.map(c=>c.title)].join(' ').toLocaleLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date));$('book-select').innerHTML=books.map(card).join('')||'<div class="shelf-empty"><span class="empty-mark" aria-hidden="true">'+(shelf==='completed'?'✓':'○')+'</span><h2>'+(all.length?'沒有找到符合的書籍':shelf==='reading'?'新的旅程，從一本書開始':shelf==='completed'?'慢慢讀，不急著走完':'這裡的書，都已經啟程了')+'</h2><p>'+(all.length?'換個關鍵字或主題試試。':info.intro)+'</p><a href="#library/'+(shelf==='unread'?'reading':'unread')+'">前往'+(shelf==='unread'?'正在讀':'未讀')+'書架 →</a></div>';$('search-count').textContent=books.length+' 本'+info.label+'書籍';};filter(q);refreshLibrary=()=>filter($('search-input').value);
 $('search-input').addEventListener('input',e=>filter(e.target.value));$('search-form').addEventListener('submit',e=>{e.preventDefault();const p=new URLSearchParams(params);p.set('q',$('search-input').value);location.hash='library/'+shelf+'?'+p;});
}
function detail(id){
 viewBook=catalog.books.find(b=>b.bookId===id);if(!viewBook){$('view').innerHTML='<h1>找不到書籍</h1><a href="#library">返回書庫</a>';return;}
 const b=viewBook,s=localBook(id);
 $('view').innerHTML='<a class="back-link" href="#library">'+icon('back')+' 返回書庫</a><section class="book-hero">'+cover(b,true)+'<div class="book-intro"><span class="eyebrow">'+esc(categoryLabel(b.category))+'</span><h1 id="book-title">'+esc(b.title)+'</h1><p id="description">'+esc(b.description)+'</p><div class="detail-meta"><span>'+b.chapters.length+' 個章節</span><span>♫ '+time(b.chapters.reduce((n,c)=>n+c.durationSec,0))+' · '+b.chapters.length+' 章可聽</span><span>'+esc(b.date)+' · v'+esc(b.version)+'</span></div><div class="button-row"><button class="button primary" id="start-book">繼續收聽</button><a class="button secondary" href="'+esc(b.releaseUrl)+'" target="_blank" rel="noreferrer">原始音檔與雜湊 ↗</a></div><p class="local-note">文字由 ChatGPT、音訊由 NotebookLM 生成。數字與英文術語仍待人工核對。</p></div></section><section class="chapters-section"><div class="section-title"><div><span class="eyebrow">TABLE OF CONTENTS</span><h2>一章一章，慢慢理解</h2></div><span>'+b.chapters.length+' / '+b.chapters.length+' 章音訊已完成</span></div><nav id="chapters" class="chapter-list" aria-label="章節目錄">'+b.chapters.map((ch,i)=>'<article class="chapter-row"><div class="chapter-summary"><span class="chapter-number">'+String(i+1).padStart(2,'0')+'</span><div class="chapter-name"><h3>'+esc(ch.title)+'</h3><span data-progress="'+esc(ch.chapterId)+'">'+time(ch.durationSec)+'</span></div><div class="chapter-actions"><button class="read-button" data-read="'+esc(ch.chapterId)+'" aria-label="閱讀 '+esc(ch.title)+'">閱讀原文 ⌄</button><button class="chapter-play" data-play="'+esc(ch.chapterId)+'" aria-label="播放 '+esc(ch.title)+'">▶</button></div></div></article>').join('')+'</nav></section><details class="references"><summary>參考來源與書籍資訊</summary><div class="prose" id="references-content"></div></details>';
 const statusRow=document.createElement('div');statusRow.className='reading-status-row';statusRow.innerHTML='<span class="status-label">我的書架</span><div id="reading-status" role="group" aria-label="閱讀狀態">'+shelves.map(status=>'<button data-set-shelf="'+status+'" aria-pressed="'+(bookStatus(b,s)===status)+'">'+shelfInfo[status].label+'</button>').join('')+'</div><span id="shelf-message" role="status">可手動標記；保留原本播放位置。</span>';$('description').after(statusRow);
 for(const button of $('reading-status').children)button.onclick=()=>{const next=button.dataset.setShelf;if(!shelves.includes(next))return;state.books[id]=setBookShelf(b,localBook(id),next);store();refreshShelves();$('shelf-message').textContent='已移至「'+shelfInfo[next].label+'」，播放位置不變。';};
 document.querySelector('.back-link').href='#library/'+bookStatus(b,s);
 $('start-book').onclick=()=>selectForUser(continueIndex(b,localBook(b.bookId)),b);
 for(const btn of document.querySelectorAll('[data-play]'))btn.onclick=()=>selectForUser(b.chapters.findIndex(c=>c.chapterId===btn.dataset.play),b);
 for(const btn of document.querySelectorAll('[data-read]'))btn.onclick=()=>read(b,btn.dataset.read);
 const ref=$('text-references-'+b.bookId);if(ref)$('references-content').innerHTML=ref.innerHTML;markActive();refreshProgressLabels();
}
function closeReader(){if(reader)persist();document.body.dataset.readingOpen='false';const a=$('reader-content').firstElementChild;if(a){a.hidden=true;$('texts').append(a);}$('reading').hidden=true;reader=null;}
function leaveReader(){const id=reader?.bookId;closeReader();if(id){delete localBook(id).readChapter;store();}}
function backOneLevel(){
 if(playerView.back())return;
 if($('appearance-settings').open){$('appearance-settings').open=false;return;}
 if(reader){leaveReader();return;}
 if(viewBook){location.hash='library/'+bookStatus(viewBook,localBook(viewBook.bookId));return;}
 if(location.hash==='#guide'||location.hash==='#home')location.hash='library/unread';
}
bindBackSwipe(document.body,backOneLevel);
function read(b,id){closeReader();const a=$('text-'+id);if(!a)return;const saved=localBook(b.bookId).chapters[id];reader={bookId:b.bookId,chapterId:id};$('reader-content').append(a);a.hidden=false;$('reading').hidden=false;document.body.dataset.readingOpen='true';$('reading').scrollIntoView({block:'start'});$('markdown-download').href=b.chapters.find(c=>c.chapterId===id).markdown;localBook(b.bookId).readChapter=id;started(b);if(saved?.readingY>0)window.scrollTo(0,saved.readingY);else $('reading').scrollIntoView({block:'start'});}
function route(){if(!catalog)return;persist();closeReader();refreshLibrary=null;viewBook=null;const [requestedPath,query='']=location.hash.slice(1).split('?'),p=requestedPath||'library/unread';if(p.startsWith('book/')){detail(decodeURIComponent(p.slice(5)));const id=viewBook&&localBook(viewBook.bookId).readChapter;if(id&&viewBook.chapters.some(c=>c.chapterId===id))read(viewBook,id);}else if(p==='library'||p.startsWith('library/'))library(new URLSearchParams(query),shelves.includes(p.split('/')[1])?p.split('/')[1]:'unread');else if(p==='guide')$('view').innerHTML=heading('DAILY LIBRARY','使用指南','閱讀與收聽，照自己的節奏。')+'<section class="prose guide"><h2>三個書架，三種步調</h2><p>「未讀」、「正在讀」與「已讀完」是分開的頁面。第一次閱讀原文或開始收聽，書籍會進入正在讀；全部章節聽完後移入已讀完。純文字閱讀也能在書籍頁的「我的書架」手動標記已讀完，或調整其他狀態。調整書架不會清除原本的播放位置。單純打開網站或載入音訊不會算成開始閱讀。</p><h2>收藏與進度</h2><p>全部書籍長期保留。可在每個書架按主題或書名、簡介、章名搜尋。播放器支援倍速、拖曳與自動下一章；再次播放會接上原位置，也可以明確選擇從頭播放。進度與書架狀態儲存在目前瀏覽器，沒有帳號或跨裝置同步。清除網站資料會清除進度，可先匯出本機進度。</p><h2>每日新增書籍</h2><p>本機產書與 NotebookLM 成品完成後，發布工具驗證公開權利、全部章節與雜湊，將原音訊上傳 GitHub Releases，再由 Actions 建置網站。等待中的書籍不會假裝已上架。NotebookLM 仍需要已登入的瀏覽器與本機執行。</p><a href="https://github.com/guizhan21/daily-reading-github-test">原始碼、發布工具及驗收紀錄 ↗</a></section>';else home();for(const a of document.querySelectorAll('.sidebar nav a')){const active=a.hash==='#'+(p==='library'?'library/unread':p||'home');if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}refreshShelves();ambience.refresh();if(!reader)window.scrollTo(0,0);}
$('play').onclick=()=>{if(!audio.paused){wantsPlayback=false;audio.pause();}else if(audio.error)recoverAudio('manual-play',true,true);else void play(true);};$('restart').onclick=()=>restartChapter(true);$('previous').onclick=()=>selectForUser(index-1);$('next').onclick=()=>selectForUser(index+1);$('rewind').onclick=()=>{if(audio.readyState){seekTo(audio.currentTime-15);}};$('forward').onclick=()=>{if(audio.readyState){seekTo(audio.currentTime+15);}};
$('seek').oninput=()=>{if(!loading&&audio.readyState){previewSeek=Number($('seek').value);display();}};$('seek').onchange=()=>{if(!loading&&audio.readyState&&previewSeek!==null){const target=previewSeek;previewSeek=null;seekTo(target);}};for(const b of $('rate').children)b.onclick=()=>{const rate=Number(b.dataset.rate);audio.playbackRate=rate;if(book){const s=localBook(book.bookId),id=book.chapters[index].chapterId;s.chapters[id]={...s.chapters[id],rate};}display();persist();if(document.querySelector('.player').dataset.expanded==='true')$('rate-picker').open=false;};
audio.addEventListener('timeupdate',()=>{if(!guardPlaybackClock()){display();return;}sleepTimer.tick();if(!loading&&!audio.seeking&&!audio.error)settleUserSeek();display();if(Date.now()-lastSave>5000)persist();});audio.addEventListener('pause',()=>{finishRestore();display();persist();});audio.addEventListener('play',()=>{if(!loading)guardPlaybackClock();display();});audio.addEventListener('playing',finishRestore);audio.addEventListener('seeking',()=>{if(!loading&&currentSource()===book?.chapters[index]?.audioUrl){if(pendingUserSeek===null){pendingUserSeek=requestedSeek??finite(audio.currentTime);userSeekStarted=performance.now();health.reset();playbackClock.seek(selection,finite(audio.currentTime),wantsPlayback&&!audio.paused);}$('status').textContent='正在定位播放位置…';}});audio.addEventListener('seeked',nativeSeeked);audio.addEventListener('canplay',finishRestore);audio.addEventListener('error',mediaError);audio.addEventListener('ended',chapterEnded);
const mediaControls=bindMediaSession(audio,{play:()=>audio.error?recoverAudio('system-play',true,true):void play(true),pause:()=>{wantsPlayback=false;audio.pause();persist();},previous:()=>selectForUser(index-1),next:()=>selectForUser(index+1),seek:seekTo,transitioning:()=>wantsPlayback&&(loading||(audio.ended&&index+1<book?.chapters.length)),current:()=>book?{bookId:book.bookId,chapterId:book.chapters[index].chapterId,bookTitle:book.title,chapterTitle:book.chapters[index].title,cover:book.cover}:null});
window.addEventListener('pageshow',()=>{restoreCurrent?.();if(!audio.paused)mediaControls.update();});
window.addEventListener('pagehide',persist);window.addEventListener('hashchange',route);window.addEventListener('scroll',()=>{if(reader&&Date.now()-lastSave>1000)persist();},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();else{restoreCurrent?.();if(audio.ended)chapterEnded();else health.tick();if(book&&audio.paused&&wantsPlayback&&!loading&&!audio.ended&&!audioSession.interrupted())$('status').textContent='系統暫停了背景播放 · 按播放從原位置繼續';}});$('close-reader').onclick=leaveReader;
for(const [id,step] of [['reader-smaller',-1],['reader-larger',1]])$(id).onclick=()=>{const sizes=['normal','large','largest'],i=sizes.indexOf(appearance.get().size);appearance.set({size:sizes[Math.max(0,Math.min(2,i+step))]});};
$('dock-settings').onclick=()=>{const settings=$('appearance-settings');settings.open=!settings.open;if(settings.open)settings.querySelector('[data-preference]').focus();};
$('dock-search').onclick=()=>{const focus=()=>$('search-input')?.focus();if($('search-input'))focus();else{window.addEventListener('hashchange',focus,{once:true});location.hash='library/unread';}};
for(const mode of ['light','dark'])$('reader-'+mode).onclick=()=>appearance.set({theme:mode});
matchMedia('(max-width:560px)').addEventListener('change',event=>{const menu=document.querySelector('.category-menu');if(menu)menu.open=!event.matches;});
$('export-playback-log').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(playbackLog.export(),null,2)],{type:'application/json'}));a.download='daily-reading-playback-log.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('export-progress').onclick=()=>{persist();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='reading-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
document.querySelector('.skip-link').onclick=e=>{e.preventDefault();$('view').focus();};
try{const r=await fetch('data/books.json');if(!r.ok)throw Error('HTTP '+r.status);catalog=await r.json();if(!catalog.books.length)throw Error('等待書籍');for(const b of catalog.books)if(state.books[b.bookId])state.books[b.bookId]=reconcileBookProgress(b,state.books[b.bookId]);store();route();const b=catalog.books.find(b=>b.bookId===state.activeBook)||viewBook||catalog.books[0];selectChapter(continueIndex(b,localBook(b.bookId)),false,b);}catch(e){$('view').textContent='書庫未能載入：'+e.message;}
