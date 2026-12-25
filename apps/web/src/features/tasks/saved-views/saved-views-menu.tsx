/** Opens saved views of a project, saves the current one and removes old ones. */
import { useQuery } from '@tanstack/react-query';
import { useMatchRoute, useNavigate } from '@tanstack/react-router';
import { Bookmark } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { taskViews, type ProjectDetail, type SavedView } from '@zensuite/contracts';
import { Button, iconSize, Popover, useToast } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../../api/api-error.ts';
import { useCurrentUser } from '../../../api/current-user.ts';
import { readViewSearch } from '../views/view-search.ts';
import { SaveViewDialog } from './save-view-dialog.tsx';
import { savedViewsQuery, useRemoveView, useSaveView } from './saved-views-api.ts';
import { ViewList } from './view-list.tsx';

function useRemoveWithUndo(projectKey: string) {
  const { t } = useTranslation();
  const showToast = useToast();
  const saveView = useSaveView(projectKey);
  const removeView = useRemoveView(projectKey);
  return (view: SavedView) => {
    removeView.mutate(view.id, {
      onSuccess: () =>
        showToast({
          text: t('views.removed', { name: view.name }),
          action: { label: t('common.undo'), onSelect: () => saveView.mutate(view) },
        }),
      onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
    });
  };
}

export function SavedViewsMenu({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const { id: userId } = useCurrentUser();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { data: views = [] } = useQuery(savedViewsQuery(project.key));
  const remove = useRemoveWithUndo(project.key);

  const currentView =
    taskViews.find((view) => matchRoute({ to: `/projects/$projectKey/${view}` })) ?? 'board';

  function open({ view, search }: SavedView) {
    setIsOpen(false);
    void navigate({
      to: `/projects/$projectKey/${view}`,
      params: { projectKey: project.key },
      search: readViewSearch(search),
    });
  }

  const listProps = {
    canRemove: (view: SavedView) => view.owner.id === userId || project.permissions.manage,
    onOpen: open,
    onRemove: remove,
  };
  return (
    <>
      <Popover
        label={t('views.saved')}
        align="end"
        open={isOpen}
        onOpenChange={setIsOpen}
        trigger={
          <Button aria-label={t('views.saved')}>
            <Bookmark aria-hidden size={iconSize.small} />
            <span className="hidden sm:inline">{t('views.saved')}</span>
          </Button>
        }
      >
        <div className="w-72 p-1">
          {views.length === 0 && <p className="px-2 py-3 text-ink-muted">{t('views.noneSaved')}</p>}
          <ViewList
            title={t('views.mine')}
            views={views.filter(({ isShared }) => !isShared)}
            {...listProps}
          />
          <ViewList
            title={t('views.shared')}
            views={views.filter(({ isShared }) => isShared)}
            {...listProps}
          />
          <div className="mt-1 border-t border-line pt-1">
            <Button
              variant="quiet"
              className="w-full justify-start"
              onClick={() => {
                setIsOpen(false);
                setIsSaving(true);
              }}
            >
              {t('views.save')}
            </Button>
          </div>
        </div>
      </Popover>
      {isSaving && (
        <SaveViewDialog project={project} view={currentView} onClose={() => setIsSaving(false)} />
      )}
    </>
  );
}
