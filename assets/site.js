// UI: language, theme, smooth scroll, reveals, the in-browser chapter checker, findings log.
const $ = s => document.querySelector(s);
const root = document.documentElement;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

const EN = {
  nav1: 'Problem', nav2: 'Register', nav3: 'Check', nav4: 'Install',
  eyebrow: 'A Claude Code skill for Indonesian novelists',
  h1a: 'Not stiff.', h1b: 'Not slang.',
  lede: 'Slang and choppy fragments become flowing prose, while plot, names and dialogue stay the same. Built from two curator reviews that scored 1 and 3 out of 10.',
  cta1: 'Check a chapter', cta2: 'Install the skill', hint: 'Scroll. The scattered words will line up.',
  m_h: 'Two scores that started it', m_p: 'Two novels by the same author were read on a curator\'s stream. The complaints were specific, so the rules can be specific too.',
  s1: 'Jakarta conversational slang, hard for readers from other regions. Short fragments, unclear links between sentences.',
  s2: 'Tension and point of view work. But "sama", "pas", "terus" and "nyopotnya" are too spoken.',
  r_h: 'A register in the middle', r_p: 'Both ends were rejected. What is left is everyday vocabulary every region understands, in sentences that flow.',
  r_l: 'Too stiff', r_m: 'Bahasa tengah', r_r: 'Too slangy',
  b_h: 'Not find-and-replace', b_p: 'Swapping "nggak" for "tidak" still leaves broken sentences. The skill rewrites whole paragraphs and joins fragments with clear connectors.',
  b_b: 'Before', b_a: 'After',
  ru1h: 'Content stays.', ru1: 'Plot, scene order, names, numbers, dialogue and chapter endings do not change.',
  ru2h: 'Sentences connect.', ru2: 'Consecutive fragments are joined with because, so, when, then, but.',
  ru3h: 'Short only at the peak.', ru3: 'Short sentences are kept for tension, a few per scene.',
  ru4h: 'No ornament.', ru4: 'Concrete detail stays; clichés and machine-written phrases go.',
  c_h: 'Check a chapter here', c_p: 'Paste one chapter. The check runs in your browser and the text is sent nowhere. Same rules as scripts/cek.py.',
  k1: 'words', k2: 'slang words', k3: 'stiff words', k4: 'sentences under 6 words',
  c_s: 'Load sample', c_c: 'Clear',
  p_h: 'Install in one line', p_p: 'Then ask Claude Code to rewrite a chapter in bahasa tengah. The skill calls lugas for machine-writing patterns and the language auditor for PUEBI.',
  q_c: 'Curator, manuscript review stream (quoted in Indonesian)', copy: 'Copy', t_h: 'Latest findings', t_p: 'The rules change with every new finding. The full log is in TEMUAN.md.', f: 'MIT licence.'
};
const ID = {};
document.querySelectorAll('[data-i]').forEach(el => { ID[el.dataset.i] = el.textContent; });

function applyLang(l) {
  root.lang = l; store.set('bt-lang', l);
  const T = l === 'en' ? EN : ID;
  document.querySelectorAll('[data-i]').forEach(el => { const v = T[el.dataset.i]; if (v) el.textContent = v; });
  $('#lang').textContent = l === 'en' ? 'ID' : 'EN';
  renderLog(); check();
}
$('#lang').onclick = () => applyLang(root.lang === 'en' ? 'id' : 'en');
$('#theme').onclick = () => { const t = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = t; store.set('bt-theme', t); window.dispatchEvent(new Event('bt-theme')); };

// Findings log, mirrored from TEMUAN.md in the skill repo.
const LOG = [
  ['2026-11-26', 'Dialog dicocokkan dengan 29 novel populer: 43 "mengapa" dan "apakah" di dialog diganti bentuk ucapan (kenapa, tanpa apakah). Kata gaul tetap tidak dipakai.', 'Dialogue matched against 29 popular novels: 43 written-only forms (mengapa, apakah) replaced with spoken ones. Slang still stays out.'],
  ['2026-11-26', 'Riset 29 novel populer (25 Wattpad teratas, 4 penulis KaryaKarsa): median kata lisan di narasi 5,1 per 1.000 kata. Versi lama kita 45 dan 51. Klaim kurator terbukti; dialog boleh lebih santai daripada narasi.', 'Study of 29 popular novels (top 25 on Wattpad, 4 KaryaKarsa writers): median 5.1 slang words per 1,000 in narration. Our old drafts: 45 and 51. The curator was right; dialogue may stay looser than narration.'],
  ['2026-11-26', '"Bilang" di narasi lolos dari pemeriksa lama (47 kali di dua novel). Kini ditandai terpisah dari dialog dan diganti "berkata".', '"Bilang" in narration slipped past the old checker (47 times across two novels). Now flagged apart from dialogue and replaced with "berkata".'],
  ['2026-11-26', 'Pola slop Indonesia (hiruk pikuk, lebih dari sekadar, menyelami, dimana) dari repo indonesian-writing-skills ditambahkan. Kedua novel: nol temuan.', 'Indonesian slop patterns (hiruk pikuk, lebih dari sekadar, menyelami, dimana) from indonesian-writing-skills were added. Both novels: zero hits.'],
  ['2026-11-25', 'Dataset KBBI 1.453 pasangan diuji pada 100 bab: banyak salah positif (surat→surah, berjanji→barzanji) dan tidak memuat kata gaul. Hanya subset terverifikasi yang dipakai.', 'A 1,453-pair KBBI dataset was tested on 100 chapters: many false positives and no slang at all. Only a verified subset is used.'],
  ['2026-11-25', 'Kata kerja lisan berakhiran -in (diserahin, dilapisin, nungguin) lolos dari daftar lama. Kini ditandai.', 'Spoken -in verbs (diserahin, dilapisin, nungguin) slipped past the old list. Now flagged.'],
  ['2026-11-25', 'Kurator Garam dan Mesiu memuji ketegangan dari detail kecil dan POV orang pertama. Saat menulis ulang, dua hal itu dijaga.', 'The Garam dan Mesiu curator praised tension built from small details and first-person POV. Rewrites keep both.'],
  ['2026-11-25', 'Kurator: Ubin Biru 1/10 (bahasa Jakarta, kalimat terpotong), Garam dan Mesiu 3/10 (sama, pas, terus terlalu lisan). Dasar seluruh aturan.', 'Curator: Ubin Biru 1/10 (Jakarta slang, choppy), Garam dan Mesiu 3/10 (sama, pas, terus too spoken). Basis of every rule.'],
  ['2026-11-25', 'Penulis menolak bahasa baku kaku (tatkala, engkau, menyantap, telah berulang) sama kerasnya dengan bahasa gaul. Lahir register bahasa tengah.', 'The author rejected stiff formal Indonesian as firmly as slang. The middle register was born.'],
  ['2026-11-25', 'Cari-ganti kata tidak cukup. Yang naik nilainya hanya bab yang ditulis ulang utuh, dengan potongan pendek disambung.', 'Find-and-replace is not enough. Only chapters rewritten whole, with fragments joined, improved.'],
  ['2026-11-25', 'Salah positif pemeriksa: "tanah liat" bukan "liat" (lihat), "nyanyianku" bukan kata lisan. Sudah dikecualikan.', 'Checker false positives: "tanah liat" (clay) and "nyanyianku" are not slang. Now excluded.']
];
function renderLog() {
  const en = root.lang === 'en';
  $('#log').innerHTML = LOG.map(([d, i, e]) => `<li><time>${d}</time><span>${en ? e : i}</span></li>`).join('');
}

// Checker: same word lists as scripts/cek.py.
const LISAN = /\b(nggak|ngga|enggak|gak|udah|udahan|banget|kayak|kayaknya|aja|doang|emang|gitu|gini|gimana|bikin\w*|kelar|ngapain|sih|dong|deh|kok|nih|tuh|bener|beneran|gede|bareng|soalnya|makanya|lagian|barusan|nemu|nyari|ketemu|ngomong\w*|ngerti|mikir\w*|inget|seneng|capek|cape|abis|dateng|liat\w*|nungguin|cuma|kalo|ngeliat\w*|ngelihat\w*|nyopot\w*|copot\w*|bego|mampus)\b/gi;
const NGNY = /\b(?:ng|ny)\w{2,}/gi;
const INV = /\b(?:nunggu\w*|duluan|pakein|di(?!ngin)\w{3,}(?:hin|kin|sin|pin|rin|nin|lin|tin|bin|win))\b/gi;
const PENG = /\b(sama|pas|terus|tapi)\b/gi;
const NGOK = new Set('nyaris nyata nyatanya nyawa nyala nyalanya nyalakan nyaman nyamannya nyanyi nyanyian nyanyiannya nyanyikan nyanyianku nyonya nyamuk nyeri nyerinya nyenyak nyali nyalinya nyiur ngeri ngerinya ngilu ngarai nganga ngengat'.split(' '));
const KAKU = /\b(tatkala|engkau|dikau|nan|adapun|hendak(?:lah)?|menyantap|bersantap|sesungguhnya|niscaya|telah)\b/gi;
const FIX = { nggak: 'tidak', ngga: 'tidak', enggak: 'tidak', gak: 'tidak', udah: 'sudah', banget: 'sekali', kayak: 'seperti', kayaknya: 'sepertinya', aja: 'saja', doang: 'hanya', emang: 'memang', gitu: 'begitu', gini: 'begini', gimana: 'bagaimana', bikin: 'membuat', kelar: 'selesai', ngapain: 'untuk apa', bener: 'benar', beneran: 'sungguh', gede: 'besar', bareng: 'bersama', soalnya: 'karena', makanya: 'karena itu', barusan: 'baru saja', nemu: 'menemukan', nyari: 'mencari', ketemu: 'bertemu', ngerti: 'mengerti', inget: 'ingat', seneng: 'senang', capek: 'lelah', abis: 'habis/setelah', dateng: 'datang', liat: 'lihat', cuma: 'hanya', kalo: 'kalau', bego: 'bodoh', tatkala: 'saat', engkau: 'kamu', menyantap: 'makan', sesungguhnya: 'sebenarnya', hendak: 'mau/ingin', telah: 'sudah' };

const SAMPLE = `Aku nggak duduk. Aku berdiri dekat jendela dapur, nunggu.

Rui buka kotak kue duluan. Pastel de nata, empat. Kotaknya didorong ke tengah meja. Terus dia buka map biru dan ngeluarin satu amplop cokelat kecil, dan dari amplop itu satu foto.

Fotonya nggak diserahin ke aku. Ditaruh di meja, terus ditarik pelan ke arahku pakai dua jari, kayak orang ngegeser kartu di meja judi. Tatkala aku menatapnya, sesungguhnya hatiku telah tahu.`;

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function check() {
  const t = $('#txt').value;
  const clean = t.replace(/\btanah\s+liat\w*/gi, m => m.replace(/liat/i, 'l​iat'));
  const words = t.split(/\s+/).filter(Boolean).length;
  const lis = [...clean.matchAll(LISAN)].map(m => m[0]).concat([...clean.matchAll(NGNY)].map(m => m[0]).filter(w => !NGOK.has(w.toLowerCase())), [...clean.matchAll(INV)].map(m => m[0]));
  const kaku = [...t.matchAll(KAKU)].map(m => m[0]);
  const sents = t.replace(/\n+/g, ' ').split(/(?<=[.!?…])\s+/).map(s => s.trim()).filter(s => s.split(/\s+/).length > 0 && s.length > 1);
  const short = sents.filter(s => s.replace(/["“”]/g, '').split(/\s+/).filter(Boolean).length < 6).length;
  const pct = sents.length ? Math.round(short / sents.length * 100) : 0;
  $('#mWords').textContent = words.toLocaleString('id');
  $('#mLisan').textContent = lis.length; $('#mKaku').textContent = kaku.length; $('#mPendek').textContent = pct + '%';
  const en = root.lang === 'en';
  let v;
  if (!words) v = en ? 'Paste a chapter to start.' : 'Tempel satu bab untuk mulai.';
  else if (!lis.length && kaku.length < 3 && pct < 35) v = en ? '<b>Middle register.</b> No slang, few stiff words, sentences connect.' : '<b>Bahasa tengah.</b> Tanpa kata lisan, sedikit kata kaku, kalimat tersambung.';
  else {
    const parts = [];
    if (lis.length) parts.push(en ? `${lis.length} slang words` : `${lis.length} kata lisan`);
    if (kaku.length >= 3) parts.push(en ? `${kaku.length} stiff words` : `${kaku.length} kata kaku`);
    if (pct >= 35) parts.push(en ? `${pct}% very short sentences, join them` : `${pct}% kalimat sangat pendek, sambungkan`);
    v = `<b>${en ? 'Needs a rewrite' : 'Perlu ditulis ulang'}:</b> ${parts.join(', ')}.`;
  }
  $('#verdict').innerHTML = v;
  const one = re => new RegExp('^' + re.source.replace(/^\\b|\\b$/g, '') + '$', 'i');
  const isL = one(LISAN), isK = one(KAKU), isI = one(INV), isP = one(PENG);
  const html = esc(clean).replace(/[\p{L}​]+/gu, w => {
    const lw = w.toLowerCase(); const fx = FIX[lw] ? ` title="→ ${FIX[lw]}"` : '';
    if (isL.test(w) || isI.test(w) || (/^(ng|ny)\p{L}{2,}$/iu.test(w) && !NGOK.has(lw))) return `<mark${fx}>${w}</mark>`;
    if (isK.test(w)) return `<mark class="k"${fx}>${w}</mark>`;
    if (isP.test(w)) return `<mark class="p" title="${en ? 'check: dan / saat / lalu / tetapi' : 'cek: dan / saat / lalu / tetapi'}">${w}</mark>`;
    return w;
  });
  $('#marked').innerHTML = html.replace(/​/g, '');
  window.dispatchEvent(new CustomEvent('bt-check', { detail: { lisan: lis.length, words } }));
}
let tm; $('#txt').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(check, 120); });
$('#sample').onclick = () => { $('#txt').value = SAMPLE; check(); };
$('#clear').onclick = () => { $('#txt').value = ''; check(); };
$('#copy').onclick = async () => {
  const txt = 'git clone https://github.com/bryankwandou/novel-bahasa-tengah ~/.claude/skills/novel-bahasa-tengah';
  try { await navigator.clipboard.writeText(txt); $('#copy').textContent = root.lang === 'en' ? 'Copied' : 'Tersalin'; } catch { $('#copy').textContent = '⌘C'; }
  setTimeout(() => { $('#copy').textContent = root.lang === 'en' ? EN.copy : ID.copy; }, 1600);
};

// Motion.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const g = window.gsap;
if (g && window.ScrollTrigger && !reduce) {
  g.registerPlugin(window.ScrollTrigger);
  if (window.Lenis) {
    const lenis = new window.Lenis({ lerp: .09 });
    lenis.on('scroll', window.ScrollTrigger.update);
    g.ticker.add(t => lenis.raf(t * 1000)); g.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const el = document.querySelector(a.getAttribute('href')); if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -40 }); } }));
  }
  g.from('.hero > *', { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: .1, delay: .15 });
  document.querySelectorAll('.band .wrap').forEach(w => {
    g.from(w.children, { y: 36, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: w, start: 'top 82%' } });
  });
  document.querySelectorAll('.score .big').forEach(el => {
    const n = parseInt(el.textContent); const o = { v: 10 };
    g.to(o, { v: n, duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 85%' }, onUpdate: () => { el.firstChild.nodeValue = Math.round(o.v); } });
  });
}

applyLang(store.get('bt-lang') === 'en' ? 'en' : 'id');
