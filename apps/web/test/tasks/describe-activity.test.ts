/** Tests the sentences of a task's history. */
import { createInstance } from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ActivityEntry } from '@zensuite/contracts';
import { describeActivity } from '../../src/features/tasks/detail/describe-activity.ts';
import { createFormatters } from '../../src/i18n/create-formatters.ts';
import english from '../../src/i18n/en.json';
import { mira } from './sample-task.ts';

const i18n = createInstance();
beforeAll(() => i18n.init({ lng: 'en', resources: { en: { translation: english } } }));

function describeChange(
  field: ActivityEntry['field'],
  before: string | null,
  after: string | null,
) {
  const entry = { id: '1', actor: mira, field, before, after, createdAt: '2026-07-01T08:00:00Z' };
  return describeActivity(entry, i18n.t, createFormatters('en', 'Europe/Tirane'));
}

describe('describeActivity', () => {
  it.each<[ActivityEntry['field'], string | null, string | null, string]>([
    ['created', null, null, 'created the task'],
    ['status', 'To do', 'Done', 'changed status from To do to Done'],
    ['priority', 'low', 'urgent', 'changed priority from Low to Urgent'],
    ['estimate', null, '90', 'set estimate to 1h 30m'],
    ['assignee', 'Mira Leka', null, 'removed Mira Leka from assignee'],
    ['description', null, null, 'edited description'],
    ['priority', 'low', 'an old value', 'changed priority from Low to an old value'],
  ])('describes %s', (field, before, after, sentence) => {
    expect(describeChange(field, before, after)).toBe(sentence);
  });

  it('writes dates in words', () => {
    expect(describeChange('due_date', null, '2026-07-09')).toContain('Jul 9');
  });
});
