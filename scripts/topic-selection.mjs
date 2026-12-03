import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {inside} from './local-paths.mjs';

export const firstReaderReviewDate = '2026-12-03';
const seriesNames = ['ai-consultant', 'general-knowledge'];
const dailyId = /^(\d{4}-\d{2}-\d{2})_(ai-consultant|general-knowledge)$/;
const written = value => typeof value === 'string' && Boolean(value.trim());
const key = value => value.normalize('NFKC').replace(/[\s\p{P}]+/gu, '').toLowerCase();

function requireTopic(ok, reason) {
  if (!ok) throw Error('TOPIC_REVIEW: ' + reason);
}

// A canonical daily ID keeps its scope even when a caller supplies an ad-hoc flag or another date.
export function needsReaderSelection(id, date, series, kind = 'daily') {
  const original = dailyId.exec(id);
  const newCanonical = original && original[1] >= firstReaderReviewDate;
  if (!newCanonical && !(kind === 'daily' && date >= firstReaderReviewDate && seriesNames.includes(series))) return false;
  requireTopic(original && id === date + '_' + series && kind === 'daily', 'use the original daily date, series and identity');
  return true;
}

export function readTopicPlan(workspace, date, series) {
  const file = inside(workspace, 'storage/codex-authoring-prep/runs/' + date + '/pair-plan.json');
  requireTopic(fs.existsSync(file), 'reader selection is missing from the daily pair-plan');
  const pair = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = Array.isArray(pair) ? pair.filter(row => row?.series === series) : [];
  requireTopic(rows.length === 1, 'one selected plan per series required');
  return rows[0];
}

function checkReader(reader) {
  const parts = [reader?.knownBefore, reader?.gain, reader?.example, reader?.explanation];
  requireTopic(parts.every(written), 'record prior knowledge, learning gain, a distinguishing situation and its explanation');
  requireTopic(new Set(parts.map(key)).size === parts.length, 'the stated gain and example must add to prior knowledge');
}

// Use the same snapshot and literal search for the read-only CLI and the reservation.
export function topicCoverage(ledger, terms) {
  requireTopic(Array.isArray(terms) && terms.length >= 2, 'search the subject and a mechanism or synonym');
  const words = new Set();
  for (const term of terms) {
    requireTopic(written(term?.hans) && written(term?.hant), 'include the simplified and traditional search terms');
    const variants = [key(term.hans),key(term.hant)];
    requireTopic(variants.every(word=>word.length >= 2 && !words.has(word)), 'use distinct meaningful terms');
    variants.forEach(word=>words.add(word));
  }
  const books = ledger.entries.map(book=>({
    bookId:book.bookId,version:book.version,title:book.title,subtitle:book.subtitle,description:book.description,
    scope:book.scope,questions:book.coreQuestions,chapters:book.chapters.map(ch=>[ch.title,ch.coreQuestions])
  }));
  const matches = books.filter(({bookId,version,...contents})=>
    [...words].some(word=>key(JSON.stringify(contents)).includes(word))).map(({bookId,version})=>({bookId,version}));
  return {scope:'both_series_catalog_and_chapter_questions',revision:ledger.revision,editions:books.length,
    catalogSha256:createHash('sha256').update(JSON.stringify(books)).digest('hex'),terms,matches};
}

export function checkReaderPlan(plan, proposal, ledger, readChapter) {
  requireTopic(plan.topicReview?.decision === 'select', 'return the topic to selection');
  requireTopic(written(plan.title) && written(plan.question) && plan.title === proposal.title &&
    plan.question === proposal.coreQuestion && JSON.stringify(plan.questions) === JSON.stringify(proposal.questions),
    'title or learning questions differ from the proposal');
  const review = plan.topicReview;
  if (plan.series === 'ai-consultant') {
    const focus = review.professionalFocus;
    requireTopic(Array.isArray(focus?.tracks) && focus.tracks.length > 0 &&
      focus.tracks.every(track => ['architecture', 'consulting'].includes(track)) &&
      written(focus.capability) && written(focus.recentGap),
      'identify the architecture or consulting capability and explain its place in recent coverage');
  } else {
    requireTopic(written(review.breadth?.field) && written(review.breadth?.whyBook),
      'identify the field and explain why this phenomenon deserves a book');
  }
  checkReader(review.reader);
  requireTopic(written(review.titleMeaning) && key(review.titleMeaning) !== key(plan.title),
    'record what a reader can tell from the title alone');
  requireTopic(written(plan.summary) && plan.summary.includes(review.reader.gain), 'catalog summary must state the selected learning gain');
  requireTopic(Array.isArray(review.otherTopics) && review.otherTopics.length > 0, 'compare another candidate from this series');
  const titles = new Set([key(plan.title)]);
  for (const other of review.otherTopics) {
    requireTopic(written(other?.topic) && written(other.question) && written(other.reason) &&
      !titles.has(key(other.topic)), 'explain priority against a distinct candidate');
    titles.add(key(other.topic));
    checkReader(other.reader);
  }
  if (plan.series === 'general-knowledge' && review.catalogGap) {
    const gap = review.catalogGap, recorded = gap.search;
    requireTopic(written(gap.reason) && !review.priorChapter, 'explain the B catalog gap or compare a prior chapter');
    const actual = topicCoverage(ledger, recorded?.terms);
    const topicText = key([plan.title,plan.question,review.reader.gain,...plan.questions,review.breadth.field].join(' '));
    const field=key(review.breadth.field);
    requireTopic(actual.terms.some(term=>[term.hans,term.hant].some(word=>field.includes(key(word)))),
      'include the broader field as well as the specific mechanism in the library search');
    requireTopic(actual.terms.every(term=>[term.hans,term.hant].some(word=>topicText.includes(key(word)))),
      'search terms must describe the selected field or mechanism');
    requireTopic(actual.scope === recorded.scope && actual.catalogSha256 === recorded.catalogSha256 &&
      actual.revision === recorded.revision && actual.editions === recorded.editions &&
      actual.matches.length === 0 && Array.isArray(recorded.matches) && recorded.matches.length === 0,
      'the live library search is stale or found related chapters; compare the actual material');
    return;
  }
  const prior = review.priorChapter;
  const entry = ledger.entries.find(book => book.chapters.some(ch =>
    ch.chapterId === prior?.chapterId && ch.rawSha256 === prior.sha256));
  requireTopic(entry && written(prior.gap) && written(prior.quote) &&
    readChapter(entry, prior.chapterId).includes(prior.quote), 'compare the gain with an actual passage from the prior chapter');
}
