import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Field, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { Item, ItemList } from "@/components/ItemList";
import { showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { formatDate, toLocalTime } from "@/domain/time";
import styles from "./announcements.module.css";
import { sendAnnouncement } from "./service";

const peopleText = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;

/** For one company, or for everyone when a Platform admin opens it. */
export function AnnouncementsPage() {
  const { role, company, zone } = useShell();
  const announcements = useDataStore((state) => state.data.announcements);
  const scope = role === "super" ? "all" : company.id;
  usePageHeader("Announcements", `Goes to every employee ${scope === "all" ? "on WorkWell" : `at ${company.name}`}.`);
  const sent = announcements.filter((item) => item.scope === scope);
  return (
    <PageGrid key={scope}>
      <NewAnnouncement />
      <Panel span={6}>
        <h2>Sent</h2>
        {sent.length === 0 && <p>Nothing sent yet.</p>}
        <ItemList>
          {sent.map(({ id, title, body, sentAt, recipients }) => (
            <Item key={id}>
              <strong>{title}</strong>
              <p className={styles.body}>{body}</p>
              <span className="muted small">
                {formatDate(toLocalTime(sentAt, zone))}, to {peopleText(recipients)}
              </span>
            </Item>
          ))}
        </ItemList>
      </Panel>
    </PageGrid>
  );
}

function NewAnnouncement() {
  const { form, field } = useForm({
    save: (valueOf) => sendAnnouncement({ title: valueOf("title"), body: valueOf("body") }),
    onSaved({ recipients }, element) {
      showSuccess(`Sent to ${peopleText(recipients)}`);
      element.reset();
    },
  });
  return (
    <Panel span={6}>
      <h2>
        New announcement <InfoNote note="push" />
      </h2>
      <form {...form} className={styles.form}>
        <Field label="Title" maxLength={80} autoComplete="off" {...field("title")} />
        <TextArea label="Message" {...field("body")} />
        <Button type="submit" variant="primary">
          Send announcement
        </Button>
      </form>
    </Panel>
  );
}
