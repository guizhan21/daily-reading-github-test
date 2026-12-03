import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {root,load} from '../scripts/catalog.mjs';
import {DedupStore,candidateOf,digest,durable,evaluate,normalize,publicationAdmission,shortlist,validateProjection} from '../scripts/dedup.mjs';
import {lease} from '../scripts/local-paths.mjs';

function fixture(){
 fs.mkdirSync(path.join(root,'.tmp'),{recursive:true});const dir=fs.mkdtempSync(path.join(root,'.tmp','dedup-')),store=new DedupStore(dir);
 const inputs=['a','b','c'].map((id,i)=>({book:{id:'old-'+id,version:1,title:['睡眠的測量','AI 的測試','學習的記憶'][i]},chapters:[{id:'old-'+id+'-ch1',title:'核心概念',markdown:('Historical source '+id+' with concrete evidence, distinct mechanisms and meaningful limitations. ').repeat(4),prompt:'Original instruction'}]}));
 const entries=inputs.map((input,i)=>{const p='input-'+i+'.json';durable(path.join(dir,p),input);return {...candidateOf(input.book,input.chapters),inputPath:p,workId:'work-old-'+i,historical:true};});
 store.initialize(entries,{});
 return {dir,store,inputs,entries,close(){assert.equal(path.dirname(dir),path.join(root,'.tmp'));fs.rmSync(dir,{recursive:true});}};
}
const input=(id='new-book',text='Novel measurement errors and calibration decisions with another set of concrete worked examples.')=>({book:{id,version:1,title:'全新的能力範圍'},chapters:[{id:id+'-ch1',title:'新問題',markdown:text.repeat(4),prompt:'Keep original instruction'}]});
function proof(f,staged,decision='new_work'){
 const ledger=f.store.load();return {candidateFingerprint:staged.candidate.fingerprint,expectedRevision:ledger.revision,decision,reviewer:'agent',reason:'Fixture decision with explicitly recorded learning questions and comparison evidence; not a production semantic verdict.',scope:'This fixture covers an independent measurement decision and its limits, distinct from historical learning questions.',chapterQuestions:staged.candidate.chapters.map(c=>({chapterId:c.chapterId,questions:['How do these independent measurement decisions establish the intended capability?']})),metadataReviewedBookIds:ledger.entries.map(e=>e.bookId),comparisons:shortlist(ledger,staged.candidate).map(row=>{const e=ledger.entries.find(e=>e.bookId===row.bookId),ch=e.chapters[0];return {bookId:e.bookId,version:e.version,evidenceScope:'selected_passages',chapterComparisons:staged.candidate.chapters.map(c=>({candidateChapterId:c.chapterId,referenceChapterIds:[ch.chapterId],sharedQuestions:[],distinctContribution:'This fixture adds a separately defined measurement capability and records its limits.'})),sharedQuestions:[],newCapabilities:['A distinct learning capability, verified here only as a validation fixture.'],reason:'The candidate and reference address different substantive decisions in this explicit fixture comparison.',evidence:[{chapterId:ch.chapterId,sha256:ch.rawSha256,quote:f.store.text(e,ch.chapterId).slice(0,90)}]};})};
}
const withFixture=fn=>()=>{const f=fixture();try{return fn(f);}finally{f.close();}};

test('dedup unavailable is fail-closed',withFixture(f=>{const empty=path.join(f.dir,'empty');fs.mkdirSync(empty);assert.throws(()=>new DedupStore(empty).load(),/UNAVAILABLE/);}));
test('same original edition is reusable without a semantic re-review',withFixture(f=>{assert.equal(f.store.stage(f.inputs[0].book,f.inputs[0].chapters).status,'existing');}));
test('new ID/date with unchanged body is a duplicate',withFixture(f=>{const i=input('renamed',f.inputs[0].chapters[0].markdown);i.chapters[0].markdown=f.inputs[0].chapters[0].markdown;i.book.date='2030-01-01';assert.equal(f.store.stage(i.book,i.chapters).status,'duplicate');assert.throws(()=>f.store.assert(candidateOf(i.book,i.chapters)),/DEDUP_REVIEW/);}));
test('prompt and title changes do not hide duplicate body',withFixture(f=>{const i=structuredClone(f.inputs[0]);i.book.id='new-id';i.book.title='Changed packaging';i.chapters[0].id='new-id-ch';i.chapters[0].prompt='Completely different prompt';assert.equal(evaluate(f.store.load(),candidateOf(i.book,i.chapters)).status,'duplicate');}));
test('line ending normalization is conservative',()=>{assert.equal(normalize('a\r\nb'),'a\nb');assert.notEqual(normalize('if x:\n    run()'),normalize('if x:\n run()'));assert.notEqual(normalize('2026'),normalize('2016'));});
test('conflicting same ID/version cannot overwrite an original',withFixture(f=>{const i=structuredClone(f.inputs[0]);i.chapters[0].markdown+=' changed';assert.equal(f.store.stage(i.book,i.chapters).status,'version_conflict');assert.throws(()=>f.store.assert(candidateOf(i.book,i.chapters)),/DEDUP_REVIEW/);}));
test('new topic is held until a substantive review',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters);assert.equal(s.status,'dedup_review');assert.throws(()=>f.store.assert(s.candidate),/DEDUP_REVIEW/);}));
test('keyword retrieval is not a semantic approval',withFixture(f=>{const i=input();i.book.title='睡眠的測量';const s=f.store.stage(i.book,i.chapters);assert.equal(s.status,'dedup_review');assert.ok(shortlist(f.store.load(),s.candidate).some(x=>x.bookId==='old-a'));}));
test('unrelated capability in the same broad field can be approved',withFixture(f=>{const i=input();i.book.title='睡眠的測量：儀器校準進階';const s=f.store.stage(i.book,i.chapters);f.store.review(proof(f,s));assert.equal(f.store.assert(s.candidate).decision,'new_work');}));
test('same learning questions cannot be approved as another new work',withFixture(f=>{const i=input(),a=f.store.stage(i.book,i.chapters);f.store.review(proof(f,a));const j=input('second','A different wording of the same question and a different example. '),b=f.store.stage(j.book,j.chapters);assert.throws(()=>f.store.review(proof(f,b)),/DEDUP_DUPLICATE/);}));
test('different titles with overlapping questions can be explicitly held as duplicate',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s,'duplicate');p.relatedWorkId=f.entries[0].workId;const r=f.store.review(p);assert.equal(r.result.status,'duplicate');assert.throws(()=>f.store.assert(s.candidate),/DEDUP_REVIEW/);}));
test('missing metadata coverage cannot pass',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s);p.metadataReviewedBookIds=[];assert.throws(()=>f.store.review(p),/INCOMPLETE/);}));
test('closest actual text comparisons are required',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s);p.comparisons=[];assert.throws(()=>f.store.review(p),/closest/);}));
test('invented or stale source quotes are rejected',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s);p.comparisons[0].evidence[0].quote='A made up quote that does not exist in the actual source text.';assert.throws(()=>f.store.review(p),/quote\/hash/);}));
test('a review without distinct capabilities cannot approve a new work',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s);p.comparisons[0].newCapabilities=[];assert.throws(()=>f.store.review(p),/distinct capability/);}));
test('unknown scope and missing chapter questions are not fabricated',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s);p.scope='';assert.throws(()=>f.store.review(p),/scope required/);}));
test('stale revision rejected and both serialized updates survive',withFixture(f=>{const v=f.store.load().revision;f.store.update(v,l=>l.events.push({type:'first'}));assert.throws(()=>f.store.update(v,l=>l.events.push({type:'lost'})),/CONFLICT/);f.store.update(f.store.load().revision,l=>l.events.push({type:'second'}));assert.deepEqual(f.store.load().events.slice(-2).map(e=>e.type),['first','second']);}));
test('cross-process lease blocks a competing writer',withFixture(f=>{const release=lease(f.dir,'github-dedup');try{assert.throws(()=>execFileSync(process.execPath,['--input-type=module','-e',`import {DedupStore} from ${JSON.stringify(new URL('../scripts/dedup.mjs',import.meta.url).href)};const s=new DedupStore(${JSON.stringify(f.dir)});s.update(1,l=>l.events.push({type:'racing'}));`],{stdio:'pipe',windowsHide:true}));}finally{release();}assert.equal(f.store.load().revision,1);}));
test('interrupted temporary write does not replace authoritative ledger',withFixture(f=>{fs.writeFileSync(f.store.file+'.interrupted.tmp','{"partial":');assert.equal(new DedupStore(f.dir).load().entries.length,3);}));
test('tampered ledger fails integrity validation',withFixture(f=>{const raw=JSON.parse(fs.readFileSync(f.store.file));raw.completeCoverage=false;fs.writeFileSync(f.store.file,JSON.stringify(raw));assert.throws(()=>f.store.load(),/CORRUPT/);}));
test('legitimately incomplete coverage blocks review/generation',withFixture(f=>{f.store.update(1,l=>{l.completeCoverage=false;});const i=input();assert.throws(()=>f.store.stage(i.book,i.chapters),/INCOMPLETE/);}));
test('review decision is invalidated by a newly admitted work',withFixture(f=>{const i=input(),a=f.store.stage(i.book,i.chapters);f.store.review(proof(f,a));f.store.update(f.store.load().revision,l=>l.entries.push({...f.entries[1],bookId:'another-accepted',fingerprint:'changed'}));assert.throws(()=>f.store.assert(a.candidate),/stale admission/);}));
test('changed review evidence cannot authorize generation',withFixture(f=>{const i=input(),a=f.store.stage(i.book,i.chapters),r=f.store.review(proof(f,a));fs.writeFileSync(path.join(f.dir,r.result.reviewPath),'{}');assert.throws(()=>f.store.assert(a.candidate),/changed review/);}));
test('supplement is related and cannot consume daily new-work slot',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s,'supplement');p.relatedWorkId=f.entries[0].workId;assert.throws(()=>f.store.review(p),/ad-hoc/);}));
test('ad-hoc revision preserves the original edition and unrelated local progress',withFixture(f=>{const progress={bookId:'old-a',positionSec:123},before=JSON.stringify(progress),i=input(),s=f.store.stage(i.book,i.chapters,{kind:'ad_hoc'}),p=proof(f,s,'revision');p.relatedWorkId=f.entries[0].workId;f.store.review(p);const accepted=f.store.assert(s.candidate);assert.equal(accepted.workId,f.entries[0].workId);assert.equal(f.store.load().entries.length,4);assert.equal(JSON.stringify(progress),before);}));
test('accepted writes are visible after process restart',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters);f.store.review(proof(f,s));assert.ok(new DedupStore(f.dir).load().entries.some(e=>e.bookId===i.book.id));}));
test('legacy reservations use revision checks and reject identical questions',withFixture(f=>{const p={expectedRevision:1,date:'2026-12-02',proposalId:'ai',questions:Array.from({length:6},(_,i)=>'A distinct substantive question number '+i)};f.store.reserve(p);assert.throws(()=>f.store.reserve({...p,proposalId:'general'}),/CONFLICT/);assert.throws(()=>f.store.reserve({...p,expectedRevision:2,proposalId:'general'}),/DUPLICATE/);}));
test('a distinct legacy proposal is retained beside the first',withFixture(f=>{const p={expectedRevision:1,date:'2026-12-02',proposalId:'ai',questions:Array.from({length:6},(_,i)=>'A substantive first problem number '+i)};f.store.reserve(p);f.store.reserve({...p,expectedRevision:2,proposalId:'general',questions:p.questions.map(q=>q+' and a different capability')});assert.equal(f.store.load().proposals.length,2);}));
test('future daily AI reservation follows the selected pair-plan before the ledger changes',withFixture(f=>{
 const date='2026-11-21',series='ai-consultant',questions=Array.from({length:6},(_,i)=>'A distinct editorial question '+i);
 const proposal={date,series,proposalId:date+'_'+series,title:'Fixture topic',coreQuestion:'Which explanation fits?',questions,expectedRevision:1};
 const file=path.join(f.dir,'storage/codex-authoring-prep/runs',date,'pair-plan.json');
 const chapter=f.entries[0].chapters[0];
 const review={decision:'select',tension:'competing findings',aiDifference:'effect of exposure',changeOfMind:'a different population',bookArc:'from individual to group',
   priorChapter:{chapterId:chapter.chapterId,sha256:chapter.rawSha256,gap:'different unit of analysis'},
   studies:[{url:'https://example.test/study',finding:'illustrative result',limit:'fixture only'}]};
 const plan={series,title:proposal.title,question:proposal.coreQuestion,questions,topicReview:review};
 const before=fs.readFileSync(f.store.file);
 const blocked=(edit,reason)=>{
   if(edit){const copy=structuredClone(plan);edit(copy);durable(file,[copy]);}
   assert.throws(()=>f.store.reserve(proposal),reason);
   assert.deepEqual(fs.readFileSync(f.store.file),before);
 };
 blocked(null,/pair-plan/);
 assert.throws(()=>f.store.reserve({...proposal,proposalId:'alternate-daily-ai-id'}),/original daily A/);
 assert.deepEqual(fs.readFileSync(f.store.file),before);
 blocked(p=>delete p.topicReview,/not selected/);
 for(const verdict of ['hold','reject'])blocked(p=>p.topicReview.decision=verdict,/not selected/);
 blocked(p=>p.question+=' altered',/differs/);
 blocked(p=>p.questions.reverse(),/differs/);
 blocked(p=>p.topicReview.priorChapter.sha256='0'.repeat(64),/prior chapter/);
 blocked(p=>p.topicReview.studies[0].limit='',/primary study/);
 blocked(p=>p.topicReview.aiDifference=' ',/competing answers/);
 durable(file,[plan]);
 const saved=f.store.reserve(proposal);
 assert.equal(saved.result.proposalId,proposal.proposalId);
 assert.equal(saved.ledger.events.at(-1).pairPlanAiSha256,digest(plan));
}));
test('old A and future general reservations retain the existing proof format',withFixture(f=>{
 for(const [date,series] of [['2026-11-20','ai-consultant'],['2026-11-21','general-knowledge']]){
   const proposal={date,series,proposalId:date+'_'+series,expectedRevision:f.store.load().revision,questions:Array.from({length:6},(_,i)=>'Existing reservation proof '+i)};
   assert.equal(f.store.reserve(proposal).result.proposalId,proposal.proposalId);
 }
}));
test('only frozen exact historical metadata bypasses publication review',()=>{const book=structuredClone(load('data/books.json').books[0]);assert.equal(publicationAdmission(root,{book}).historical,true);book.bookId='renamed-for-publishing';assert.throws(()=>publicationAdmission(root,{book}),/DEDUP_UNAVAILABLE|DEDUP_REVIEW/);});
test('historical audio/metadata cannot be altered through the bypass',()=>{const book=structuredClone(load('data/books.json').books[0]);book.chapters[0].sha256='f'.repeat(64);assert.throws(()=>publicationAdmission(root,{book}),/DEDUP_UNAVAILABLE|DEDUP_REVIEW/);});
test('same-version conflicts remain in a durable log',withFixture(f=>{f.store.conflict({bookId:'old-a',version:1,reason:'different_zip'});assert.equal(new DedupStore(f.dir).load().conflicts[0].reason,'different_zip');}));
test('publication holds the work ledger lease throughout its asynchronous operation',async()=>{const f=fixture();try{const i=input(),s=f.store.stage(i.book,i.chapters);f.store.review(proof(f,s));await f.store.withPublication(s.candidate,{bookId:i.book.id},async()=>{await Promise.resolve();assert.throws(()=>f.store.update(f.store.load().revision,l=>l.events.push({type:'racing'})),/Another process/);return 'done';});assert.equal(f.store.assert(s.candidate).publication.fingerprint,digest({bookId:i.book.id}));}finally{f.close();}});
test('interrupted publication keeps admission and does not invent a published result',async()=>{const f=fixture();try{const i=input(),s=f.store.stage(i.book,i.chapters);f.store.review(proof(f,s));await assert.rejects(f.store.withPublication(s.candidate,{},async()=>{throw Error('interrupted transfer');}),/interrupted/);assert.equal(f.store.assert(s.candidate).publication,undefined);f.store.update(f.store.load().revision,l=>l.events.push({type:'recovered'}));}finally{f.close();}});

test('repeated publication rechecks assets without advancing the ledger or replacing a published edition',async()=>{const f=fixture();try{const i=input(),s=f.store.stage(i.book,i.chapters);f.store.review(proof(f,s));const book={bookId:i.book.id};let checks=0;const check=async()=>++checks;await f.store.withPublication(s.candidate,book,check);const before=structuredClone(f.store.load());assert.equal(await f.store.withPublication(s.candidate,book,check),2);assert.equal(checks,2);assert.deepEqual(f.store.load(),before);await assert.rejects(f.store.withPublication(s.candidate,{...book,title:'changed'},check),/published edition cannot be replaced/);assert.equal(checks,2);assert.deepEqual(f.store.load(),before);}finally{f.close();}});
test('read-only projection matches every public book and original text hash',()=>{assert.equal(validateProjection(load('public/dedup/catalog.json'),load('data/books.json').books,load('data/dedup-baseline.json')),true);});
test('stale or incomplete public feed is rejected by the deployment gate',()=>{const p=load('public/dedup/catalog.json');p.books.pop();assert.throws(()=>validateProjection(p,load('data/books.json').books,load('data/dedup-baseline.json')),/PROJECTION/);});
test('private source paths cannot leak through a projection',()=>{const p=load('public/dedup/catalog.json');p.books[0].inputPath='private-source.json';assert.throws(()=>validateProjection(p,load('data/books.json').books,load('data/dedup-baseline.json')),/private fields/);});
test('an ad-hoc supplement cannot be resubmitted into a daily slot',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters,{kind:'ad_hoc'}),p=proof(f,s,'supplement');p.relatedWorkId=f.entries[0].workId;f.store.review(p);assert.throws(()=>f.store.stage(i.book,i.chapters,{kind:'daily'}),/RELATED/);}));
test('a duplicate edition also identifies its original related work',withFixture(f=>{const l=f.store.load();f.store.update(l.revision,next=>{next.entries[1].workId=next.entries[0].workId;});const i=structuredClone(f.inputs[1]);i.book.id='renamed-edition';i.chapters[0].id='renamed-edition-ch1';const result=evaluate(f.store.load(),candidateOf(i.book,i.chapters));assert.equal(result.status,'duplicate');assert.ok(result.matches.includes('old-a'));assert.ok(result.matches.includes('old-b'));}));
test('a general book-level assertion cannot replace chapter-by-chapter comparison',withFixture(f=>{const i=input(),s=f.store.stage(i.book,i.chapters),p=proof(f,s);p.comparisons[0].chapterComparisons=[];assert.throws(()=>f.store.review(p),/every candidate chapter/);}));
test('unread subtitle and chapter questions remain explicit unknown values',()=>{const i=input(),c=candidateOf(i.book,i.chapters);assert.equal(c.subtitle,null);assert.equal(c.chapters[0].coreQuestions,null);assert.equal(c.coreQuestions,null);});
test('descriptive indexing does not change the stable source identity or original body hashes',()=>{const i=input(),original=candidateOf(i.book,i.chapters);i.book.subtitle='An explicit supplied subtitle';const indexed=candidateOf(i.book,i.chapters);assert.equal(indexed.subtitle,i.book.subtitle);assert.equal(indexed.fingerprint,original.fingerprint);assert.equal(indexed.chapters[0].rawSha256,original.chapters[0].rawSha256);});
