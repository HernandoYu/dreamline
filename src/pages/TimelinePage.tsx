import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../db';
import type { Dream } from '../types';
import { CLARITY_LABELS, MOOD_LABELS, clarityTagClass, moodChipClass } from '../types';
import { formatDateLabel, formatTime, previewText } from '../utils/date';

export function TimelinePage() {
  const [dreams, setDreams] = useState<Dream[] | null>(null);

  useEffect(() => {
    let alive = true;
    void db.dreams
      .orderBy('date')
      .reverse()
      .toArray()
      .then((rows) => {
        if (alive) {
          rows.sort((a, b) => {
            if (a.date === b.date) return b.createdAt - a.createdAt;
            return a.date < b.date ? 1 : -1;
          });
          setDreams(rows);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const groups = useMemo(() => {
    if (!dreams) return [];
    const map = new Map<string, Dream[]>();
    for (const dream of dreams) {
      const list = map.get(dream.date) ?? [];
      list.push(dream);
      map.set(dream.date, list);
    }
    return [...map.entries()];
  }, [dreams]);

  return (
    <main className="page">
      <div className="top-bar">
        <h1>时间线</h1>
      </div>
      <p className="lede" style={{ marginTop: -8, marginBottom: 20 }}>
        按日期回看，把散落的梦一点点捡起来。
      </p>

      {!dreams ? (
        <p className="empty">加载中…</p>
      ) : groups.length === 0 ? (
        <p className="empty">还没有记录。从「今日」开始写下第一个梦吧。</p>
      ) : (
        groups.map(([date, items]) => (
          <section key={date} className="timeline-day">
            <h2>{formatDateLabel(date)}</h2>
            <div className="card-list">
              {items.map((dream) => (
                <Link
                  key={dream.id}
                  className="dream-card"
                  to={`/dream/${dream.id}`}
                  state={{ from: '/timeline' }}
                >
                  <h3>{dream.title?.trim() || '无题'}</h3>
                  <p>{previewText(dream.bodyRaw || '（空）')}</p>
                  <div className="meta-row">
                    <span className="chip muted">
                      {formatTime(dream.createdAt)}
                    </span>
                    {dream.clarity && (
                      <span className={clarityTagClass(dream.clarity)}>
                        {CLARITY_LABELS[dream.clarity]}
                      </span>
                    )}
                    {dream.mood.slice(0, 2).map((m) => (
                      <span key={m} className={moodChipClass(m)}>
                        {MOOD_LABELS[m]}
                      </span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </main>
  );
}
