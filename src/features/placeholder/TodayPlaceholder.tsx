import type { PageInfo } from "@/app/navigation";
import { useShell } from "@/app/shell/useShell";
import { greetingFor } from "@/domain/greeting";
import { formatClock, weekdayOf } from "@/domain/time";
import { PlaceholderPage } from "./PlaceholderPage";

/** The title and subtitle are real. The panels come in phase 6. */
export function TodayPlaceholder({ page }: { page: PageInfo }) {
  const { local, profile, wellnessDay } = useShell();
  if (!profile || !wellnessDay) return <PlaceholderPage page={page} />;
  const start = formatClock(profile.dayStart);
  return (
    <PlaceholderPage
      page={{
        ...page,
        title: greetingFor(local.minuteOfDay, profile.shift, profile.name),
        subtitle: `Your day began at ${start} on ${weekdayOf(wellnessDay)}. Everything until ${start} next counts towards it.`,
      }}
    />
  );
}
