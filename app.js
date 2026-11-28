const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const STORE_KEY = 'atlas_4_1_data';
const KEY_STORAGE = 'atlas_4_1_gemini_key';
const MAX_PDF_BYTES = 500 * 1024 * 1024;
const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

const SUBJECTS = [
  'اللغة العربية - نحو', 'اللغة العربية - بلاغة', 'اللغة العربية - أدب ونصوص',
  'اللغة الإنجليزية', 'اللغة الفرنسية', 'اللغة الألمانية',
  'الرياضيات البحتة', 'الرياضيات التطبيقية',
  'الفيزياء', 'الكيمياء', 'الأحياء', 'الجيولوجيا',
  'التاريخ', 'الجغرافيا', 'الفلسفة والمنطق', 'علم النفس والاجتماع',
  'القرآن الكريم', 'الفقه', 'التفسير', 'الحديث', 'التوحيد'
];

const DEFAULT_DATA = {
  profile: { name: 'طالب ATLAS', year: 'الصف الثالث الثانوي', track: 'عام - علمي' },
  accent: 'gold',
  language: 'ar',
  books: 0,
  hours: 0,
  lessons: 0,
  rank: 'مبتدئ',
  sourceText: '',
  sourceName: '',
  summary: '',
  points: [],
  mindMap: [],
  questions: [],
  studyChecks: [false, false, false],
  sessions: [],
  quizBest: 0
};

let data = loadData();
let currentFile = null, quiz = null, quizInterval = null, toastTimer = null;

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return { ...structuredClone(DEFAULT_DATA), ...saved, profile: { ...DEFAULT_DATA.profile, ...(saved.profile || {}) } };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData() {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
  renderDashboard();
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function escapeHTML(val = '') {
  return String(val).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* Floating Dock Indicator & Smooth Page Switch */
function updateDockIndicator(activeBtn) {
  const indicator = $('#dockIndicator');
  const dock = $('.floating-dock');
  if (!indicator || !activeBtn || !dock) return;
  const dockRect = dock.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const offsetLeft = btnRect.left - dockRect.left - 6;
  indicator.style.width = `${btnRect.width}px`;
  indicator.style.transform = `translateX(${offsetLeft}px)`;
}

function navigate(page) {
  const target = $(`#page-${page}`);
  if (!target) return;

  $$('.view').forEach(v => v.classList.remove('active'));
  target.classList.add('active');

  $$('.dock-item').forEach(btn => {
    const isMatch = btn.dataset.page === page;
    btn.classList.toggle('active', isMatch);
    if (isMatch) updateDockIndicator(btn);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function applyAccent(accent) {
  data.accent = accent;
  document.body.dataset.accent = accent;
  $$('.accent-dot').forEach(b => b.classList.toggle('selected', b.dataset.accent === accent));
  saveData();
}

function applyLanguage() {
  const en = data.language === 'en';
  document.documentElement.lang = en ? 'en' : 'ar';
  document.documentElement.dir = en ? 'ltr' : 'rtl';
  $('#langBtn').textContent = en ? 'AR' : 'EN';

  const dict = {
    dashboard: ['الرئيسية', 'Home'],
    analyzer: ['الكتب', 'Books'],
    studio: ['الاستوديو', 'Studio'],
    schedule: ['الجدول', 'Plan'],
    settings: ['الإعدادات', 'Settings'],
    hello: ['أهلاً،', 'Hello,'],
    startAnalyze: ['تحليل كتاب أو رابط', 'Analyze Book / URL'],
    openStudio: ['فتح الاستوديو', 'Open Studio'],
    overall: ['الإنجاز', 'Progress'],
    books: ['الكتب المحللة', 'Books'],
    booksHint: ['ملفات وروابط', 'Files & URLs'],
    hours: ['ساعات المذاكرة', 'Hours'],
    hoursHint: ['وقت منجز', 'Completed'],
    lessons: ['الدروس المكتملة', 'Lessons'],
    lessonsHint: ['حصص منتهية', 'Finished'],
    rank: ['الرتبة الحالية', 'Rank'],
    rankHint: ['نظام التقييم', 'Evaluation'],
    analyzerTitle: ['مختبر الكتب والروابط المباشرة', 'Books & Direct Link Lab'],
    analyzerDesc: ['ارفع PDF من جهازك، أو الصق رابط الكتاب المباشر، أو ابحث عن الكتاب بالاسم.', 'Upload a local PDF, paste a direct book URL, or search open books.'],
    tabFile: ['رفع ملف PDF', 'Upload PDF'],
    tabLink: ['رابط كتاب مباشر (URL)', 'Direct Book URL'],
    tabSearch: ['بحث عن كتاب مفتوح', 'Search Open Books'],
    dropTitle: ['اسحب ملف PDF هنا أو اضغط للاختيار', 'Drop PDF here or click to browse'],
    remove: ['إزالة', 'Remove'],
    fromPage: ['من صفحة', 'From page'],
    toPage: ['إلى صفحة', 'To page'],
    analyzeNow: ['استخراج النص', 'Extract Text'],
    directUrlLabel: ['رابط الكتاب أو الصفحة التعليمية (PDF مباشر أو رابط ويب)', 'Direct PDF or Educational Web URL'],
    fetchBtn: ['جلب وتحليل', 'Fetch & Extract'],
    searchBtn: ['بحث', 'Search'],
    extractedText: ['النص الجاهز للتحليل', 'Extracted Text'],
    generateStudy: ['تحليل بالذكاء الاصطناعي ✦', 'Analyze with AI ✦'],
    clear: ['مسح', 'Clear'],
    studioTitle: ['استوديو الفهم العميق', 'Deep Study Studio'],
    studyProgress: ['تقدم المذاكرة', 'Study Progress'],
    readExplore: ['أكمل الخطوات الثلاث لفتح اختبار التقييم', 'Complete all 3 steps to unlock the quiz'],
    readSummary: ['قرأت الملخص', 'Read summary'],
    exploreMap: ['راجعت الخريطة', 'Reviewed map'],
    reviewPoints: ['حفظت النقاط', 'Saved points'],
    summary: ['الملخص التنفيذي', 'Executive Summary'],
    keyPoints: ['المفاهيم المحورية', 'Key Concepts'],
    mindMap: ['الخريطة الذهنية', 'Mind Map'],
    expectedQuestions: ['بنك الأسئلة المتوقعة', 'Expected Q&A'],
    quizTitle: ['اختبار تحديد المستوى', 'Level Assessment Quiz'],
    locked: ['مغلق — أكمل خطوات المذاكرة الثلاث بنسبة 100%', 'Locked — Complete 100% of study steps'],
    startQuiz: ['بدء الاختبار ✦', 'Start Quiz ✦'],
    scheduleTitle: ['جدول المذاكرة الأسبوعي', 'Weekly Study Planner'],
    scheduleDesc: ['تنظيم حصص التعليم العام والأزهري بمرونة.', 'Organize general and Al-Azhar study sessions.'],
    addSession: ['إضافة حصة', 'Add Session'],
    subject: ['المادة', 'Subject'],
    sessionTitle: ['موضوع المذاكرة', 'Topic'],
    day: ['اليوم', 'Day'],
    time: ['الوقت', 'Time'],
    duration: ['المدة (دقيقة)', 'Duration (min)'],
    saveSession: ['إضافة للجدول', 'Add to Schedule'],
    weeklySchedule: ['جدول الأسبوع', 'Weekly Schedule'],
    settingsTitle: ['الإعدادات والربط الذكي', 'Settings & Gemini AI'],
    settingsDesc: ['ربط Gemini AI بضغطة واحدة وتخصيص بياناتك.', 'One-click Gemini AI setup & profile preferences.'],
    aiCore: ['ربط Gemini AI السريع', 'Quick Gemini AI Setup'],
    saveKey: ['تفعيل', 'Activate'],
    profile: ['الملف الشخصي', 'Student Profile'],
    studentName: ['الاسم', 'Name'],
    schoolYear: ['الصف', 'Grade'],
    track: ['الشعبة', 'Track'],
    saveChanges: ['حفظ البيانات', 'Save Profile'],
    dataManagement: ['النسخ الاحتياطي', 'Backup & Reset'],
    exportData: ['تصدير بياناتي (JSON)', 'Export Data (JSON)'],
    resetData: ['إعادة ضبط المصنع', 'Factory Reset']
  };

  $$('[data-i18n]').forEach(el => {
    const pair = dict[el.dataset.i18n];
    if (pair) el.textContent = pair[en ? 1 : 0];
  });

  requestAnimationFrame(() => {
    const activeDock = $('.dock-item.active');
    if (activeDock) updateDockIndicator(activeDock);
  });
}

function renderDashboard() {
  const p = data.profile;
  $('#welcomeName').textContent = p.name;
  $('#welcomeMeta').textContent = `${p.year} — ${p.track} | مساحة مذاكرة هادئة، سريعة، وذكية.`;

  const done = data.sessions.filter(s => s.done);
  data.lessons = done.length;
  data.hours = done.reduce((acc, s) => acc + (Number(s.duration) || 0) / 60, 0);

  const pct = Math.min(100, Math.round((data.studyChecks.filter(Boolean).length / 3) * 100));
  $('#overallProgress').textContent = `${pct}%`;
  $('#progressRing').style.strokeDashoffset = 326.7 - (326.7 * pct / 100);

  $('#statBooks').textContent = data.books;
  $('#statHours').textContent = Number(data.hours || 0).toFixed(1);
  $('#statLessons').textContent = data.lessons;
  $('#statRank').textContent = data.rank || 'مبتدئ';

  $('#recentActivity').textContent = data.sourceName
    ? `آخر مصدر تمت معالجته: ${data.sourceName}`
    : (data.sessions.length ? `لديك ${data.sessions.length} حصص مجدولة هذا الأسبوع.` : 'لا يوجد نشاط بعد. ابدأ برفع كتاب PDF أو لصق رابط كتاب مباشر.');
}

/* Source Tabs */
function initSourceTabs() {
  $$('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.seg-btn').forEach(b => b.classList.remove('active'));
      $$('.source-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      $(`#${btn.dataset.sourceTab}`).classList.add('active');
    });
  });
}

/* PDF Extraction (Fast Client-Side Streaming) */
function updateProgress(pct, label) {
  $('#pdfProgressWrap').classList.remove('hidden');
  $('#pdfProgress').style.width = `${pct}%`;
  $('#pdfPercent').textContent = `${Math.round(pct)}%`;
  $('#pdfStatus').textContent = label;
}

class LocalFileRangeTransport {
  constructor(file, Base) {
    const t = new Base(file.size, new Uint8Array(0));
    t.requestDataRange = (begin, end) => {
      file.slice(begin, end).arrayBuffer().then(buf => t.onDataRange(begin, new Uint8Array(buf)));
    };
    return t;
  }
}

async function extractPdfFromSource(source, nameLabel) {
  updateProgress(5, 'جارٍ تحميل محرك القراءة السريع...');
  const pdfjs = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';

  let docTask;
  if (source instanceof File) {
    const transport = new LocalFileRangeTransport(source, pdfjs.PDFDataRangeTransport);
    docTask = pdfjs.getDocument({ range: transport, rangeChunkSize: 1024 * 1024, disableStream: true, disableAutoFetch: true });
  } else {
    docTask = pdfjs.getDocument({ data: source });
  }

  const pdf = await docTask.promise;
  const from = Math.max(1, Math.min(pdf.numPages, Number($('#pageFrom').value) || 1));
  const to = Math.max(from, Math.min(pdf.numPages, Number($('#pageTo').value) || Math.min(pdf.numPages, 30)));
  $('#pageTo').value = to;

  const chunks = [];
  for (let p = from; p <= to; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const txt = tc.items.map(i => i.str || '').join(' ').replace(/\s+/g, ' ').trim();
    if (txt) chunks.push(`[صفحة ${p}]\n${txt}`);
    updateProgress(((p - from + 1) / (to - from + 1)) * 100, `استخراج صفحة ${p} من ${to}...`);
    page.cleanup();
  }

  const fullText = chunks.join('\n\n').trim();
  $('#extractedText').value = fullText;
  updateCharCount();
  $('#sendToStudio').disabled = !fullText;

  data.books += 1;
  data.sourceName = nameLabel;
  data.sourceText = fullText;
  saveData();
  updateProgress(100, `تم استخراج ${to - from + 1} صفحة بنجاح.`);
  toast('تم استخراج النص! اضغط «تحليل بالذكاء الاصطناعي».');
}

function initAnalyzer() {
  const input = $('#pdfInput'), drop = $('#dropzone');
  input.addEventListener('change', e => setFile(e.target.files[0]));
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('dragover'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('dragover'); }));
  drop.addEventListener('drop', e => setFile(e.dataTransfer.files[0]));

  function setFile(f) {
    if (!f) return;
    if (f.size > MAX_PDF_BYTES) return toast('حجم الملف يتجاوز 500MB.');
    currentFile = f;
    $('#fileName').textContent = f.name;
    $('#fileMeta').textContent = `${(f.size / 1024 / 1024).toFixed(1)} MB`;
    $('#fileRow').classList.remove('hidden');
    $('#analyzeBtn').disabled = false;
  }

  $('#removeFile').addEventListener('click', () => {
    currentFile = null; input.value = '';
    $('#fileRow').classList.add('hidden');
    $('#analyzeBtn').disabled = true;
  });

  $('#analyzeBtn').addEventListener('click', async () => {
    if (!currentFile) return;
    $('#analyzeBtn').disabled = true;
    try { await extractPdfFromSource(currentFile, currentFile.name); }
    catch (err) { toast(`تعذر قراءة الملف: ${err.message}`); }
    finally { $('#analyzeBtn').disabled = false; }
  });

  /* Direct URL Book / Article Fetcher */
  $('#fetchUrlBtn').addEventListener('click', async () => {
    const url = $('#bookUrlInput').value.trim();
    if (!url) return toast('أدخل رابط الكتاب أولًا.');
    const btn = $('#fetchUrlBtn');
    btn.disabled = true;
    updateProgress(15, 'جارٍ الاتصال برابط الكتاب...');

    try {
      let res;
      try {
        res = await fetch(url);
        if (!res.ok) throw new Error('CORS or HTTP block');
      } catch {
        // Fallback to Jina Reader / AllOrigins for cross-origin pages & books
        updateProgress(35, 'استخدام بوابة الجلب السريع لتجاوز قيود المواقع...');
        res = await fetch(`https://r.jina.ai/${url}`);
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/pdf') || url.toLowerCase().endsWith('.pdf')) {
        const buf = await res.arrayBuffer();
        await extractPdfFromSource(new Uint8Array(buf), url.split('/').pop() || 'كتاب من رابط');
      } else {
        const rawText = await res.text();
        const clean = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        if (clean.length < 80) throw new Error('لم يتم العثور على نص قابل للقراءة في الرابط.');
        $('#extractedText').value = clean.slice(0, 120000);
        updateCharCount();
        $('#sendToStudio').disabled = false;
        data.books += 1;
        data.sourceName = new URL(url).hostname;
        data.sourceText = $('#extractedText').value;
        saveData();
        updateProgress(100, 'تم جلب محتوى الرابط بنجاح.');
        toast('تم جلب محتوى الكتاب من الرابط!');
      }
    } catch (err) {
      toast(`تعذر الجلب المباشر: ${err.message}`);
      updateProgress(0, 'فشل جلب الرابط. تأكد أنه رابط عام مباشر.');
    } finally {
      btn.disabled = false;
    }
  });

  /* Open Books Search (Gutendex + OpenLibrary) */
  $('#searchBooksBtn').addEventListener('click', searchOpenBooks);
  $('#bookSearchInput').addEventListener('keydown', e => { if (e.key === 'Enter') searchOpenBooks(); });

  $('#sendToStudio').addEventListener('click', () => {
    const text = $('#extractedText').value.trim();
    if (!text) return;
    navigate('studio');
    generateStudyMaterial(text);
  });

  $('#clearText').addEventListener('click', () => {
    $('#extractedText').value = '';
    updateCharCount();
    $('#sendToStudio').disabled = true;
  });

  $('#extractedText').addEventListener('input', () => {
    updateCharCount();
    $('#sendToStudio').disabled = !$('#extractedText').value.trim();
  });
}

async function searchOpenBooks() {
  const q = $('#bookSearchInput').value.trim();
  if (!q) return toast('اكتب اسم الكتاب للبحث.');
  const box = $('#bookResults');
  box.innerHTML = '<div class="empty-msg">جارٍ البحث في المكتبات المفتوحة...</div>';

  try {
    const res = await fetch(`https://gutendex.com/books/?search=${encodeURIComponent(q)}`);
    const json = await res.json();
    const books = (json.results || []).slice(0, 6);

    if (!books.length) {
      box.innerHTML = '<div class="empty-msg">لا توجد نتائج مطابقة. جرب البحث بالإنجليزية أو باسم المؤلف.</div>';
      return;
    }

    box.innerHTML = books.map((b, idx) => {
      const txtUrl = b.formats['text/plain; charset=utf-8'] || b.formats['text/plain'] || b.formats['text/html'];
      const author = b.authors?.[0]?.name || 'مؤلف غير محدد';
      return `<div class="book-hit">
        <div>
          <strong>${escapeHTML(b.title)}</strong>
          <small>${escapeHTML(author)}</small>
        </div>
        <button class="btn-primary" data-load-book="${idx}" ${txtUrl ? '' : 'disabled'}>جلب الكتاب</button>
      </div>`;
    }).join('');

    $$('[data-load-book]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const b = books[Number(btn.dataset.loadBook)];
        const txtUrl = b.formats['text/plain; charset=utf-8'] || b.formats['text/plain'] || b.formats['text/html'];
        if (!txtUrl) return;
        btn.disabled = true;
        btn.textContent = 'جارٍ التحميل...';
        try {
          const r = await fetch(`https://r.jina.ai/${txtUrl}`);
          const text = (await r.text()).trim();
          $('#extractedText').value = text.slice(0, 120000);
          updateCharCount();
          $('#sendToStudio').disabled = false;
          data.books += 1;
          data.sourceName = b.title;
          data.sourceText = $('#extractedText').value;
          saveData();
          toast(`تم تحميل كتاب «${b.title}»!`);
        } catch {
          toast('تعذر تحميل نص الكتاب.');
        } finally {
          btn.disabled = false;
          btn.textContent = 'جلب الكتاب';
        }
      });
    });
  } catch {
    box.innerHTML = '<div class="empty-msg">تعذر الاتصال بالمكتبة المفتوحة حاليًا.</div>';
  }
}

function updateCharCount() {
  $('#charCount').textContent = `${$('#extractedText').value.length.toLocaleString()} chars`;
}

/* AI Analysis (Direct Gemini 2.5 Flash + Fast Local Fallback) */
const STOP_WORDS = new Set(('من في على إلى عن مع هذا هذه ذلك التي الذي هو هي كان كانت يتم تم قد أو ثم كما حيث عند بين بعد قبل كل بعض أكثر أقل جدًا أيضا فإن إن أن لا ما لم لن سوف يمكن تكون يكون وهي وهو them they with from that this have were will into your about there which their then than when what where also such very have has are was for and the you').split(/\s+/));

function localAnalyze(text) {
  const sentences = text.replace(/\s+/g, ' ').split(/(?<=[.!؟?])\s+/).map(s => s.trim()).filter(s => s.length > 35);
  const words = (text.toLowerCase().match(/[\u0600-\u06ff]{3,}|[a-z]{4,}/g) || []).filter(w => !STOP_WORDS.has(w));
  const freq = {};
  words.forEach(w => freq[w] = (freq[w] || 0) + 1);
  const topWords = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]);

  const summary = sentences.slice(0, 6).join('\n\n') || text.slice(0, 1000);
  const points = topWords.slice(0, 6).map(w => ({ title: w, detail: `مفهوم أساسي تكرر في المحتوى (${freq[w]} مرات).` }));
  const mindMap = [];
  for (let i = 0; i < topWords.length; i += 3) {
    mindMap.push({ title: topWords.slice(i, i + 3).join(' • '), children: topWords.slice(i, i + 3).map(w => `محور: ${w}`) });
  }
  const questions = points.slice(0, 5).map(p => ({
    q: `ما أهمية مفهوم «${p.title}» في سياق الدرس؟`,
    a: `يُعد «${p.title}» أحد الركائز الأساسية التي يوضحها النص.`,
    options: [`ركيزة أساسية وردت بالشرح (${p.title})`, 'معلومة خارج المنهج', 'مصطلح غير مرتبط', 'لا شيء مما سبق'],
    correct: 0
  }));

  return { summary, points, mindMap, questions };
}

async function geminiAnalyze(text, key) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
  const prompt = `حلل النص الدراسي التالي وأعد JSON فقط بالبنية التالية:
{"summary":"ملخص مركز في 4 فقرات","points":[{"title":"المفهوم","detail":"شرح موجز"}],"mindMap":[{"title":"فرع رئيسي","children":["نقطة 1","نقطة 2"]}],"questions":[{"q":"سؤال","a":"الإجابة","options":["اختيار 1","اختيار 2","اختيار 3","اختيار 4"],"correct":0}]}
النص:\n${text.slice(0, 90000)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const payload = await res.json();
  const raw = payload.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  return JSON.parse(raw.replace(/^```(?:json)?/, '').replace(/```$/, '').trim());
}

async function generateStudyMaterial(text) {
  $('#summaryContent').textContent = 'جارٍ التحليل وبناء الخريطة الذهنية...';
  const key = localStorage.getItem(KEY_STORAGE) || '';
  let result = null, mode = 'المحلل السريع';

  if (key) {
    try {
      result = await geminiAnalyze(text, key);
      mode = 'Gemini 2.5 Flash';
    } catch {
      toast('تعذر الاتصال بـ Gemini؛ تم استخدام المحلل المحلي.');
    }
  }

  if (!result) result = localAnalyze(text);
  data.summary = result.summary;
  data.points = result.points || [];
  data.mindMap = result.mindMap || [];
  data.questions = result.questions || [];
  data.sourceText = text;
  saveData();

  renderStudyMaterial();
  $('#studioSourceLabel').textContent = `${data.sourceName || 'محتوى دراسي'} • (${mode})`;
}

function renderStudyMaterial() {
  $('#summaryContent').textContent = data.summary || 'لم يتم تحليل محتوى بعد.';
  $('#keyPointsContent').innerHTML = (data.points || []).map(p => `<li><b>${escapeHTML(p.title)}</b> — ${escapeHTML(p.detail || '')}</li>`).join('') || '<li class="muted">ستظهر أهم النقاط المستخرجة هنا.</li>';

  const branches = (data.mindMap || []).slice(0, 6);
  $('#mindMap').innerHTML = branches.length
    ? `<div class="mind-branches">${branches.map(b => `
        <div class="mind-branch">
          <div class="mind-node" onclick="this.parentElement.classList.toggle('collapsed')">${escapeHTML(b.title)} ▾</div>
          <div class="mind-children">${(b.children || []).map(c => `<div class="mind-child">${escapeHTML(c)}</div>`).join('')}</div>
        </div>`).join('')}</div>`
    : '<div class="empty-msg">ستظهر الخريطة الذهنية هنا.</div>';

  $('#expectedQuestions').innerHTML = (data.questions || []).map((q, i) => `<div class="question-item"><b>${i + 1}. ${escapeHTML(q.q)}</b><p>${escapeHTML(q.a)}</p></div>`).join('') || 'لا توجد أسئلة بعد.';

  ['readSummary', 'exploreMap', 'reviewPoints'].forEach((id, idx) => { $('#' + id).checked = !!data.studyChecks[idx]; });
  updateStudyProgress();
}

function updateStudyProgress() {
  data.studyChecks = [$('#readSummary').checked, $('#exploreMap').checked, $('#reviewPoints').checked];
  const pct = Math.round((data.studyChecks.filter(Boolean).length / 3) * 100);
  $('#studyPercent').textContent = `${pct}%`;
  $('#studyProgressBar').style.width = `${pct}%`;
  $('#startQuiz').disabled = pct < 100 || !data.questions.length;
  $('#quizLock').textContent = pct === 100 ? '✦ الاختبار جاهز الآن!' : 'مغلق — أكمل خطوات المذاكرة الثلاث بنسبة 100%';
  saveData();
}

/* Quiz */
function startQuiz() {
  const qs = (data.questions || []).slice(0, 8);
  if (!qs.length) return;
  quiz = { questions: qs, index: 0, hearts: 3, score: 0, answered: false, time: 20 };
  $('#quizPanel').classList.remove('hidden');
  showQuizQuestion();
}

function showQuizQuestion() {
  clearInterval(quizInterval);
  quiz.answered = false;
  quiz.time = 20;
  const q = quiz.questions[quiz.index];
  $('#quizQuestionNo').textContent = `${quiz.index + 1} / ${quiz.questions.length}`;
  $('#quizHearts').textContent = '♥ '.repeat(quiz.hearts);
  $('#quizTimer').textContent = `${quiz.time}s`;
  $('#quizBar').style.width = `${(quiz.index / quiz.questions.length) * 100}%`;
  $('#quizQuestion').textContent = q.q;
  $('#quizFeedback').textContent = '';
  $('#nextQuestion').classList.add('hidden');

  const opts = Array.isArray(q.options) ? q.options : [q.a, 'إجابة غير دقيقة', 'خيار مستبعد', 'لا شيء مما سبق'];
  $('#quizAnswers').innerHTML = opts.map((o, i) => `<button class="answer-btn" data-ans="${i}">${escapeHTML(o)}</button>`).join('');
  $$('.answer-btn').forEach(b => b.addEventListener('click', () => answerQuiz(Number(b.dataset.ans))));

  quizInterval = setInterval(() => {
    quiz.time--;
    $('#quizTimer').textContent = `${quiz.time}s`;
    if (quiz.time <= 0) answerQuiz(-1);
  }, 1000);
}

function answerQuiz(idx) {
  if (!quiz || quiz.answered) return;
  quiz.answered = true;
  clearInterval(quizInterval);
  const q = quiz.questions[quiz.index];
  const correctIdx = Number.isInteger(q.correct) ? q.correct : 0;
  const ok = idx === correctIdx;
  if (ok) quiz.score++; else quiz.hearts--;

  $$('.answer-btn').forEach((b, i) => {
    b.disabled = true;
    if (i === correctIdx) b.classList.add('correct');
    else if (i === idx) b.classList.add('wrong');
  });

  $('#quizHearts').textContent = '♥ '.repeat(Math.max(0, quiz.hearts));
  $('#quizFeedback').textContent = ok ? 'إجابة صحيحة!' : `الإجابة الصحيحة: ${q.a}`;
  $('#nextQuestion').classList.remove('hidden');
}

function nextQuiz() {
  if (quiz.index === quiz.questions.length - 1 || quiz.hearts <= 0) {
    clearInterval(quizInterval);
    const pct = Math.round((quiz.score / quiz.questions.length) * 100);
    data.quizBest = Math.max(data.quizBest || 0, pct);
    data.rank = pct >= 90 ? 'أسطورة ATLAS' : pct >= 75 ? 'متفوق' : pct >= 50 ? 'باحث' : 'مبتدئ';
    saveData();
    $('#quizPanel').classList.add('hidden');
    $('#resultText').textContent = `حققت ${quiz.score} من ${quiz.questions.length} (${pct}%). رتبتك الحالية: ${data.rank}`;
    $('#celebration').classList.remove('hidden');
    return;
  }
  quiz.index++;
  showQuizQuestion();
}

/* Schedule */
function initSchedule() {
  $('#subjectSelect').innerHTML = SUBJECTS.map(s => `<option>${escapeHTML(s)}</option>`).join('');
  $('#daySelect').innerHTML = DAYS.map(d => `<option>${d}</option>`).join('');
  $('#sessionForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('#sessionTitle').value.trim();
    if (!title) return;
    data.sessions.push({
      id: Date.now().toString(36),
      subject: $('#subjectSelect').value,
      title,
      day: $('#daySelect').value,
      time: $('#timeSelect').value,
      duration: Number($('#durationSelect').value),
      done: false
    });
    $('#sessionTitle').value = '';
    saveData();
    renderSchedule();
    toast('تمت إضافة الحصة.');
  });
  renderSchedule();
}

function renderSchedule() {
  const list = $('#weekList');
  if (!list) return;
  $('#sessionCount').textContent = `${data.sessions.length} حصص`;
  if (!data.sessions.length) {
    list.innerHTML = '<div class="empty-msg">لا توجد حصص مجدولة بعد.</div>';
    return;
  }
  list.innerHTML = DAYS.map(day => {
    const items = data.sessions.filter(s => s.day === day);
    if (!items.length) return '';
    return `<div class="day-group"><h4>${day}</h4>${items.map(s => `
      <div class="session-item ${s.done ? 'done' : ''}">
        <input type="checkbox" data-done="${s.id}" ${s.done ? 'checked' : ''} />
        <div class="session-info">
          <div class="session-title">${escapeHTML(s.title)}</div>
          <div class="session-meta">${escapeHTML(s.subject)} • ${s.time} • ${s.duration} د</div>
        </div>
        <div class="session-actions"><button data-del="${s.id}">×</button></div>
      </div>`).join('')}</div>`;
  }).join('');

  $$('[data-done]').forEach(el => el.addEventListener('change', () => {
    const s = data.sessions.find(x => x.id === el.dataset.done);
    if (s) { s.done = el.checked; saveData(); renderSchedule(); }
  }));
  $$('[data-del]').forEach(el => el.addEventListener('click', () => {
    data.sessions = data.sessions.filter(x => x.id !== el.dataset.del);
    saveData();
    renderSchedule();
  }));
}

/* 1-Click Gemini Setup & Settings */
function refreshGeminiBadge() {
  const hasKey = !!(localStorage.getItem(KEY_STORAGE) || '').trim();
  const badge = $('#geminiStatusBadge');
  badge.textContent = hasKey ? 'Gemini AI مفعّل ✓' : 'الوضع المحلي نشط';
  badge.classList.toggle('online', hasKey);
}

function initSettings() {
  const savedKey = localStorage.getItem(KEY_STORAGE) || '';
  $('#geminiKey').value = savedKey;
  refreshGeminiBadge();

  $('#saveGeminiKey').addEventListener('click', () => {
    const val = $('#geminiKey').value.trim();
    if (!val) return toast('الصق مفتاح Gemini API أولًا.');
    localStorage.setItem(KEY_STORAGE, val);
    refreshGeminiBadge();
    toast('تم تفعيل Gemini AI بنجاح!');
  });

  $('#clearGeminiKey').addEventListener('click', () => {
    localStorage.removeItem(KEY_STORAGE);
    $('#geminiKey').value = '';
    refreshGeminiBadge();
    toast('تم إزالة المفتاح والعودة للمحلل المحلي.');
  });

  $('#testGeminiBtn').addEventListener('click', async () => {
    const val = $('#geminiKey').value.trim() || localStorage.getItem(KEY_STORAGE);
    if (!val) return toast('أدخل المفتاح أولًا لاختباره.');
    toast('جارٍ اختبار الاتصال بـ Gemini...');
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(val)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply with OK' }] }] })
      });
      if (!r.ok) throw new Error();
      localStorage.setItem(KEY_STORAGE, val);
      refreshGeminiBadge();
      toast('الاتصال ناجح! Gemini 2.5 Flash جاهز للعمل ✦');
    } catch {
      toast('فشل الاتصال. تأكد من صحة المفتاح.');
    }
  });

  $('#studentName').value = data.profile.name;
  $('#schoolYear').value = data.profile.year;
  $('#track').value = data.profile.track;

  $('#profileForm').addEventListener('submit', e => {
    e.preventDefault();
    data.profile = {
      name: $('#studentName').value.trim() || 'طالب ATLAS',
      year: $('#schoolYear').value,
      track: $('#track').value
    };
    saveData();
    toast('تم حفظ البيانات.');
  });

  $('#langBtn').addEventListener('click', () => {
    data.language = data.language === 'ar' ? 'en' : 'ar';
    applyLanguage();
    saveData();
  });

  $('#exportData').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'atlas-4.1-backup.json';
    a.click();
  });

  $('#resetData').addEventListener('click', () => {
    if (!confirm('هل تريد مسح جميع بيانات ATLAS 4.1؟')) return;
    localStorage.clear();
    location.reload();
  });
}

function init() {
  document.body.dataset.accent = data.accent || 'gold';
  $$('.accent-dot').forEach(b => {
    b.classList.toggle('selected', b.dataset.accent === data.accent);
    b.addEventListener('click', () => applyAccent(b.dataset.accent));
  });

  $$('.dock-item').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.page)));
  $$('[data-go]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.go)));

  $('#readSummary').addEventListener('change', updateStudyProgress);
  $('#exploreMap').addEventListener('change', updateStudyProgress);
  $('#reviewPoints').addEventListener('change', updateStudyProgress);
  $('#startQuiz').addEventListener('click', startQuiz);
  $('#nextQuestion').addEventListener('click', nextQuiz);
  $('#closeCelebration').addEventListener('click', () => $('#celebration').classList.add('hidden'));

  initSourceTabs();
  initAnalyzer();
  initSchedule();
  initSettings();
  applyLanguage();
  renderStudyMaterial();
  renderDashboard();

  window.addEventListener('resize', () => {
    const activeDock = $('.dock-item.active');
    if (activeDock) updateDockIndicator(activeDock);
  });

  requestAnimationFrame(() => {
    const activeDock = $('.dock-item.active');
    if (activeDock) updateDockIndicator(activeDock);
  });

  if (data.sourceText) {
    $('#extractedText').value = data.sourceText;
    updateCharCount();
    $('#sendToStudio').disabled = false;
  }
}

init();
