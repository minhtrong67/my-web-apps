import { useMemo, useRef, useState } from 'react';
import { notify } from '../utils/notify';
import { reorderIds } from '../utils/reorder';
import { useFlip } from '../hooks/useFlip';
import Chip from '../components/ui/Chip';
import IconButton from '../components/ui/IconButton';
import SegmentedButton from '../components/ui/SegmentedButton';
import TextInput from '../components/ui/TextInput';
import Fab from '../components/ui/Fab';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import SwipeableItem from '../components/ui/SwipeableItem';
import { TableSkeleton } from '../components/ui/Skeleton';
import CafeShopCard from '../components/CafeShopCard';
import CafeShopFormModal from '../components/CafeShopFormModal';
import { useData } from '../contexts/DataContext';
import { useI18n } from '../i18n';
import { useSessionState } from '../hooks/useSessionState';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { normalizeText } from '../utils/cafe';

export default function CafeShopsPage() {
  const { t } = useI18n();
  const { cafeShops, reorderCafeShops, cafeLogs, deleteCafeShop, cafeLoading } = useData();
  const [search, setSearch] = useSessionState('cafeShops.search', '');
  const [filters, setFilters] = useSessionState('cafeShops.filters', { sort: 'custom', minRating: 0, hasMap: false, hasPhoto: false });
  const [view, setView] = useLocalStorage('qlct:cafeShops.view', 'grid');
  const [moving, setMoving] = useState(false);
  const gridRef = useRef(null);
  useFlip(gridRef, cafeShops.map((x) => x.id).join());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const usage = useMemo(() => {
    const m = new Map();
    cafeLogs.forEach((l) => l.shopId && m.set(l.shopId, (m.get(l.shopId) || 0) + 1));
    return m;
  }, [cafeLogs]);

  const filtersActive = filters.minRating > 0 || filters.hasMap || filters.hasPhoto;

  const list = useMemo(() => {
    const q = normalizeText(search);
    const out = cafeShops.filter(
      (s) =>
        (!q || normalizeText(`${s.name} ${s.address || ''}`).includes(q)) &&
        (!filters.minRating || (s.rating || 0) >= filters.minRating) &&
        (!filters.hasMap || !!s.mapUrl) &&
        (!filters.hasPhoto || !!s.imageUrl),
    );
    if (filters.sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
    else if (filters.sort === 'visits') out.sort((a, b) => (usage.get(b.id) || 0) - (usage.get(a.id) || 0));
    else if (filters.sort === 'rating') out.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return out;
  }, [cafeShops, search, filters, usage]);

  // Order only makes sense on the full list in its own order
  const canMove = !search.trim() && !filtersActive && filters.sort === 'custom';

  async function moveTo(fromId, toId) {
    const ids = reorderIds(cafeShops.map((x) => x.id), fromId, toId);
    if (!ids || moving) return;
    setMoving(true);
    try {
      await reorderCafeShops(ids);
    } catch {
      notify.error(t('cafe.reorderError'));
    } finally {
      setMoving(false);
    }
  }

  function openForm(shop = null) {
    setEditing(shop);
    setFormOpen(true);
  }

  async function handleDelete() {
    const used = usage.get(deleteTarget.id) || 0;
    if (used > 0) {
      notify.warning(t('cafe.shopInUse', { n: used }));
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    try {
      await deleteCafeShop(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      notify.error(t('cafe.deleteError'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <TextInput icon="search" label={t('cafe.shopSearch')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="no-scrollbar -mx-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <Chip icon="star" selected={filters.minRating === 4} onClick={() => setFilters((f) => ({ ...f, minRating: f.minRating === 4 ? 0 : 4 }))}>
              {t('cafe.filter.rating4')}
            </Chip>
            <Chip icon="star" selected={filters.minRating === 5} onClick={() => setFilters((f) => ({ ...f, minRating: f.minRating === 5 ? 0 : 5 }))}>
              {t('cafe.filter.rating5')}
            </Chip>
            <Chip icon="map" selected={filters.hasMap} onClick={() => setFilters((f) => ({ ...f, hasMap: !f.hasMap }))}>
              {t('cafe.filter.map')}
            </Chip>
            <Chip icon="image" selected={filters.hasPhoto} onClick={() => setFilters((f) => ({ ...f, hasPhoto: !f.hasPhoto }))}>
              {t('cafe.filter.photo')}
            </Chip>
          </div>
          <div className="flex shrink-0 items-center rounded-full bg-surface-container p-0.5" role="group" aria-label={t('cafe.viewLabel')}>
            <IconButton icon="grid_view" label={t('cafe.view.grid')} variant={view === 'grid' ? 'tonal' : 'standard'} onClick={() => setView('grid')} />
            <IconButton icon="view_list" label={t('cafe.view.list')} variant={view === 'list' ? 'tonal' : 'standard'} onClick={() => setView('list')} />
          </div>
        </div>
        <SegmentedButton
          ariaLabel={t('cafe.sortLabel')}
          value={filters.sort}
          onChange={(sort) => setFilters((f) => ({ ...f, sort }))}
          options={['custom', 'name', 'visits', 'rating'].map((id) => ({ id, label: t(`cafe.sort.${id}`) }))}
        />
      </div>

      {cafeLoading ? (
        <TableSkeleton />
      ) : list.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-low">
          {search.trim() || filtersActive ? (
            <EmptyState
              icon="search_off"
              text={search.trim() ? t('cafe.noMatch', { q: search.trim() }) : t('cafe.noMatchFilters')}
              action={{ label: t('cafe.filter.clear'), onClick: () => { setSearch(''); setFilters((f) => ({ ...f, minRating: 0, hasMap: false, hasPhoto: false })); } }}
            />
          ) : (
            <EmptyState icon="storefront" text={t('cafe.shopEmpty')} action={{ label: t('cafe.shopAdd'), onClick: () => openForm() }} />
          )}
        </div>
      ) : (
        <>
          <p className="px-1 text-body-sm text-on-surface-variant">{canMove ? t('common.swipeReorderHint') : t('common.swipeHint')}</p>
          <div ref={gridRef} className={view === 'list' ? 'grid grid-cols-1 gap-2' : 'grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3'}>
            {list.map((s, idx) => (
              <SwipeableItem key={s.id} reorderId={s.id} onReorder={canMove && list.length > 1 ? moveTo : undefined} rounded={view === 'list' ? 'rounded-2xl' : 'rounded-3xl'} className="animate-slide-up" style={{ animationDelay: `${Math.min(idx * 30, 300)}ms` }} onEdit={() => openForm(s)} onDelete={() => setDeleteTarget(s)}>
                <CafeShopCard
                  shop={s}
                  visits={usage.get(s.id) || 0}
                  layout={view === 'list' ? 'row' : 'card'}
                  onEdit={() => openForm(s)}
                />
              </SwipeableItem>
            ))}
          </div>
        </>
      )}

      <Fab label={t('cafe.shopAdd')} onClick={() => openForm()} />

      <CafeShopFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        editing={editing}
      />
      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} loading={deleting} message={t('cafe.shopConfirmDelete', { name: deleteTarget?.name || '' })} />
    </div>
  );
}
