/** Who works in a project, and what each person may do there. */
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { projectRoles, type ProjectDetail } from '@zensuite/contracts';
import { Avatar, IconButton, iconSize, Select } from '@zensuite/ui';
import { PersonField } from '../../components/person-field.tsx';
import { useProjectMembers } from './project-settings-api.ts';

export function MembersSettings({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const { setRole, remove } = useProjectMembers(project.key);
  const canEdit = project.permissions.manage;
  const roleOptions = projectRoles.map((role) => ({
    value: role,
    label: t(`projects.roles.${role}`),
  }));

  return (
    <section className="flex flex-col gap-3 border-t border-line py-6">
      <div>
        <h2 className="text-lg font-semibold">{t('projectSettings.members')}</h2>
        <p className="max-w-prose text-ink-muted">{t('projectSettings.membersDescription')}</p>
      </div>
      <ul className="flex max-w-2xl flex-col">
        {project.members.map((member) => (
          <li
            key={member.id}
            className="flex min-h-row items-center gap-3 border-b border-line py-1"
          >
            <Avatar fullName={member.fullName} />
            <span className="min-w-0 flex-1 truncate">{member.fullName}</span>
            {/* The project always has one lead: making someone else the lead replaces them. */}
            {canEdit && member.role !== 'lead' ? (
              <>
                <Select
                  aria-label={t('projectSettings.roleOf', { name: member.fullName })}
                  value={member.role}
                  options={roleOptions}
                  onValueChange={(role) => setRole.mutate({ userId: member.id, role })}
                  className="max-w-36"
                />
                <IconButton
                  label={t('projectSettings.remove', { name: member.fullName })}
                  icon={<X aria-hidden size={iconSize.small} />}
                  onClick={() => remove.mutate(member.id)}
                />
              </>
            ) : (
              <span className="px-3 text-ink-muted">{t(`projects.roles.${member.role}`)}</span>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <PersonField
          label={t('projectSettings.addMember')}
          placeholder={t('projectSettings.choosePerson')}
          excludedIds={project.members.map(({ id }) => id)}
          onChange={({ id }) => setRole.mutate({ userId: id, role: 'contributor' })}
        />
      )}
    </section>
  );
}
