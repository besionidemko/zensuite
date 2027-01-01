/** Loads and saves the company's rules for time, its calendars and everyone's working hours. */
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type {
  HolidayCalendar,
  SaveHolidayCalendar,
  SaveTimeSettings,
  TimeSettings,
  WorkSchedule,
} from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { TIME_KEY } from '../../api/time.ts';

const SETTINGS_KEY = ['time-settings'] as const;
export const SCHEDULES_KEY = [...SETTINGS_KEY, 'schedules'] as const;
const CALENDARS_PATH = '/time-settings/holiday-calendars';

export const timeSettingsQuery = queryOptions({
  queryKey: [...SETTINGS_KEY, 'rules'],
  queryFn: ({ signal }) => fetchData<TimeSettings>('/time-settings', { signal }),
});

export const calendarsQuery = queryOptions({
  queryKey: [...SETTINGS_KEY, 'calendars'],
  queryFn: async ({ signal }) => {
    const { items } = await fetchData<{ items: HolidayCalendar[] }>(CALENDARS_PATH, { signal });
    return items;
  },
});

/** Every setting changes what weeks look like, so both load again. */
function useSettingsMutation<Input>(send: (input: Input) => Promise<unknown>) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: () => showToast({ text: t('timeSettings.saved') }),
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: SETTINGS_KEY }),
        queryClient.invalidateQueries({ queryKey: TIME_KEY }),
      ]),
  });
}

export const useSaveTimeSettings = () =>
  useSettingsMutation((body: SaveTimeSettings) =>
    sendCommand('/time-settings', { method: 'PUT', body }),
  );

/** A calendar that exists already comes with its id and version. */
export type CalendarChange = SaveHolidayCalendar & { id?: string; version?: number };

export const useSaveCalendar = () =>
  useSettingsMutation(({ id, ...body }: CalendarChange) =>
    id
      ? sendCommand(`${CALENDARS_PATH}/${id}`, { method: 'PUT', body })
      : sendCommand(CALENDARS_PATH, { method: 'POST', body }),
  );

export const useDeleteCalendar = () =>
  useSettingsMutation((id: string) => sendCommand(`${CALENDARS_PATH}/${id}`, { method: 'DELETE' }));

export const useSaveSchedule = () =>
  useSettingsMutation(({ personId, ...body }: WorkSchedule & { personId: string }) =>
    sendCommand(`/time-settings/schedules/${personId}`, { method: 'PUT', body }),
  );
