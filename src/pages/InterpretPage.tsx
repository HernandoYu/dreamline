import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db } from '../db';
import type { InterpretMessage, InterpretSession } from '../types';
import { INTERPRET_QUESTIONS, getUserSummary } from '../types';
import { createId } from '../utils/id';
import { isLlmReady } from '../services/llm/config';
import {
  generateInterpretQuestions,
  generateInterpretSummary,
} from '../services/stubs';
import type { DreamLocationState } from '../utils/nav';
function messagesToAnswers(
  messages: InterpretMessage[],
  questionCount: number,
): string[] {
  const answers = Array.from({ length: questionCount }, () => '');
  let ai = 0;
  for (let i = 0; i < messages.length; i += 2) {
    const a = messages[i + 1];
    if (messages[i]?.role === 'system' && a?.role === 'user') {
      if (ai < questionCount) answers[ai] = a.content;
      ai += 1;
    }
  }
  return answers;
}

function buildMessages(
  questions: string[],
  answers: string[],
): InterpretMessage[] {
  const now = Date.now();
  const messages: InterpretMessage[] = [];
  for (let i = 0; i < questions.length; i += 1) {
    const a = answers[i]?.trim();
    if (!a) continue;
    messages.push(
      { role: 'system', content: questions[i], at: now + i },
      { role: 'user', content: a, at: now + i },
    );
  }
  return messages;
}

export function InterpretPage() {
  const { id: dreamId } = useParams();
  const [search] = useSearchParams();
  const sessionIdFromQuery = search.get('session');
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as DreamLocationState | null) ?? undefined;

  const [session, setSession] = useState<InterpretSession | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [aiReady, setAiReady] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const questions = useMemo(() => {
    if (session?.questions?.length) return session.questions;
    return [...INTERPRET_QUESTIONS];
  }, [session]);

  const allAnswered = useMemo(
    () =>
      questions.length > 0 &&
      answers.length >= questions.length &&
      questions.every((_, i) => answers[i]?.trim()),
    [answers, questions],
  );

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  function hydrateFromSession(s: InterpretSession) {
    const qs = s.questions?.length ? s.questions : [...INTERPRET_QUESTIONS];
    setSession(s);
    setAnswers(messagesToAnswers(s.messages, qs.length));
    setSummary(getUserSummary(s) ?? '');
  }

  useEffect(() => {
    if (!dreamId) return;
    let cancelled = false;

    void (async () => {
      const dream = await db.dreams.get(dreamId);
      if (!dream) {
        navigate('/', { replace: true });
        return;
      }
      if (cancelled) return;

      const settings = await db.settings.get('app');
      if (!cancelled) setAiReady(isLlmReady(settings));

      if (sessionIdFromQuery) {
        const existing = await db.interpretSessions.get(sessionIdFromQuery);
        if (existing && existing.dreamId === dreamId) {
          if (!cancelled) {
            hydrateFromSession(existing);
            setReady(true);
          }
          return;
        }
      }

      // 合并：同梦多个空的进行中会话只留最早一条（Strict Mode / 竞态残留）
      const openList = (
        await db.interpretSessions.where('dreamId').equals(dreamId).toArray()
      )
        .filter((s) => s.status === 'open')
        .sort((a, b) => a.createdAt - b.createdAt);

      const emptyDupes = openList.filter(
        (s) => s.messages.length === 0 && !getUserSummary(s) && !s.aiSummary,
      );
      if (emptyDupes.length > 1) {
        const [, ...rest] = emptyDupes;
        await db.interpretSessions.bulkDelete(rest.map((s) => s.id));
      }

      let open =
        (
          await db.interpretSessions.where('dreamId').equals(dreamId).toArray()
        ).find((s) => s.status === 'open') ?? null;

      // 先落库默认题会话，再异步升级题目，避免等 LLM 期间重复创建
      if (!open) {
        // 再查一次，挡住 Strict Mode / 并发下的双开
        const raced = (
          await db.interpretSessions.where('dreamId').equals(dreamId).toArray()
        ).find((s) => s.status === 'open');
        if (raced) {
          open = raced;
        } else {
          const now = Date.now();
          open = {
            id: createId('interp'),
            dreamId,
            messages: [],
            questions: [...INTERPRET_QUESTIONS],
            questionSource: 'default',
            status: 'open',
            createdAt: now,
            updatedAt: now,
          };
          await db.interpretSessions.add(open);

          // 若仍出现双写，删掉其它空进行中会话，只留当前这条
          const empties = (
            await db.interpretSessions.where('dreamId').equals(dreamId).toArray()
          ).filter(
            (s) =>
              s.status === 'open' &&
              s.messages.length === 0 &&
              !getUserSummary(s) &&
              !s.aiSummary &&
              s.id !== open!.id,
          );
          if (empties.length) {
            await db.interpretSessions.bulkDelete(empties.map((s) => s.id));
          }
        }
      }

      if (cancelled) return;
      hydrateFromSession(open);
      setReady(true);

      // 尚未作答时，尝试用 LLM 换题
      if (open.messages.length === 0) {
        setBootstrapping(true);
        try {
          const generated = await generateInterpretQuestions(dream);
          if (cancelled) return;
          const latest = await db.interpretSessions.get(open.id);
          if (
            !latest ||
            latest.status !== 'open' ||
            latest.messages.length > 0
          ) {
            return;
          }
          if (
            generated.source === 'llm' &&
            generated.questions.length === 3
          ) {
            const upgraded: InterpretSession = {
              ...latest,
              questions: generated.questions,
              questionSource: 'llm',
              updatedAt: Date.now(),
            };
            await db.interpretSessions.put(upgraded);
            if (!cancelled) hydrateFromSession(upgraded);
          }
        } catch {
          // 保持默认题
        } finally {
          if (!cancelled) setBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dreamId, navigate, sessionIdFromQuery]);

  const isReview = session?.status === 'done';

  async function persist(next: InterpretSession) {
    await db.interpretSessions.put(next);
    setSession(next);
  }

  /** 把当前表单同步进会话（不改 status） */
  async function syncDraft(opts?: {
    markDone?: boolean;
  }): Promise<InterpretSession | null> {
    if (!session) return null;
    const now = Date.now();
    const userSummary = summary.trim() || undefined;
    const next: InterpretSession = {
      ...session,
      messages: buildMessages(questions, answers),
      summary: userSummary,
      userSummary,
      status: opts?.markDone ? 'done' : session.status,
      updatedAt: now,
    };
    await persist(next);
    return next;
  }

  async function finish() {
    if (!session || saving) return;
    if (!allAnswered) {
      showToast('请先答完三道题');
      return;
    }
    setSaving(true);
    try {
      await syncDraft({ markDone: true });
      navigate('/dream/' + dreamId, { replace: true, state: navState });
    } finally {
      setSaving(false);
    }
  }

  async function onGenerateAiSummary() {
    if (!session || !dreamId || aiBusy) return;
    if (!allAnswered) {
      showToast('请先答完三道题');
      return;
    }
    if (session.aiSummary) {
      const ok = window.confirm('已有 AI 小结，确定重新生成并覆盖？');
      if (!ok) return;
    }

    const dream = await db.dreams.get(dreamId);
    if (!dream) return;

    setAiBusy(true);
    try {
      const saved = await syncDraft();
      if (!saved) return;

      const pairs = questions.map((q, i) => ({
        q,
        a: answers[i].trim(),
      }));
      const result = await generateInterpretSummary({
        dream,
        qa: pairs,
        userSummary: summary.trim() || undefined,
      });
      const next: InterpretSession = {
        ...saved,
        aiSummary: result.summary,
        aiMeta: result.aiMeta,
        updatedAt: Date.now(),
      };
      await persist(next);
      showToast('AI 小结已生成');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '生成失败');
    } finally {
      setAiBusy(false);
    }
  }

  function setAnswerAt(index: number, value: string) {
    setAnswers((prev) => {
      const next = [...prev];
      while (next.length < questions.length) next.push('');
      next[index] = value;
      return next;
    });
  }

  if (!ready || !session) {
    return (
      <main className="page">
        <p className="empty">
          {bootstrapping ? '正在准备问题…' : '加载中…'}
        </p>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="top-bar">
        <Link
          className="icon-btn"
          to={'/dream/' + dreamId}
          replace
          state={navState}
          aria-label="返回"
        >
          ←
        </Link>
        <h1>{isReview ? '解析回顾' : '梦境解析'}</h1>
      </div>

      <p className="lede" style={{ marginTop: -4 }}>
        借几个问题对照现实。答案只留在你的手机里。
      </p>

      {questions.map((q, idx) => (
        <section key={idx} className="panel">
          <h2>问 {idx + 1}</h2>
          <p className="question-inline">{q}</p>
          {isReview ? (
            <p style={{ margin: 0, color: 'var(--muted)' }}>
              {answers[idx]?.trim() || '（未作答）'}
            </p>
          ) : (
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor={'answer-' + idx}>你的回答</label>
              <textarea
                id={'answer-' + idx}
                value={answers[idx] ?? ''}
                onChange={(e) => setAnswerAt(idx, e.target.value)}
                placeholder="想到什么写什么…"
                style={{ minHeight: 88 }}
              />
            </div>
          )}
        </section>
      ))}

      {isReview ? (
        getUserSummary(session) ? (
          <section className="panel">
            <h2>我的想法</h2>
            <p style={{ margin: 0 }}>{getUserSummary(session)}</p>
          </section>
        ) : null
      ) : (
        <div className="field">
          <label htmlFor="summary">我的想法（可选）</label>
          <textarea
            id="summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="写一句你现在的感受或猜想…"
            style={{ minHeight: 96 }}
          />
        </div>
      )}

      {session.aiSummary ? (
        <section className="panel">
          <h2>AI 对照小结</h2>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
            {session.aiSummary}
          </p>
        </section>
      ) : null}

      <div className="btn-row">
        {!isReview ? (
          <button
            type="button"
            className="btn primary"
            disabled={saving || !allAnswered}
            onClick={() => void finish()}
          >
            {saving ? '保存中…' : '完成并保存'}
          </button>
        ) : null}
        {aiReady ? (
          <button
            type="button"
            className={isReview ? 'btn primary' : 'btn ghost'}
            disabled={aiBusy || !allAnswered}
            onClick={() => void onGenerateAiSummary()}
          >
            {aiBusy
              ? '生成中…'
              : session.aiSummary
                ? '重新生成 AI 小结'
                : '生成 AI 小结'}
          </button>
        ) : null}
      </div>

      {!allAnswered && !isReview ? (
        <p className="hint">答完三道题后可保存，也可直接生成 AI 小结。</p>
      ) : null}

      <div className="disclaimer">
        解析功能用于自我对照与记录，不构成心理咨询、医疗建议或命运解读。AI
        仅供对照。
      </div>

      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
