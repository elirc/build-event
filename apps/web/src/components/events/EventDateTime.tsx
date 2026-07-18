import { formatInTimeZone } from 'date-fns-tz';

export function EventDateTime({ startsAt, timezone }: { startsAt: string | Date; timezone: string }) {
  const date = new Date(startsAt);
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const eventTime = formatInTimeZone(date, timezone, 'EEEE, MMMM d, yyyy · h:mm a zzz');
  const localTime = formatInTimeZone(date, userTimezone, 'h:mm a zzz');
  const isDifferentTimezone = timezone !== userTimezone;

  return (
    <div>
      <p className="font-semibold">{eventTime}</p>
      {isDifferentTimezone && <p className="text-sm text-ink/60">{localTime} your time</p>}
    </div>
  );
}
