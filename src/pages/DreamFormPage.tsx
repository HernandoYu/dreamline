import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { db } from '../db';
import type { Clarity, Mood } from '../types';
import {
  CLARITY_OPTIONS,
  MOOD_OPTIONS,
  CLARITY_LABELS,
  MOOD_LABELS,
  clarityChoiceClass,
  moodChoiceClass,
} from '../types';
import { todayKey } from '../utils/date';
import { createId } from '../utils/id';
import type { DreamLocationState } from '../utils/nav';
const DRAFT_KEY = 'dreamline:draft';

interface Draft {
  title: string;
  bodyRaw: string;
  mood: Mood[];
  clarity?: Clarity;
  date: string;
}

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

function saveDraft(draft: Draft) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

export function DreamFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as DreamLocationState | null) ?? undefined;
  const [title, setTitle] = useState('');
  const [bodyRaw, setBodyRaw] = useState('');
  const [mood, setMood] = useState<Mood[]>([]);
  const [clarity, setClarity] = useState<Clarity | undefined>();
  const [date, setDate] = useState(todayKey());
  const [ready, setReady] = useState(!isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit || !id) {
      const draft = loadDraft();
      if (draft) {
        setTitle(draft.title);
        setBodyRaw(draft.bodyRaw);
        setMood(draft.mood);
        setClarity(draft.clarity);
        setDate(draft.date || todayKey());
      }
      setReady(true);
      return;
    }

    void db.dreams.get(id).then((dream) => {
      if (!dream) {
        navigate('/', { replace: true });
        return;
      }
      setTitle(dream.title ?? '');
      setBodyRaw(dream.bodyRaw);
      setMood(dream.mood);
      setClarity(dream.clarity);
      setDate(dream.date);
      setReady(true);
    });
  }, [id, isEdit, navigate]);

  useEffect(() => {
    if (!ready || isEdit) return;
    const handle = window.setTimeout(() => {
      if (!title && !bodyRaw && mood.length === 0 && !clarity) {
        clearDraft();
        return;
      }
      saveDraft({ title, bodyRaw, mood, clarity, date });
    }, 400);
    return () => window.clearTimeout(handle);
  }, [title, bodyRaw, mood, clarity, date, ready, isEdit]);

  const canSave = useMemo(
    () => bodyRaw.trim().length > 0 || title.trim().length > 0,
    [bodyRaw, title],
  );

  function toggleMood(m: Mood) {
    setMood((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m],
    );
  }

  async function handleSave() {
    if (!canSave || saving) return;
    setSaving(true);
    const now = Date.now();
    try {
      if (isEdit && id) {
        await db.dreams.update(id, {
          title: title.trim() || undefined,
          bodyRaw: bodyRaw.trim(),
          mood,
          clarity,
          date,
          updatedAt: now,
        });
        navigate(`/dream/${id}`, { replace: true, state: navState });
      } else {
        const newId = createId('dream');
        await db.dreams.add({
          id: newId,
          date,
          createdAt: now,
          updatedAt: now,
          title: title.trim() || undefined,
          bodyRaw: bodyRaw.trim(),
          mood,
          clarity,
          keywords: [],
          source: 'manual',
        });
        clearDraft();
        navigate(`/dream/${newId}`, { replace: true, state: { from: '/' } });
      }
    } finally {
      setSaving(false);
    }
  }

  if (!ready) {
    return (
      <main className="page">
        <p className="empty">加载中…</p>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="top-bar">
        <Link
          className="icon-btn"
          to={isEdit ? `/dream/${id}` : '/'}
          state={isEdit ? navState : undefined}
          aria-label="返回"
        >
          ←
        </Link>
        <h1>{isEdit ? '编辑梦境' : '记一个梦'}</h1>
      </div>

      <div className="field">
        <label htmlFor="date">日期</label>
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="title">标题（可选）</label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="例如：追不上的列车"
        />
      </div>

      <div className="field">
        <label htmlFor="body">梦境内容</label>
        <textarea
          id="body"
          value={bodyRaw}
          onChange={(e) => setBodyRaw(e.target.value)}
          placeholder="想到什么写什么，碎片也没关系…"
          autoFocus={!isEdit}
        />
      </div>

      <div className="field">
        <label>情绪</label>
        <div className="choice-row">
          {MOOD_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              className={moodChoiceClass(m, mood.includes(m))}
              onClick={() => toggleMood(m)}
            >
              {MOOD_LABELS[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>清晰度</label>
        <div className="choice-row">
          {CLARITY_OPTIONS.map((c) => (
            <button
              key={c}
              type="button"
              className={clarityChoiceClass(c, clarity === c)}
              onClick={() => setClarity(clarity === c ? undefined : c)}
            >
              {CLARITY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      {!isEdit && (
        <p className="empty" style={{ paddingTop: 0 }}>
          草稿会自动保存在本机，中途离开也不怕丢。
        </p>
      )}

      <div className="btn-row">
        <button
          type="button"
          className="btn primary"
          disabled={!canSave || saving}
          onClick={() => void handleSave()}
        >
          {saving ? '保存中…' : '保存'}
        </button>
      </div>
    </main>
  );
}
