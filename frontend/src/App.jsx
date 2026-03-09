import { useState, useCallback } from 'react'

// ── Icons ────────────────────────────────────────────────────────────────────
const IconQuran = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
  </svg>
)
const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
)
const IconChevron = ({ open }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
       style={{ transition: 'transform .2s', transform: open ? 'rotate(180deg)' : 'none', width: '1em', height: '1em' }}>
    <polyline points="6 9 12 15 18 9"/>
  </svg>
)

// ── Example verses ────────────────────────────────────────────────────────────
const EXAMPLES = [
  { label: 'الفاتحة كاملة', text: 'بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين' },
  { label: 'الإخلاص كاملة', text: 'قل هو الله أحد الله الصمد لم يلد ولم يولد ولم يكن له كفوا أحد' },
  { label: 'الفلق كاملة',   text: 'قل أعوذ برب الفلق من شر ما خلق ومن شر غاسق إذا وقب ومن شر النفاثات في العقد ومن شر حاسد إذا حسد' },
  { label: 'الفاتحة 1',    text: 'بسم الله الرحمن الرحيم' },
  { label: 'الكرسي',       text: 'الله لا إله إلا هو الحي القيوم' },
  { label: 'خطأ',          text: 'بسم الله الكريم الرحيم' },
  { label: 'تشكيل صحيح',  text: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ' },
]

// ── WER helpers ───────────────────────────────────────────────────────────────
function werClass(wer) {
  if (wer === 0)   return 'wer-ok'
  if (wer <= 0.2)  return 'wer-low'
  if (wer <= 0.5)  return 'wer-mid'
  return 'wer-high'
}
function werColor(wer) {
  if (wer === 0)   return '#52c97b'
  if (wer <= 0.2)  return '#c9c952'
  if (wer <= 0.5)  return '#e09c52'
  return '#e05252'
}
function werLabel(wer) {
  if (wer === 0)   return 'تلاوة مثالية'
  if (wer <= 0.1)  return 'ممتازة تقريباً'
  if (wer <= 0.3)  return 'جيدة مع أخطاء بسيطة'
  if (wer <= 0.6)  return 'تحتاج مراجعة'
  return 'تختلف كثيراً عن الصحيح'
}

// ── Match type labels ─────────────────────────────────────────────────────────
const MATCH_TYPE_AR = { exact: 'مطابقة تامة', lemma: 'مطابقة صرفية', root: 'مطابقة جذرية', fuzzy: 'مطابقة تقريبية' }
const MATCH_TYPE_CLASS = { exact: 'match-exact', lemma: 'match-lemma', root: 'match-root', fuzzy: 'match-fuzzy' }

// ── Mistake row ───────────────────────────────────────────────────────────────
function MistakeRow({ mistake, idx }) {
  const typeClass = { substitution: 'sub', deletion: 'del', insertion: 'ins' }[mistake.type]
  const tagLabel  = { substitution: 'تبديل', deletion: 'نقص', insertion: 'زيادة' }[mistake.type]
  return (
    <div className={`mistake-row ${typeClass}`} style={{ animationDelay: `${idx * 0.06}s` }}>
      <span className="mistake-tag">{tagLabel}</span>
      <span className="mistake-text">
        {mistake.type === 'substitution' && (
          <>قلتَ <span className="word-wrong">«{mistake.recited}»</span><span className="arrow">←</span>الصواب <span className="word-correct">«{mistake.expected}»</span></>
        )}
        {mistake.type === 'deletion' && (
          <>كلمة <span className="word-missing">«{mistake.expected}»</span> مفقودة من تلاوتك</>
        )}
        {mistake.type === 'insertion' && (
          <>كلمة <span className="word-extra">«{mistake.recited}»</span> زيادة ليست في الآية</>
        )}
      </span>
    </div>
  )
}

// ── WER gauge ────────────────────────────────────────────────────────────────
function WerGauge({ wer, delay = '.15s' }) {
  const pct = Math.min(wer * 100, 100)
  return (
    <div className="wer-section animate-fade-up" style={{ animationDelay: delay }}>
      <div className="wer-header">
        <span className="wer-label">WER — {werLabel(wer)}</span>
        <span className="wer-value" style={{ color: werColor(wer) }}>
          {wer === 0 ? '٠٪' : `${pct.toFixed(1)}٪`}
        </span>
      </div>
      <div className="wer-bar-bg">
        <div className={`wer-bar-fill ${werClass(wer)}`} style={{ width: `${wer === 0 ? 100 : pct}%` }} />
      </div>
    </div>
  )
}

// ── Single verse result card ──────────────────────────────────────────────────
function SingleResultCard({ result }) {
  const isCorrect = result.is_correct
  const mistakes  = result.corrections ?? []
  const wer       = result.wer ?? 0
  const tashkeel  = result.tashkeel

  return (
    <div className="result-card animate-fade-up">
      {/* Verdict */}
      <div className={`verdict-banner ${isCorrect ? 'correct' : 'incorrect'}`}>
        <div className="verdict-icon">{isCorrect ? '✅' : '❌'}</div>
        <div className="verdict-text">
          <h2>{isCorrect ? 'تلاوتك صحيحة تماماً' : 'توجد أخطاء في التلاوة'}</h2>
          <p>{isCorrect
            ? 'أحسنت! استمر في التلاوة بهذا المستوى'
            : `عدد الأخطاء: ${mistakes.length} — راجع التفاصيل أدناه`}</p>
        </div>
      </div>

      {/* Verse info */}
      {result.verse_key && (
        <div className="verse-info animate-fade-up" style={{ animationDelay: '.08s' }}>
          <div className="verse-badge"><span className="badge-label">السورة</span><span className="badge-value">{result.surah_name || '—'}</span></div>
          <div className="verse-badge"><span className="badge-label">الآية</span><span className="badge-value">{result.verse_key}</span></div>
          {result.match_type && (
            <span className={`match-type-badge ${MATCH_TYPE_CLASS[result.match_type] ?? ''}`}>
              {MATCH_TYPE_AR[result.match_type] ?? result.match_type}
            </span>
          )}
        </div>
      )}

      {/* WER gauge */}
      <WerGauge wer={wer} />

      {/* Tashkeel errors */}
      {tashkeel?.has_tashkeel && !tashkeel.is_correct && (
        <div className="tashkeel-section animate-fade-up" style={{ animationDelay: '.18s' }}>
          <div className="section-title">أخطاء التشكيل ({tashkeel.error_count} خطأ)</div>
          <div className="tashkeel-list">
            {tashkeel.errors.slice(0, 5).map((e, i) => (
              <div key={i} className="tashkeel-row">
                <span className="tashkeel-word">«{e.word}»</span>
                <span className="tashkeel-detail">قلتَ: <em>{e.recited_desc || 'بدون حركة'}</em> — الصواب: <em>{e.expected_desc || 'بدون حركة'}</em></span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mistakes */}
      {!isCorrect && (
        <div className="mistakes-section animate-fade-up" style={{ animationDelay: '.2s' }}>
          <div className="section-title">الأخطاء التفصيلية</div>
          {mistakes.length === 0
            ? <div className="no-mistakes">لم يُكتشف أخطاء محددة</div>
            : <div className="mistakes-list">{mistakes.map((m, i) => <MistakeRow key={i} mistake={m} idx={i} />)}</div>
          }
        </div>
      )}

      {/* Correct verse */}
      {result.matched_verse && (
        <div className="verse-display animate-fade-up" style={{ animationDelay: '.28s' }}>
          <div className="section-title">الآية الصحيحة كاملةً</div>
          <div className="correct-verse geo-border">
            <div className="correct-verse-text">{result.matched_verse}</div>
            {result.surah_name && result.verse_key && (
              <div className="correct-verse-meta">سورة {result.surah_name} — آية {result.verse_key.split(':')[1]}</div>
            )}
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="stats-row animate-fade-up" style={{ animationDelay: '.35s' }}>
        <div className="stat-chip">نسبة المطابقة <span>{((result.matched_ratio ?? 0) * 100).toFixed(0)}٪</span></div>
        {result.match_score > 0 && <div className="stat-chip">نقاط البحث <span>{result.match_score?.toFixed(1)}</span></div>}
        <div className="stat-chip">تبديل <span style={{ color: 'var(--sub)' }}>{mistakes.filter(m => m.type === 'substitution').length}</span></div>
        <div className="stat-chip">نقص <span style={{ color: 'var(--del)' }}>{mistakes.filter(m => m.type === 'deletion').length}</span></div>
        <div className="stat-chip">زيادة <span style={{ color: 'var(--ins)' }}>{mistakes.filter(m => m.type === 'insertion').length}</span></div>
      </div>
    </div>
  )
}

// ── Per-verse accordion row ───────────────────────────────────────────────────
function VerseAccordionRow({ verse, idx }) {
  const [open, setOpen] = useState(false)
  const mistakes = verse.corrections ?? []
  const tashkeel = verse.tashkeel_errors

  return (
    <div className={`verse-accord ${verse.is_correct ? 'accord-ok' : 'accord-err'}`}
         style={{ animationDelay: `${idx * 0.04}s` }}>
      <button className="accord-header" onClick={() => setOpen(o => !o)}>
        <span className="accord-icon">{verse.is_correct ? '✅' : '❌'}</span>
        <span className="accord-key">{verse.verse_key}</span>
        <span className="accord-surah">{verse.surah_name}</span>
        {!verse.is_correct && (
          <span className="accord-wer" style={{ color: werColor(verse.wer) }}>
            WER {(verse.wer * 100).toFixed(0)}٪
          </span>
        )}
        <span className="accord-chevron"><IconChevron open={open} /></span>
      </button>

      {open && (
        <div className="accord-body">
          {/* Mistakes */}
          {mistakes.length > 0 && (
            <div className="mistakes-list" style={{ marginBottom: '.75rem' }}>
              {mistakes.map((m, i) => <MistakeRow key={i} mistake={m} idx={i} />)}
            </div>
          )}
          {/* Tashkeel errors */}
          {tashkeel && tashkeel.length > 0 && (
            <div className="tashkeel-list" style={{ marginBottom: '.75rem' }}>
              <div className="section-title" style={{ fontSize: '.8rem', marginBottom: '.4rem' }}>أخطاء التشكيل</div>
              {tashkeel.slice(0, 4).map((e, i) => (
                <div key={i} className="tashkeel-row">
                  <span className="tashkeel-word">«{e.word}»</span>
                  <span className="tashkeel-detail">{e.recited_desc} → {e.expected_desc}</span>
                </div>
              ))}
            </div>
          )}
          {/* Full verse */}
          <div className="correct-verse" style={{ background: 'var(--surface)', borderRadius: 8, padding: '.6rem 1rem', border: '1px solid var(--border)' }}>
            <div className="correct-verse-text" style={{ fontSize: '1.1rem' }}>{verse.matched_verse}</div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Multi-verse result card ───────────────────────────────────────────────────
function MultiResultCard({ result }) {
  const isCorrect    = result.is_correct
  const totalVerses  = result.total_verses ?? 0
  const correctVs    = result.correct_verses ?? 0
  const totalWer     = result.total_wer ?? 0
  const verses       = result.verses ?? []

  return (
    <div className="result-card animate-fade-up">
      {/* Verdict */}
      <div className={`verdict-banner ${isCorrect ? 'correct' : 'incorrect'}`}>
        <div className="verdict-icon">{isCorrect ? '✅' : '❌'}</div>
        <div className="verdict-text">
          <h2>{isCorrect ? 'تلاوتك صحيحة تماماً' : 'توجد أخطاء في التلاوة'}</h2>
          <p>
            {correctVs}/{totalVerses} آية صحيحة
            {result.range && ` — ${result.range}`}
          </p>
        </div>
      </div>

      {/* Mode badge */}
      <div className="verse-info animate-fade-up" style={{ animationDelay: '.06s' }}>
        <div className="verse-badge"><span className="badge-label">النطاق</span><span className="badge-value">{result.start_verse} → {result.end_verse}</span></div>
        <div className="verse-badge"><span className="badge-label">السورة</span><span className="badge-value">{result.start_surah}</span></div>
        <span className="match-type-badge" style={{ background: 'rgba(82,200,123,.15)', color: '#52c97b', borderColor: 'rgba(82,200,123,.3)' }}>
          تلاوة متعددة الآيات
        </span>
      </div>

      {/* Total WER */}
      <WerGauge wer={totalWer} delay=".12s" />

      {/* Per-verse accordion */}
      <div className="animate-fade-up" style={{ animationDelay: '.2s' }}>
        <div className="section-title" style={{ marginBottom: '.6rem' }}>
          تفاصيل كل آية ({totalVerses} آية)
        </div>
        <div className="verses-accord-list">
          {verses.map((v, i) => <VerseAccordionRow key={v.verse_key} verse={v} idx={i} />)}
        </div>
      </div>

      {/* Summary stats */}
      <div className="stats-row animate-fade-up" style={{ animationDelay: '.3s' }}>
        <div className="stat-chip">إجمالي الآيات <span>{totalVerses}</span></div>
        <div className="stat-chip">صحيح <span style={{ color: 'var(--ok)' }}>{correctVs}</span></div>
        <div className="stat-chip">به أخطاء <span style={{ color: 'var(--sub)' }}>{totalVerses - correctVs}</span></div>
        <div className="stat-chip">WER إجمالي <span style={{ color: werColor(totalWer) }}>{(totalWer * 100).toFixed(1)}٪</span></div>
      </div>
    </div>
  )
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [text,    setText]    = useState('')
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  const validate = useCallback(async () => {
    const trimmed = text.trim()
    if (!trimmed) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setResult(await res.json())
    } catch {
      setError('تعذّر الاتصال بالخادم. تأكد من تشغيل api.py على المنفذ 8765.')
    } finally {
      setLoading(false)
    }
  }, [text])

  const handleKeyDown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') validate()
  }

  const isMulti = result?.mode === 'multi'

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-ornament">﷽</div>
        <h1>مختبر التلاوة القرآنية</h1>
        <p className="header-sub">تحقق من التلاوة — آية واحدة أو كامل السورة أو الجزء أو الصفحة</p>
        <div className="header-line">
          <span /><span className="star">✦</span><span className="star">✦</span><span className="star">✦</span><span />
        </div>
      </header>

      {/* Input */}
      <div className="input-card">
        <div className="input-label"><IconQuran />أدخل نص التلاوة</div>
        <textarea
          className="verse-textarea"
          placeholder="اكتب آية أو سورة كاملة أو عدة آيات… مثال: اكتب الفاتحة كاملة"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          dir="rtl"
          spellCheck={false}
          autoComplete="off"
        />
        <div className="examples">
          <span className="examples-label">أمثلة:</span>
          {EXAMPLES.map(ex => (
            <button key={ex.label} className="example-chip"
                    onClick={() => { setText(ex.text); setResult(null) }}>
              {ex.label}
            </button>
          ))}
        </div>
        <div className="actions">
          <button className="btn-validate" onClick={validate} disabled={loading || !text.trim()}>
            {loading
              ? <><div className="spinner" /> جارٍ التحقق…</>
              : <><IconCheck /> تحقق من التلاوة</>
            }
          </button>
          {(text || result) && (
            <button className="btn-clear" onClick={() => { setText(''); setResult(null); setError(null) }}>
              مسح
            </button>
          )}
        </div>
        <div style={{ fontSize: '.72rem', color: 'var(--text-dim)', marginTop: '.5rem' }}>
          Ctrl+Enter للتحقق السريع · يدعم الآية الواحدة والسور الكاملة والأجزاء والصفحات
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          background: 'rgba(224,82,82,.1)', border: '1px solid rgba(224,82,82,.3)',
          borderRadius: 'var(--radius)', padding: '1rem 1.25rem',
          color: '#e05252', fontSize: '.9rem', animation: 'fadeUp .3s ease'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Result */}
      {result && (isMulti
        ? <MultiResultCard result={result} />
        : <SingleResultCard result={result} />
      )}

      {/* Empty hint */}
      {!result && !loading && !error && (
        <div className="empty-state">
          <div className="empty-icon">📖</div>
          <p>اكتب آية أو سورة كاملة واضغط «تحقق» لرؤية النتائج التفصيلية</p>
        </div>
      )}

      <footer className="footer">
        مختبر التلاوة — بحث دلالي + تحليل كلمة بكلمة + دعم متعدد الآيات · ٦٢٣٦ آية
      </footer>
    </div>
  )
}
