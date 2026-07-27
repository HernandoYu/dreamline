import { useEffect, useState } from 'react';
import { db } from '../db';
import type { Dream, LinkType } from '../types';
import { LINK_TYPE_LABELS } from '../types';
import { createId } from '../utils/id';
import { formatDateLabel, previewText } from '../utils/date';

interface Props {
  currentDreamId: string;
  onClose: () => void;
  onLinked: () => void;
}

export function LinkDreamModal({
  currentDreamId,
  onClose,
  onLinked,
}: Props) {
  const [candidates, setCandidates] = useState<Dream[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [type, setType] = useState<LinkType>('theme');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const all = await db.dreams.orderBy('createdAt').reverse().toArray();
      setCandidates(all.filter((d) => d.id !== currentDreamId));
    })();
  }, [currentDreamId]);

  async function save() {
    if (!selectedId || saving) return;
    setSaving(true);
    try {
      await db.links.add({
        id: createId('link'),
        fromDreamId: currentDreamId,
        toDreamId: selectedId,
        type,
        note: note.trim() || undefined,
        createdAt: Date.now(),
      });
      onLinked();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="link-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="link-modal-title">关联梦境</h2>
        <p className="hint" style={{ marginTop: 0, color: 'var(--muted)' }}>
          选择一条历史梦境，串成一条线。
        </p>

        <div className="field">
          <label>关联类型</label>
          <div className="choice-row">
            {(Object.keys(LINK_TYPE_LABELS) as LinkType[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`choice${type === key ? ' on' : ''}`}
                onClick={() => setType(key)}
              >
                {LINK_TYPE_LABELS[key]}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>选择梦境</label>
          {candidates.length === 0 ? (
            <p className="empty" style={{ padding: 0 }}>
              还没有其他梦境可关联。
            </p>
          ) : (
            <div className="pick-list">
              {candidates.map((dream) => (
                <button
                  key={dream.id}
                  type="button"
                  className={`pick-item${selectedId === dream.id ? ' on' : ''}`}
                  onClick={() => setSelectedId(dream.id)}
                >
                  <strong>
                    {formatDateLabel(dream.date)} ·{' '}
                    {dream.title?.trim() || '无题'}
                  </strong>
                  <div style={{ color: 'var(--muted)', marginTop: 4 }}>
                    {previewText(dream.bodyRaw || '（空）', 48)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <label>备注（可选）</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：同一座车站"
          />
        </div>

        <div className="btn-row">
          <button type="button" className="btn ghost" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!selectedId || saving}
            onClick={() => void save()}
          >
            {saving ? '保存中…' : '建立关联'}
          </button>
        </div>
      </div>
    </div>
  );
}
