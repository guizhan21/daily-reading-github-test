import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {inside} from './local-paths.mjs';
import {sha} from './audio-facts.mjs';
import {audioJob,chapterPlan,provider} from './dialogue.mjs';

const read=file=>JSON.parse(fs.readFileSync(file));
const voices={teacher:'Charon',learner:'Leda'};

function pcm(wav) {
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.readUInt32LE(4)+8,wav.length);
  assert.equal(wav.toString('ascii',8,12),'WAVE');
  let samples,format=false;
  for(let pos=12;pos<wav.length;) {
    const kind=wav.toString('ascii',pos,pos+4),size=wav.readUInt32LE(pos+4);
    const start=pos+8;
    pos=start+size+size%2;
    assert.ok(pos<=wav.length);
    if(kind==='fmt ') {
      assert.ok(!format && size>=16);
      assert.deepEqual([wav.readUInt16LE(start),wav.readUInt16LE(start+2),wav.readUInt32LE(start+4),wav.readUInt16LE(start+14)],[1,1,24000,16]);
      format=true;
    }
    if(kind==='data') {assert.ok(format && !samples && size>0 && size%2===0);samples=wav.subarray(start,start+size);}
  }
  assert.ok(samples);
  return samples;
}

export function verifyAssembly(workspace,job,dialogue,{allowPending=false}={}) {
  const at=(...parts)=>inside(workspace,path.join(job,...parts));
  assert.match(dialogue.chapterId,/^[\w-]+$/);
  const originalPlan=fs.readFileSync(at('plan.json')),plan=JSON.parse(originalPlan);
  assert.equal(plan.model,provider);
  const allTurns=new Map();
  let found=0;
  for(const c of plan.chapters) {
    assert.equal(c.bookId,dialogue.bookId);
    assert.match(c.sha256,/^[a-f0-9]{64}$/);
    const bytes=fs.readFileSync(at('sources',c.sha256+'.json'));
    assert.equal(sha(bytes),c.sha256);
    const manuscript=JSON.parse(bytes);
    assert.equal(manuscript.chapterId,c.chapterId);
    if(c.chapterId===dialogue.chapterId){assert.deepEqual(manuscript.turns,dialogue.turns);found++;}
    for(const t of manuscript.turns){assert.ok(!allTurns.has(t.turnId));allTurns.set(t.turnId,t);}
  }
  assert.equal(found,1);
  const versions=[{batches:plan.batches}];
  const owner=new Map(plan.batches.flatMap(b=>b.turnIds.map(id=>[id,b.batch])));
  let directory=at('chapters',dialogue.chapterId);
  const evidenceDirs=new Map(plan.batches.map(b=>[b.batch,directory]));
  const checks=new Map();
  for(let n=1;;n++){
    const prefix=at('repairs','r'+n),p=path.join(prefix,'plan.json');
    if(!fs.existsSync(p))break;
    const correction=read(p);
    assert.equal(correction.round,n);assert.equal(correction.originalPlanSha256,sha(originalPlan));
    const issues=correction.issues.filter(i=>allTurns.get(i.turnId)?.chapterId===dialogue.chapterId);
    if(!issues.length)continue;
    const dest=path.join(prefix,'chapters',dialogue.chapterId);
    assert.ok(fs.existsSync(path.join(dest,'assembly.json')),'Correction in progress: '+dialogue.chapterId);
    const prior=read(path.join(directory,'assembly.json'));
    for(const i of issues){
      const previous=prior.turns.find(t=>t.turnId===i.turnId);
      assert.equal(i.previousPcmSha256,previous.pcmSha256);
      assert.ok(allTurns.get(i.turnId).text.includes(i.keyText));
      assert.equal(sha(fs.readFileSync(at(i.evidence))),i.evidenceSha256);
      checks.set(i.turnId,i);
    }
    assert.deepEqual(correction.batches.flatMap(b=>b.turnIds).sort(),correction.issues.map(i=>i.turnId).sort());
    directory=dest;
    versions.push(correction);
    for(const b of correction.batches){
      evidenceDirs.set(b.batch,directory);
      for(const id of b.turnIds)owner.set(id,b.batch);
    }
  }
  const report=read(path.join(directory,'assembly.json'));
  assert.equal(report.planSha256,sha(originalPlan));
  assert.equal(report.model,provider);
  assert.equal(report.chapterId,dialogue.chapterId);
  assert.equal(report.bookId,dialogue.bookId);
  assert.deepEqual(report.turns.map(t=>t.turnId),dialogue.turns.map(t=>t.turnId));
  const wav=fs.readFileSync(path.join(directory,'assembled.wav'));
  assert.equal(sha(wav),report.wavSha256);
  const assembled=pcm(wav);
  const seen=new Set(),ids=new Set(),digests=[],reviewTurns=[],secondPass=[];
  for(const batch of versions.flatMap(v=>v.batches)) {
    assert.match(batch.batch,/^(teacher|learner)-[a-f0-9]{16}$/);
    const selected=batch.turnIds.filter(id=>allTurns.get(id)?.chapterId===dialogue.chapterId && owner.get(id)===batch.batch);
    if(!selected.length)continue;
    const file=name=>at(batch.batch,name);
    const body=fs.readFileSync(file('request.json')),request=JSON.parse(body);
    assert.equal(sha(body),batch.requestSha256);
    assert.equal(read(file('intent.json')).requestSha256,sha(body));
    assert.equal(request.model,provider);
    assert.equal(request.generation_config.speech_config[0].voice,voices[batch.speaker]);
    const parts=request.input[0].content;
    assert.ok(parts.every(p=>p.type==='text' && p.annotations?.some(a=>a.type==='speech_metadata'&&a.style?.trim())));
    assert.equal(parts.map(p=>p.text).join('\n\n'),batch.turnIds.map(id=>{
      const t=allTurns.get(id);assert.equal(t.speaker,batch.speaker);return t.text;
    }).join('\n\n'));
    const response=fs.readFileSync(file('response.json')),http=read(file('http.json')),r=read(file('receipt.json'));
    assert.equal(http.status,200);assert.equal(http.requestSha256,sha(body));
    assert.equal(http.sha256,sha(response));assert.equal(r.responseSha256,http.sha256);
    const res=JSON.parse(response);
    assert.equal(res.status,'completed');assert.ok(res.id && res.id===r.interactionId && !ids.has(res.id));
    ids.add(res.id);
    const blocks=res.steps.filter(s=>s.type==='model_output').flatMap(s=>s.content.filter(c=>c.type==='audio'));
    assert.equal(blocks.length,1);assert.equal(blocks[0].mime_type,'audio/wav');
    const raw=fs.readFileSync(file('original.wav'));
    assert.ok(Buffer.from(blocks[0].data,'base64').equals(raw));assert.equal(sha(raw),r.wavSha256);
    const samples=pcm(raw);
    const alignment=read(file('alignment.json')),asr=fs.readFileSync(file('words.json'));
    assert.equal(alignment.wavSha256,r.wavSha256);assert.equal(alignment.asrSha256,sha(asr));
    assert.equal(JSON.parse(asr).wavSha256,r.wavSha256);
    assert.deepEqual(alignment.turns.map(t=>t.turnId),batch.turnIds);
    let end=0;
    for(const t of alignment.turns) {
      assert.ok(t.startFrame===end && Number.isSafeInteger(t.endFrame) && t.endFrame>t.startFrame);
      end=t.endFrame;
      if(!selected.includes(t.turnId))continue;
      assert.ok(!seen.has(t.turnId));seen.add(t.turnId);
      const s=report.turns.find(s=>s.turnId===t.turnId);
      for(const key of ['startFrame','endFrame','textCheck','boundaryVerified'])assert.deepEqual(s[key],t[key]);
      assert.equal(s.batch,batch.batch);assert.equal(s.speaker,batch.speaker);assert.equal(s.interactionId,res.id);
      assert.equal(s.textSha256,sha(allTurns.get(t.turnId).text));
      const issueFile=at('quality',t.turnId+'-'+s.pcmSha256.slice(0,12)+'.json');
      const needsTermAudit=plan.language==='zh-Hans' && /[0-9一二两兩三四五六七八九十百千万萬亿億零点點半分母倍比例不没无無非未仅僅除]/u.test(allTurns.get(t.turnId).text);
      if(needsTermAudit && !fs.existsSync(issueFile))reviewTurns.push(t.turnId);
      if(fs.existsSync(issueFile)){
        const audit=read(issueFile);
        assert.equal(audit.pcmSha256,s.pcmSha256);assert.equal(audit.expected,allTurns.get(t.turnId).text);
        if(audit.commonDisagreements?.length){
          const disposition=at('quality','decisions',t.turnId+'-'+s.pcmSha256.slice(0,12)+'.json');
          if(fs.existsSync(disposition)){
            const d=read(disposition);
            assert.equal(d.turnId,t.turnId);assert.equal(d.auditSha256,sha(fs.readFileSync(issueFile)));
            assert.equal(d.reason,'non_numeric_filler');assert.ok(d.explanation && d.evidenceSha256);
            assert.equal(d.evidenceSha256,sha(fs.readFileSync(at('quality',t.turnId+'-large.json'))));
          }else reviewTurns.push(t.turnId);
        }
      }
      const part=samples.subarray(2*s.startFrame,2*s.endFrame);
      assert.equal(sha(part),s.pcmSha256);
      assert.ok(part.equals(assembled.subarray(s.chapterStartFrame*2,s.chapterStartFrame*2+part.length)));
      const issue=checks.get(t.turnId);
      if(t.textCheck!=='matched'||!t.boundaryVerified||issue){
        const proofDir=evidenceDirs.get(batch.batch);
        assert.match(t.turnId,/^[\w-]+$/);
        const second=inside(workspace,path.join(proofDir,'second-pass',t.turnId+'.json'));
        let resolved=false;
        if(fs.existsSync(second)){
          const q=read(second);
          assert.equal(q.pcmSha256,s.pcmSha256);assert.equal(q.textSha256,s.textSha256);
          assert.equal(q.startFrame,s.startFrame);assert.equal(q.endFrame,s.endFrame);assert.equal(q.turnId,t.turnId);
          assert.equal(q.method,'independent-full-clip-ASR');assert.equal(q.observed,q.words.map(w=>w.word).join(''));
          resolved=q.decision==='matched' && q.edges===true && q.coverage>=0.94 && q.maxGap<=2;
          const scoreFile=inside(workspace,path.join(proofDir,'percent-normalization',t.turnId+'.json'));
          if(!resolved && fs.existsSync(scoreFile)){
            const score=read(scoreFile);
            assert.equal(score.turnId,t.turnId);assert.equal(score.asrEvidenceSha256,sha(fs.readFileSync(second)));
            resolved=score.decision==='matched' && score.edges===true && score.coverage>=0.94 && score.maxGap<=2;
          }
          let recognitionFile=second;
          const mandarin=inside(workspace,path.join(proofDir,'mandarin-asr',t.turnId+'.json'));
          if(!resolved && fs.existsSync(mandarin)){
            const m=read(mandarin);
            assert.equal(m.secondPassSha256,sha(fs.readFileSync(second)));
            for(const key of ['turnId','startFrame','endFrame','textSha256','pcmSha256'])assert.equal(m[key],s[key]);
            assert.equal(m.method,'independent-full-clip-Mandarin-ASR');
            assert.match(m.modelSha256,/^[a-f0-9]{64}$/);
            resolved=m.decision==='matched' && m.coverage===1 && m.maxGap===0 && m.edges;
            if(resolved)recognitionFile=mandarin;
          }
          if(issue){
            const lexical=text=>text.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'');
            const givesPhrase=text=>lexical(text).includes(lexical(issue.keyText)) &&
              !(!allTurns.get(t.turnId).text.includes('百分之'+issue.keyText) && lexical(text).includes('百分之'+lexical(issue.keyText)));
            resolved=resolved && givesPhrase(q.observed);
            const adjudication=path.join(proofDir,'repair-phrase',t.turnId+'.json');
            if(!resolved && fs.existsSync(adjudication)){
              const a=read(adjudication);
              assert.equal(a.pcmSha256,s.pcmSha256);assert.equal(a.keyText,issue.keyText);assert.equal(a.raw,q.observed);
              assert.equal(a.priorSha256,sha(fs.readFileSync(second)));
              assert.equal(a.sourceTextSha256,s.textSha256);
              resolved=a.edges && a.coverage>=0.94 && a.maxGap<=2 && a.decision==='matched' &&
                givesPhrase(a.observed);
              if(resolved)recognitionFile=adjudication;
            }
          }
          if(resolved)secondPass.push({turnId:t.turnId,evidenceSha256:sha(fs.readFileSync(recognitionFile))});
        }
        if(!resolved)reviewTurns.push(t.turnId);
      }
    }
    assert.equal(2*end,samples.length);
    digests.push({interactionId:res.id,requestSha256:sha(body),responseSha256:http.sha256,wavSha256:r.wavSha256});
  }
  assert.equal(seen.size,dialogue.turns.length);
  let end=0;
  for(const s of report.turns){assert.equal(s.chapterStartFrame,end);end+=s.endFrame-s.startFrame;}
  assert.equal(end*2,assembled.length);
  const file=path.join(directory,'chapter.m4a'),audio=fs.readFileSync(file);
  assert.equal(report.sha256,sha(audio));assert.equal(report.bytes,audio.length);
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_name,codec_type','-of','json',file]));
  assert.equal(probe.streams.length,1);assert.equal(probe.streams[0].codec_name,'aac');
  const duration=Number(probe.format.duration);assert.ok(Math.abs(duration-end/24000)<0.06);
  execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',file,'-map','0:a:0','-f','null','-'],{windowsHide:true});
  const packetHash=(source,codec)=>execFileSync('ffmpeg',['-nostdin','-v','error','-i',source,'-map','0:a:0',...codec,'-f','hash','-hash','sha256','-'],{encoding:'utf8',windowsHide:true}).trim();
  assert.equal(packetHash(file,['-c:a','copy']),packetHash(path.join(directory,'assembled.wav'),['-c:a','aac','-b:a','96k']),'AAC does not encode the verified PCM');
  if(!allowPending)assert.equal(reviewTurns.length,0,'Unresolved content or boundary evidence: '+reviewTurns.join(','));
  return {provider,chapterId:dialogue.chapterId,path:path.relative(workspace,file),hash:sha(audio),bytes:audio.length,
    duration,turns:seen.size,interactions:digests,reviewTurns:[...new Set(reviewTurns)],secondPass,assemblySha256:sha(fs.readFileSync(path.join(directory,'assembly.json')))};
}

export function verifyGemini(workspace,ch,state,book,job=audioJob(workspace,book)) {
  const plan=chapterPlan(workspace,ch,state);
  const media=verifyAssembly(workspace,job,plan.dialogue);
  return {...media,sourceVersionBinding:plan.sourceVersionBinding,webReviewSha256:plan.webReviewSha256,
    constraintsSha256:plan.constraintsSha256};
}

