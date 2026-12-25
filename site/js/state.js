// Everything the learner has done, kept on this device only.
const KEY = 'pyai.v1';
const blank = () => ({ units: {}, theme: 'auto', last: null, part: '', note: null, name: '', asked: false, code: {}, days: [] });
const tidy = n => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
let s; try { s = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { s = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
const unit = n => (s.units[n] ??= { topics: [], practice: [], quiz: null, video: false });
export const state = {
  get theme() { return s.theme; }, set theme(v) { s.theme = v; save(); },
  get last() { return s.last; }, set last(v) { s.last = v; save(); },
  get part() { return s.part; }, set part(v) { if (v !== s.part) { s.part = v; save(); } },
  get note() { return s.note; }, set note(v) { s.note = v; save(); },
  get name() { return tidy(s.name); }, set name(v) { s.name = tidy(v); s.asked = true; save(); },
  get asked() { return s.asked; }, set asked(v) { s.asked = v; save(); },
  get days() { return s.days; },
  unit,
  toggleTopic(n, i, on) { const u = unit(n), had = u.topics.includes(i); on ??= !had; if (on && !had) u.topics.push(i); if (!on) u.topics = u.topics.filter(x => x !== i); touch(); return on; },
  passPractice(n, i) { const u = unit(n); if (!u.practice.includes(i)) u.practice.push(i); touch(); },
  setQuiz(n, score) { const u = unit(n); u.quiz = Math.max(u.quiz ?? 0, score); touch(); },
  setVideo(n) { unit(n).video = true; touch(); },
  code(k, v) { if (v === undefined) return s.code[k]; if (v === null) delete s.code[k]; else s.code[k] = v; save(); },
  // Four equal parts: video, topics, practice, quiz.
  progress(n, nTopics) {
    const u = s.units[n]; if (!u) return 0;
    return ((u.video ? 1 : 0) + Math.min(1, u.topics.length / nTopics) + Math.min(1, u.practice.length / 3) + Math.min(1, (u.quiz ?? 0) / 5)) / 4;
  },
  exportText: () => JSON.stringify(s),
  importText(t) { const o = JSON.parse(t); if (!o || typeof o.units !== 'object') throw new Error('not a progress file'); s = { ...blank(), ...o }; save(); },
  reset() { s = blank(); save(); },
};
function touch() { const d = new Date().toLocaleDateString('en-CA'); if (!s.days.includes(d)) s.days.push(d); save(); }
