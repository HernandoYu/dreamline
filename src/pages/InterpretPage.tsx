import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db } from '../db';
import type { InterpretMessage, InterpretSession } from '../types';
import { INTERPRET_QUESTIONS } from '../types';
import { createId } from '../utils/id';

export function InterpretPage() {
  const { id: dreamId } = useParams();
  const [search] = useSearchParams();
  const sessionIdFromQuery = search.get('session');
  const navigate = useNavigate();

  const [session, setSession] = useState<InterpretSession | null>(null);
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState('');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!dreamId) return;
    void (async () => {
      const dream = await db.dreams.get(dreamId);
      if (!dream) {
        navigate('/', { replace: true });
        return;
      }

      if (sessionIdFromQuery) {
        const existing = await db.interpretSessions.get(sessionIdFromQuery);
        if (existing && existing.dreamId === dreamId) {
          setSession(existing);
          setSummary(existing.summary ?? '');
          setReady(true);
          return;
        }
      }

      const open = await db.interpretSessions
        .where('dreamId')
        .equals(dreamId)
        .filter((s) => s.status === 'open')
        .first();

      if (open) {
        setSession(open);
        setSummary(open.summary ?? '');
        const answered = open.messages.filter((m) => m.role === 'user').length;
        setStep(Math.min(answered, INTERPRET_QUESTIONS.length));
        setReady(true);
        return;
      }

      const now = Date.now();
      const created: InterpretSession = {
        id: createId('interp'),
        dreamId,
        messages: [],
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };
      await db.interpretSessions.add(created);
      setSession(created);
      setReady(true);
    })();
  }, [dreamId, navigate, sessionIdFromQuery]);

  const isReview = session?.status === 'done';
  const inSummary =
    !isReview && step >= INTERPRET_QUESTIONS.length;

  const qaPairs = useMemo(() => {
    if (!session) return [];
    const pairs: { q: string; a: string }[] = [];
    for (let i = 0; i < session.messages.length; i += 2) {
      const q = session.messages[i];
      const a = session.messages[i + 1];
      if (q?.role === 'system' && a?.role === 'user') {
        pairs.push({ q: q.content, a: a.content });
      }
    }
    return pairs;
  }, [session]);

  async function persist(next: InterpretSession) {
    await db.interpretSessions.put(next);
    setSession(next);
  }

  async function submitAnswer() {
    if (!session || !answer.trim() || saving) return;
    const question = INTERPRET_QUESTIONS[step];
    if (!question) return;
    setSaving(true);
    try {
      const now = Date.now();
      const messages: InterpretMessage[] = [
        ...session.messages,
        { role: 'system', content: question, at: now },
        { role: 'user', content: answer.trim(), at: now },
      ];
      const next: InterpretSession = {
        ...session,
        messages,
        updatedAt: now,
      };
      await persist(next);
      setAnswer('');
      setStep((s) => s + 1);
    } finally {
      setSaving(false);
    }
  }

  async function finish() {
    if (!session || saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      const next: InterpretSession = {
        ...session,
        summary: summary.trim() || undefined,
        status: 'done',
        updatedAt: now,
      };
      await persist(next);
      navigate(`/dream/${dreamId}`, { replace: true });
    } finally {
      setSaving(false);
    }
  }

  if (!ready || !session) {
    return (
      <main className="page">
        <p className="empty">加载中…</p>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="top-bar">
        <Link className="icon-btn" to={`/dream/${dreamId}`} aria-label="返回">
          ←
        </Link>
        <h1>{isReview ? '解析回顾' : '梦境解析'}</h1>
      </div>

      <p className="lede" style={{ marginTop: -4 }}>
        借几个问题对照现实。答案只留在你的手机里。
      </p>

      {isReview || inSummary ? (
        <>
          {qaPairs.map((pair, idx) => (
            <section key={idx} className="panel">
              <h2>问 {idx + 1}</h2>
              <p style={{ margin: '0 0 8px' }}>{pair.q}</p>
              <p style={{ margin: 0, color: 'var(--muted)' }}>{pair.a}</p>
            </section>
          ))}

          {isReview ? (
            session.summary ? (
              <section className="panel">
                <h2>我的想法</h2>
                <p style={{ margin: 0 }}>{session.summary}</p>
              </section>
            ) : null
          ) : (
            <>
              <div className="field" style={{ marginTop: 18 }}>
                <label htmlFor="summary">我的想法（可选）</label>
                <textarea
                  id="summary"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="写一句你现在的感受或猜想…"
                  style={{ minHeight: 120 }}
                />
              </div>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn primary"
                  disabled={saving}
                  onClick={() => void finish()}
                >
                  {saving ? '保存中…' : '完成并保存'}
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <div className="qa-step">
            问题 {step + 1} / {INTERPRET_QUESTIONS.length}
          </div>
          <h2 className="question">{INTERPRET_QUESTIONS[step]}</h2>
          <div className="field">
            <label htmlFor="answer">你的回答</label>
            <textarea
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="想到什么写什么…"
              autoFocus
            />
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn primary"
              disabled={!answer.trim() || saving}
              onClick={() => void submitAnswer()}
            >
              {step + 1 >= INTERPRET_QUESTIONS.length
                ? '下一题：写想法'
                : '下一题'}
            </button>
          </div>
        </>
      )}

      <div className="disclaimer">
        解析功能用于自我对照与记录，不构成心理咨询、医疗建议或命运解读。
      </div>
    </main>
  );
}
