import { useMemo, useRef, useState } from 'react';
import { notify } from '../utils/notify';
import { reorderIds } from '../utils/reorder';
import { useFlip } from '../hooks/useFlip';
import Emoji from '../components/ui/Emoji';
import TextInput from '../components/ui/TextInput';
import Tabs from '../components/ui/Tabs';
import Fab from '../components/ui/Fab';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import SwipeableItem from '../components/ui/SwipeableItem';
import { TableSkeleton } from '../components/ui/Skeleton';
import CategoryFormModal from '../components/CategoryFormModal';
import { useData } from '../contexts/DataContext';
import { useI18n } from '../i18n';
import { useSessionState } from '../hooks/useSessionState';
import { getCategoryEmoji } from '../utils/categoryEmoji';

export default function CategoriesPage() {
  const { t } = useI18n();
  const { categories, transactions, deleteCategory, reorderCategories, loading } = useData();
  // Remembered across page changes (sessionStorage)
  const [tab, setTab] = useSessionState('categories.tab', 'expense');
  const [search, setSearch] = useSessionState('categories.search', '');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [moving, setMoving] = useState(false);
  const gridRef = useRef(null);

  // Every category of the current tab, in the saved order (the same order the form dropdowns use).
  const tabCategories = useMemo(() => categories.filter((c) => c.type === tab), [categories, tab]);

  useFlip(gridRef, tabCategories.map((x) => x.id).join());

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tabCategories.filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [tabCategories, search]);

  // One pass over the transactions instead of one scan per category card.
  const usageByCategory = useMemo(() => {
    const map = new Map();
    transactions.forEach((tx) => map.set(tx.categoryId, (map.get(tx.categoryId) || 0) + 1));
    return map;
  }, [transactions]);

  function openForm(category = null) {
    setEditing(category);
    setFormOpen(true);
  }

  async function handleDelete() {
    const used = usageByCategory.get(deleteTarget.id) || 0;
    if (used > 0) {
      notify.warning(t('cat.inUse', { n: used }));
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      notify.error(t('cat.deleteError'));
    } finally {
      setDeleting(false);
    }
  }

  const canMove = !search.trim(); // order only makes sense on the full list

  async function moveTo(fromId, toId) {
    const ids = reorderIds(tabCategories.map((x) => x.id), fromId, toId);
    if (!ids || moving) return;
    setMoving(true);
    try {
      await reorderCategories(ids);
    } catch {
      notify.error(t('cat.reorderError'));
    } finally {
      setMoving(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <Tabs
          ariaLabel={t('cat.type')}
          value={tab}
          onChange={setTab}
          options={[
            { id: 'expense', label: t('cat.expenseTab'), icon: 'arrow_downward', tone: 'expense' },
            { id: 'income', label: t('cat.incomeTab'), icon: 'arrow_upward', tone: 'income' },
          ]}
        />

      <TextInput icon="search" label={t('cat.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      {loading ? (
        <TableSkeleton />
      ) : list.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-low">
          {search.trim() ? (
            <EmptyState icon="search_off" text={t('cat.noMatch', { q: search.trim() })} action={{ label: t('common.clearSearch'), onClick: () => setSearch('') }} />
          ) : (
            <EmptyState icon="category" text={t('cat.empty')} action={{ label: t('cat.addShort'), onClick: () => openForm() }} />
          )}
        </div>
      ) : (
        <>
          <p className="px-1 text-body-sm text-on-surface-variant">{t('common.swipeReorderHint')}</p>
          <div ref={gridRef} className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c, idx) => (
              <SwipeableItem key={c.id} reorderId={c.id} onReorder={canMove && list.length > 1 ? moveTo : undefined} className="animate-slide-up" style={{ animationDelay: `${Math.min(idx * 30, 300)}ms` }} onEdit={() => openForm(c)} onDelete={() => setDeleteTarget(c)}>
                <div className="flex h-full items-center gap-3 rounded-2xl bg-surface-container-low p-3 transition-colors duration-200 hover:bg-surface-container">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: `${c.color}26`, color: c.color }}>
                    <Emoji size={24}>{getCategoryEmoji(c)}</Emoji>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="wrap-any text-title-sm text-on-surface">{c.name}</p>
                    <p className="text-body-sm text-on-surface-variant">{t('cat.usage', { n: usageByCategory.get(c.id) || 0 })}</p>
                  </div>
                </div>
              </SwipeableItem>
            ))}
          </div>
        </>
      )}

      <Fab label={t('cat.add')} onClick={() => openForm()} />

      <CategoryFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        editing={editing}
        defaultType={tab}
      />
      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} loading={deleting} message={t('cat.confirmDelete', { name: deleteTarget?.name || '' })} />
    </div>
  );
}
