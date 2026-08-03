import { db } from '../db';
import {
  MOOD_LABELS,
  CLARITY_LABELS,
  LINK_TYPE_LABELS,
  getUserSummary,
} from '../types';

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportJson() {
  const [dreams, links, threads, interpretSessions, settings] =
    await Promise.all([
      db.dreams.orderBy('createdAt').toArray(),
      db.links.toArray(),
      db.threads.toArray(),
      db.interpretSessions.toArray(),
      db.settings.toArray(),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    version: 2,
    dreams,
    links,
    threads,
    interpretSessions,
    settings,
  };

  downloadBlob(
    'dreamline-' + payload.exportedAt.slice(0, 10) + '.json',
    new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    }),
  );
}

export async function exportMarkdown() {
  const dreams = await db.dreams.orderBy('date').reverse().toArray();
  const links = await db.links.toArray();
  const sessions = await db.interpretSessions.toArray();

  const parts: string[] = ['# 梦笺导出\n'];

  for (const dream of dreams) {
    const title = dream.title?.trim() || '无题';
    parts.push('## ' + dream.date + ' · ' + title + '\n');
    if (dream.mood.length) {
      parts.push(
        '情绪：' + dream.mood.map((m) => MOOD_LABELS[m]).join('、'),
      );
    }
    if (dream.clarity) {
      parts.push('清晰度：' + CLARITY_LABELS[dream.clarity]);
    }
    parts.push('');
    parts.push(dream.bodyRaw.trim() || '（空）');
    parts.push('');

    const related = links.filter(
      (l) => l.fromDreamId === dream.id || l.toDreamId === dream.id,
    );
    if (related.length) {
      parts.push('### 关联');
      for (const link of related) {
        const otherId =
          link.fromDreamId === dream.id ? link.toDreamId : link.fromDreamId;
        const other = dreams.find((d) => d.id === otherId);
        parts.push(
          '- [' +
            LINK_TYPE_LABELS[link.type] +
            '] ' +
            (other?.date ?? '') +
            ' ' +
            (other?.title || other?.bodyRaw.slice(0, 24) || otherId),
        );
      }
      parts.push('');
    }

    const dreamSessions = sessions.filter((s) => s.dreamId === dream.id);
    for (const session of dreamSessions) {
      parts.push('### 解析问答');
      for (const msg of session.messages) {
        const who = msg.role === 'system' ? '问' : '答';
        parts.push('**' + who + '**：' + msg.content);
      }
      const userSummary = getUserSummary(session);
      if (userSummary) {
        parts.push('**我的想法**：' + userSummary);
      }
      if (session.aiSummary) {
        parts.push('**AI 对照小结**：' + session.aiSummary);
      }
      parts.push('');
    }

    parts.push('---\n');
  }

  downloadBlob(
    'dreamline-' + new Date().toISOString().slice(0, 10) + '.md',
    new Blob([parts.join('\n')], { type: 'text/markdown;charset=utf-8' }),
  );
}