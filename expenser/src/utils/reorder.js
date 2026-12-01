/** New id order after dragging `fromId` onto `toId`: the dragged item takes the target's position. */
export function reorderIds(ids, fromId, toId) {
  const list = ids.map(String);
  const from = list.indexOf(String(fromId));
  const to = list.indexOf(String(toId));
  if (from < 0 || to < 0 || from === to) return null;
  const [moved] = list.splice(from, 1);
  list.splice(to, 0, moved);
  return list;
}
