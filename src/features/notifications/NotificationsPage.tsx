import { useNavigate } from "react-router";
import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { InfoNote } from "@/components/InfoNote";
import { Item, ItemList } from "@/components/ItemList";
import { showError } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { VisuallyHidden } from "@/components/VisuallyHidden";
import { useDataStore } from "@/data/stores/dataStore";
import { deliveredTo, heldCount } from "@/domain/notifications";
import { formatDate, formatMinutes, toLocalTime } from "@/domain/time";
import type { AppNotification } from "@/domain/types";
import { markAsRead } from "./service";
import styles from "./NotificationsPage.module.css";

export function NotificationsPage() {
  const data = useDataStore((state) => state.data);
  const { inboxKey, now, zone, unread } = useShell();
  const navigate = useNavigate();
  const items = inboxKey ? deliveredTo(data, inboxKey, now) : [];
  const held = inboxKey ? heldCount(data, inboxKey, now) : 0;
  usePageHeader("Notifications", held ? `${held} held until your quiet hours end.` : "Reminders, replies and news.");

  const read = (id?: string): boolean => {
    const result = markAsRead(id);
    if (!result.ok) showError(result);
    return result.ok;
  };
  const actionFor = ({ id, title, linkTo, read: isRead }: AppNotification) => {
    if (linkTo)
      return (
        <Button
          aria-label={`Open ${title}`}
          onClick={() => {
            if (read(id)) void navigate(linkTo);
          }}
        >
          Open
        </Button>
      );
    if (isRead) return <span className="muted">Read</span>;
    return (
      <Button
        aria-label={`Mark as read: ${title}`}
        onClick={() => {
          read(id);
        }}
      >
        Mark as read
      </Button>
    );
  };
  return (
    <PageGrid>
      <Panel>
        <div className={styles.top}>
          <h2>
            Inbox <InfoNote note="push" />
          </h2>
          {unread > 0 && (
            <Button
              onClick={() => {
                read();
              }}
            >
              Mark all as read
            </Button>
          )}
        </div>
        {items.length === 0 && <p>Nothing yet. Reminders, badges, replies and announcements arrive here.</p>}
        <ItemList>
          {items.map((item) => {
            const time = toLocalTime(item.deliverAt ?? item.createdAt, zone);
            return (
              <Item key={item.id} marked={!item.read} action={actionFor(item)}>
                <strong>
                  {!item.read && <VisuallyHidden>Unread: </VisuallyHidden>}
                  {item.title}
                </strong>
                <span>{item.body}</span>
                <span className="muted small">
                  {formatDate(time, true)}, {formatMinutes(time.minuteOfDay)}
                </span>
              </Item>
            );
          })}
        </ItemList>
      </Panel>
    </PageGrid>
  );
}
