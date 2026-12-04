// Direct publisher preflight: the manifest cannot self-certify corrected source text.
import fs from 'node:fs';import path from 'node:path';
import {inside} from './local-paths.mjs';import {resolveChapterSource,canonicalSource,assertProviderActionAllowed,activeVersions} from './chapter-source-versions.mjs';
import {loadWebReview,requirePreverifiedArtifact,sha} from './audio-facts.mjs';
import {isGeminiChapter,firstDailyDate} from './dialogue.mjs';
import {verifyGemini} from './gemini-proof.mjs';
export function requiresDialogueSources(bookId){
 return /^\d{4}-\d{2}-\d{2}_(?:ai-consultant|general-knowledge)$/.test(bookId)&&bookId.slice(0,10)>=firstDailyDate;
}
export function assertPublicationSourceReference(context,ref){
 const expectedPath=context.manifest?context.manifestPath:null,expectedSha=context.manifest?context.manifestSha256:null;
 if(!ref||ref.manifestPath!==expectedPath||ref.manifestSha256!==expectedSha)throw Error('Publication source version reference changed');
}
export function validatePublicationSources(site,input){
 const workspace=fs.realpathSync(input.dedupWorkspace||site);inside(workspace,site);
 const active=activeVersions(workspace);if(!input.sourceVersions){
 if(requiresDialogueSources(input.book.bookId))throw Error('Daily book requires a verified dialogue source map');
 const liveFile=inside(workspace,'storage/github-publishing/source-catalog.json');
 if(fs.existsSync(liveFile)&&JSON.parse(fs.readFileSync(liveFile)).tables.chapters.some(c=>c.book_id===input.book.bookId&&isGeminiChapter(c)))throw Error('Gemini source map required');
 if(input.book.chapters.some(c=>active.chapters[c.chapterId]))throw Error('Publication working source manifest map required');return null;}
 const catalog=JSON.parse(fs.readFileSync(inside(workspace,input.sourceCatalog||'storage/github-publishing/source-catalog.json'))).tables;
 const expected=catalog.chapters.filter(c=>c.book_id===input.book.bookId),versions=input.sourceVersions;if(!expected.length||Object.keys(versions).length!==expected.length||expected.some(c=>!versions[c.id]))throw Error('Publication source version map incomplete');
 const verified=new Map();for(const ch of expected){
  assertProviderActionAllowed(workspace,ch.id);const state=JSON.parse(fs.readFileSync(inside(workspace,path.join(input.sourceStateRoot||'storage/github-publishing/notebooklm',ch.id,ch.content_hash.slice(0,16),'state.json'))));
  const context=resolveChapterSource(workspace,ch,state),ref=versions[ch.id],pub=input.book.chapters.find(c=>c.chapterId===ch.id),asset=catalog.audio_assets.find(a=>a.chapter_id===ch.id&&a.content_hash===ch.content_hash);
  assertPublicationSourceReference(context,ref);if(!context.manifest)canonicalSource(workspace,ch,state);
  if(pub?.textSha256!==sha(context.chapter.markdown)||state.status!=='playable'||state.audioSha256!==pub.sha256||!asset||JSON.stringify(asset.sourceVersionBinding)!==JSON.stringify(context.binding)||JSON.stringify(state.sourceVersionBinding)!==JSON.stringify(context.binding))throw Error('Publication source/audio binding changed');
  if(isGeminiChapter(ch,state)){
    const check=verifyGemini(workspace,ch,state,catalog.books.find(b=>b.id===ch.book_id));
    if(check.hash!==pub.sha256||check.assemblySha256!==state.gemini?.assemblySha256)throw Error('Gemini publication source changed');
    verified.set(ch.id,{textSha256:sha(context.chapter.markdown),...check});continue;
  }
  loadWebReview(workspace,ch,state);const proof=JSON.parse(fs.readFileSync(inside(workspace,'storage/github-publishing/evidence/'+ch.id+'-source.json')));requirePreverifiedArtifact(workspace,ch,state,proof);
  verified.set(ch.id,{textSha256:sha(context.chapter.markdown),manifestSha256:context.manifestSha256,sourceVersionBinding:context.binding,originalPromptSha256:sha(ch.prompt),submittedPromptSha256:state.settingsVerified.submittedPromptSha256,artifactId:state.artifactId,audioSha256:state.audioSha256});
 }return verified;
}
