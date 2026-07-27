import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LinkDreamModal } from '../components/LinkDreamModal';
import { db } from '../db';
import type { Dream, DreamLink, InterpretSession } from '../types';
import {
  CLARITY_LABELS,
  LINK_TYPE_LABELS,
  MOOD_LABELS,
} from '../types';
import { formatDateLabel, formatTime, previewText } from '../utils/date';

interface RelatedItem {
  link: DreamLink;
  dream: Dream;
}

export function DreamDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dream, setDream] = useState<Dream | null | undefined>(undefined);
  const [related, setRelated] = useState<RelatedItem[]>([]);
  const [sessions, setSessions] = useState<InterpretSession[]>([]);
  const [showLink, setShowLink] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    const current = await db.dreams.get(id);
    setDream(current ?? null);
    if (!current) return;

    const links = await db.links
      .filter((l) => l.fromDreamId === id || l.toDreamId === id)
      .toArray();
    const items: RelatedItem[] = [];
    for (const link of links) {
      const otherId =
        link.fromDreamId === id ? link.toDreamId : link.fromDreamId;
      const other = await db.dreams.get(otherId);
      if (other) items.push({ link, dream: other });
    }
    setRelated(items);

    const list = await db.interpretSessions
      .where('dreamId')
      .equals(id)
      .sortBy('updatedAt');
    setSessions(list.reverse());
  }, [id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handleDelete() {
    if (!id || !dream) return;
    if (!window.confirm('确定删除这条梦境？关联与解析也会一并移除。')) return;
    await db.transaction(
      'rw',
      db.dreams,
      db.links,
      db.interpretSessions,
      async () => {
        await db.dreams.delete(id);
        const links = await db.links
          .filter((l) => l.fromDreamId === id || l.toDreamId === id)
          .toArray();
        await db.links.bulkDelete(links.map((l) => l.id));
        const sess = await db.interpretSessions
          .where('dreamId')
          .equals(id)
          .toArray();
        await db.interpretSessions.bulkDelete(sess.map((s) => s.id));
      },
    );
    navigate('/', { replace: true });
  }

  if (dream === undefined) {
    return (
      <main className="page">
        <p className="empty">加载中…</p>
      </main>
    );
  }

  if (!dream) {
    return (
      <main className="page">
        <p className="empty">找不到这条梦境。</p>
        <Link className="btn ghost" to="/">
          返回今日
        </Link>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="top-bar">
        <button
          type="button"
          className="icon-btn"
          aria-label="返回"
          onClick={() => navigate(-1)}
        >
          ←
        </button>
        <h1>{dream.title?.trim() || '无题'}</h1>
        <Link
          className="icon-btn"
          to={`/dream/${dream.id}/edit`}
          aria-label="编辑"
        >
          ✎
        </Link>
      </div>

      <div className="meta-row">
        <span className="chip muted">{formatDateLabel(dream.date)}</span>
        <span className="chip muted">{formatTime(dream.createdAt)}</span>
        {dream.clarity && (
          <span className="chip">{CLARITY_LABELS[dream.clarity]}</span>
        )}
        {dream.mood.map((m) => (
          <span key={m} className="chip">
            {MOOD_LABELS[m]}
          </span>
        ))}
      </div>

      <p className="detail-body">{dream.bodyRaw || '（空）'}</p>

      <div className="btn-row" style={{ marginTop: 20 }}>
        <button
          type="button"
          className="btn ghost"
          onClick={() => setShowLink(true)}
        >
          关联
        </button>
        <Link className="btn primary" to={`/dream/${dream.id}/interpret`}>
          开始解析
        </Link>
      </div>

      <section className="panel">
        <h2>关联的梦</h2>
        {related.length === 0 ? (
          <p className="hint">还没有关联。可以把相似或接续的梦连起来。</p>
        ) : (
          related.map(({ link, dream: other }) => (
            <Link
              key={link.id}
              className="link-item"
              to={`/dream/${other.id}`}
            >
              <span className="chip">{LINK_TYPE_LABELS[link.type]}</span>{' '}
              <strong>
                {formatDateLabel(other.date)} · {other.title?.trim() || '无题'}
              </strong>
              <div style={{ color: 'var(--muted)', marginTop: 4 }}>
                {previewText(other.bodyRaw || '（空）', 56)}
              </div>
              {link.note && (
                <div style={{ color: 'var(--accent)', marginTop: 4 }}>
                  {link.note}
                </div>
              )}
            </Link>
          ))
        )}
      </section>

      <section className="panel">
        <h2>解析记录</h2>
        <p className="hint">
          这是自我对照笔记，不是专业心理解读或算命。
        </p>
        {sessions.length === 0 ? (
          <p className="hint" style={{ marginBottom: 0 }}>
            还没有解析记录。
          </p>
        ) : (
          sessions.map((session) => (
            <Link
              key={session.id}
              className="session-item"
              to={`/dream/${dream.id}/interpret?session=${session.id}`}
            >
              <strong>
                {session.status === 'done' ? '已完成' : '进行中'} ·{' '}
                {formatTime(session.updatedAt)}
              </strong>
              {session.summary && (
                <div style={{ color: 'var(--muted)', marginTop: 4 }}>
                  {previewText(session.summary, 60)}
                </div>
              )}
            </Link>
          ))
        )}
      </section>

      <div className="btn-row" style={{ marginTop: 18 }}>
        <button
          type="button"
          className="btn danger"
          onClick={() => void handleDelete()}
        >
          删除这条
        </button>
      </div>

      {showLink && (
        <LinkDreamModal
          currentDreamId={dream.id}
          onClose={() => setShowLink(false)}
          onLinked={() => void reload()}
        />
      )}
    </main>
  );
}
