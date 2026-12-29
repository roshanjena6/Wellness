import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { listItemMotion } from "@/components/motion/presets";
import { PageGrid, Panel } from "@/components/Panel";
import { Tag } from "@/components/Tags";
import type { ReportedItem } from "@/domain/community";
import type { Result } from "@/domain/result";
import styles from "./community.module.css";
import { keepContent, liftSuspension, removeContent, suspendAuthor } from "./moderationService";
import { useModeration } from "./useCommunity";

export function ModerationPage() {
  const { items, suspended } = useModeration();
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = (result: Result, message: string) => {
    if (!result.ok) {
      showError(result);
      return;
    }
    showSuccess(message);
    // The row goes away, and its buttons with it.
    heading.current?.focus({ preventScroll: true });
  };
  return (
    <PageGrid>
      <Panel>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          To review
        </h2>
        {items.length === 0 && <p>Nothing to review. Reported posts and comments will appear here.</p>}
        <ul className={styles.posts} aria-label="To review">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <Review key={`${item.postId} ${item.commentId ?? ""}`} item={item} onAnswer={answer} />
            ))}
          </AnimatePresence>
        </ul>
      </Panel>
      {suspended.length > 0 && (
        <Panel>
          <h2>Suspended from the community</h2>
          <ItemList>
            {suspended.map((name) => (
              <Item
                key={name}
                action={
                  <Button
                    aria-label={`Lift suspension: ${name}`}
                    onClick={() => {
                      answer(liftSuspension(name), "Suspension lifted");
                    }}
                  >
                    Lift suspension
                  </Button>
                }
              >
                {name}
              </Item>
            ))}
          </ItemList>
        </Panel>
      )}
    </PageGrid>
  );
}

function Review({ item, onAnswer }: { item: ReportedItem; onAnswer: (result: Result, message: string) => void }) {
  const { displayName, text, reason, commentId } = item;
  const kind = commentId === null ? "post" : "comment";
  const about = `${kind} by ${displayName}`;
  return (
    <motion.li className={styles.post} {...listItemMotion}>
      <Avatar name={displayName} />
      <div>
        <strong>{displayName}</strong>{" "}
        <Tag>
          {kind === "post" ? "Post" : "Comment"}: {reason}
        </Tag>
        <p className={styles.words}>{text}</p>
        <div className={layout.row}>
          <Button
            variant="primary"
            aria-label={`Remove ${about}`}
            onClick={() => {
              onAnswer(removeContent(item), "Removed");
            }}
          >
            Remove {kind}
          </Button>
          <Button
            aria-label={`Keep it: ${about}`}
            onClick={() => {
              onAnswer(keepContent(item), "Kept");
            }}
          >
            Keep it
          </Button>
          <Button
            variant="text"
            aria-label={`Remove and suspend author: ${about}`}
            onClick={() => {
              onAnswer(suspendAuthor(item), `${displayName} suspended`);
            }}
          >
            Remove and suspend author
          </Button>
        </div>
      </div>
    </motion.li>
  );
}
