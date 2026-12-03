import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {sha, loadWebReview, loadFacts} from './audio-facts.mjs';
import {canonicalSource, resolveChapterSource, assertProviderActionAllowed} from './chapter-source-versions.mjs';
import {inside} from './local-paths.mjs';

export const provider = 'gemini-3.8-flash-tts';
export const firstDailyDate = '2026-12-03';

export function dialogueChapter(bookId, chapterId, title, markdown, language='zh-Hans') {
  const lines = markdown.split(/\r?\n/);
  const turns = [];
  let inReferences = false;
  for (const line of lines) {
    if (/^## (?:本章实际查阅来源|参考来源|参考资料|本章實際查閱來源|參考來源|參考資料|References)\s*$/i.test(line)) {
      inReferences = true;
      continue;
    }
    if (!line.trim() || /^#{1,6} /.test(line)) continue;
    const match = /^\s*(?:\*\*(老师|解释者|学习者|老師|解釋者|學習者)\*\*[\s：:]+|(老师|解释者|学习者|老師|解釋者|學習者)[：:]\s*)(.+?)\s*$/u.exec(line);
    if (inReferences) {
      assert.ok(!match, 'Dialogue after references would be lost');
      continue;
    }
    assert.ok(match, 'Each body paragraph must be a named speaker turn');
    const speaker = ['學習者','学习者'].includes(match[1] || match[2]) ? 'learner' : 'teacher';
    const text = match[3].trim();
    assert.ok(text && !/https?:\/\/|\[(?:S|R)\d+\]/.test(text), 'Keep documentary citations after the spoken body');
    if(language==='zh-Hans') assert.ok(!/[這還嗎們學習這裡認識應該問體數點種議實]/u.test(text), 'Simplified Chinese spoken text required');
    turns.push({turnId: chapterId+'_t'+String(turns.length+1).padStart(3,'0'),chapterId,speaker,text});
  }
  assert.ok(new Set(turns.map(t=>t.speaker)).size===2,'Both teacher and learner must speak');
  return {bookId,chapterId,title,language,turns};
}

export function checkTeachingReview(dialogue, review) {
  // Semantic judgements are made in editorial review. Bind each judgement to a verbatim line.
  for (const field of ['question','reasoning','correction','transfer']) {
    const example=review.dialogue?.[field];
    const turn=dialogue.turns.find(t=>t.turnId===example?.turnId);
    assert.ok(turn?.speaker==='learner' && example.quote?.trim() && turn.text.includes(example.quote)
      && example.judgment?.trim(), 'Missing learner evidence for '+field);
  }
}

export function chapterPlan(workspace,ch,state) {
  canonicalSource(workspace,ch,state);
  assertProviderActionAllowed(workspace,ch.id);
  const ctx=resolveChapterSource(workspace,ch,state);
  const dialogue=dialogueChapter(ch.book_id,ch.id,ch.title,ctx.chapter.markdown);
  const facts=loadFacts(workspace,ch,state),web=loadWebReview(workspace,ch,state);
  return {provider,chapterId:ch.id,sourceVersionBinding:ctx.binding,
    constraintsSha256:facts.digest,webReviewSha256:web.digest,dialogue};
}

export function isGeminiChapter(ch,state) {
  return ch.audioProvider===provider || state?.audioProvider===provider;
}

export function audioJob(workspace,book) {
  assert.match(book.id,/^[\w-]+$/);
  assert.ok(Number.isSafeInteger(book.version) && book.version>0);
  return inside(workspace,path.join('storage/github-publishing/gemini-jobs',book.id,'v'+book.version,'zh-Hans'));
}

export function stageDialogue(workspace,ch,state) {
  const data=chapterPlan(workspace,ch,state);
  const file=inside(workspace,path.join(path.dirname(state.sourcePath),'dialogue-'+sha(JSON.stringify(data)).slice(0,16)+'.json'));
  const bytes=Buffer.from(JSON.stringify(data.dialogue,null,2)+'\n');
  if(fs.existsSync(file)) assert.equal(sha(fs.readFileSync(file)),sha(bytes));
  else fs.writeFileSync(file,bytes,{flag:'wx'});
  return {...data,dialogue:undefined,path:path.relative(workspace,file),sha256:sha(bytes)};
}


export function bookHold(workspace,book) {
  const file=path.join(audioJob(workspace,book),'topic-hold.json');
  if(!fs.existsSync(file))return null;
  const hold=JSON.parse(fs.readFileSync(file));
  assert.equal(hold.bookId,book.id);assert.equal(hold.status,'topic_review_pending');
  return hold;
}
