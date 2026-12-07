import { t } from '../i18n';

/** Display name of a workout: the routine title if it has one, else the plan session name. */
export function sessionName(s: { sessionKey: string; title?: string }): string {
  return s.title ?? t(`sessions.${s.sessionKey}`);
}
