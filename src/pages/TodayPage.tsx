import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../db';
import type { Dream } from '../types';
import { CLARITY_LABELS, MOOD_LABELS, clarityTagClass, moodChipClass } from '../types';
import { formatTime, previewText, todayKey } from '../utils/date';

export function TodayPage() {
  const today = todayKey();
  const [dreams, setDreams] = useState<Dream[] | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => {
      void db.dreams
        .where('date')
        .equals(today)
        .reverse()
        .sortBy('createdAt')
        .then((rows) => {
          if (alive) setDreams(rows);
        });
    };
    load();
    window.addEventListener('focus', load);
    return () => {
      alive = false;
      window.removeEventListener('focus', load);
    };
  }, [today]);

  return (
    <main className="page">
      <p className="brand">梦笺</p>
      <p className="lede">记梦如笺，醒来先落一笔。</p>

      <Link className="hero-cta" to="/dream/new">
        记一个梦
      </Link>

      <h2 className="section-title">今日</h2>
      {!dreams ? (
        <p className="empty">加载中…</p>
      ) : dreams.length === 0 ? (
        <p className="empty">今天还没有记录。点上面，写下一星半点也好。</p>
      ) : (
        <div className="card-list">
          {dreams.map((dream) => (
            <Link
              key={dream.id}
              className="dream-card"
              to={`/dream/${dream.id}`}
              state={{ from: '/' }}
            >
              <h3>{dream.title?.trim() || '无题'}</h3>
              <p>{previewText(dream.bodyRaw || '（尚未填写内容）')}</p>
              <div className="meta-row">
                <span className="chip muted">{formatTime(dream.createdAt)}</span>
                {dream.clarity && (
                  <span className={clarityTagClass(dream.clarity)}>
                    {CLARITY_LABELS[dream.clarity]}
                  </span>
                )}
                {dream.mood.slice(0, 3).map((m) => (
                  <span key={m} className={moodChipClass(m)}>
                    {MOOD_LABELS[m]}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
