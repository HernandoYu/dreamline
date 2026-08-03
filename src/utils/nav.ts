/** 从列表进详情时带上，详情返回用 */
export type DreamListFrom = '/' | '/timeline';

export type DreamLocationState = {
  from?: DreamListFrom;
};

export function resolveDreamBackTo(state: unknown): DreamListFrom {
  const from = (state as DreamLocationState | null | undefined)?.from;
  if (from === '/timeline') return '/timeline';
  return '/';
}
