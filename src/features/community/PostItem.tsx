import { motion } from "motion/react";
import { useRef } from "react";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Field, TextArea } from "@/components/Field";
import layout from "@/components/layout.module.css";
import { clearErrors, showError, showSuccess } from "@/components/messages/store";
import { listItemMotion } from "@/components/motion/presets";
import { useForm } from "@/components/useForm";
import type { PublicComment, PublicPost } from "@/domain/community";
import type { Result } from "@/domain/result";
import { formatDate, formatMinutes, toLocalTime } from "@/domain/time";
import type { Id, TimeZoneName } from "@/domain/types";
import styles from "./community.module.css";
import { addComment, deleteContent, editPost, reportContent, supportPost } from "./service";

type Part = "comments" | "edit";
export interface OpenPart {
  postId: Id;
  part: Part;
}

/** Shows the refusal, or clears earlier ones and does what comes next. */
function answer(result: Result, next?: () => void) {
  if (!result.ok) {
    showError(result);
    return;
  }
  clearErrors();
  next?.();
}

export function PostItem({
  post,
  zone,
  open,
  onOpen,
  onDeleted,
}: {
  post: PublicPost;
  zone: TimeZoneName;
  open: Part | null;
  onOpen: (part: Part | null) => void;
  onDeleted: () => void;
}) {
  const { id, displayName, text, comments, supports, isSupported } = post;
  const commentsButton = useRef<HTMLButtonElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const time = toLocalTime(post.createdAt, zone);
  const toggle = (part: Part) => () => {
    onOpen(open === part ? null : part);
  };
  // The button that was pressed goes away, so focus moves to one that stays.
  const toComments = () => commentsButton.current?.focus({ preventScroll: true });
  return (
    <motion.li className={styles.post} {...listItemMotion}>
      <Avatar name={displayName} />
      <div>
        <strong>{displayName}</strong>{" "}
        <span className="muted small">
          {formatDate(time)}, {formatMinutes(time.minuteOfDay)}
        </span>
        {open === "edit" ? (
          <EditForm
            post={post}
            onSaved={() => {
              onOpen(null);
              editButton.current?.focus({ preventScroll: true });
            }}
          />
        ) : (
          <p className={styles.words}>{text}</p>
        )}
        <div className={layout.row}>
          <Button
            variant={isSupported ? "accent" : "default"}
            aria-pressed={isSupported}
            aria-label={`Support ${supports}, post by ${displayName}`}
            onClick={() => {
              answer(supportPost(id));
            }}
          >
            Support {supports}
          </Button>
          <Button
            ref={commentsButton}
            aria-expanded={open === "comments"}
            aria-label={`Comments ${comments.length}, post by ${displayName}`}
            onClick={toggle("comments")}
          >
            Comments {comments.length}
          </Button>
          {post.isYours ? (
            <>
              <Button ref={editButton} variant="text" aria-expanded={open === "edit"} onClick={toggle("edit")}>
                Edit
              </Button>
              <Button
                variant="text"
                onClick={() => {
                  answer(deleteContent({ postId: id, commentId: null }), () => {
                    showSuccess("Post deleted");
                    onDeleted();
                  });
                }}
              >
                Delete
              </Button>
            </>
          ) : (
            <ReportButton
              what={`post by ${displayName}`}
              reported={post.isReported ? "Reported to moderators" : null}
              report={() => reportContent({ postId: id, commentId: null })}
              onReported={toComments}
            />
          )}
        </div>
        {open === "comments" && <Comments postId={id} comments={comments} onButtonGone={toComments} />}
      </div>
    </motion.li>
  );
}

function ReportButton({
  what,
  reported,
  report,
  onReported,
}: {
  what: string;
  /** Shown in place of the button once someone has reported it. */
  reported: string | null;
  report: () => Result;
  onReported: () => void;
}) {
  if (reported) return <span className="small muted">{reported}</span>;
  return (
    <Button
      variant="text"
      aria-label={`Report ${what}`}
      onClick={() => {
        answer(report(), () => {
          showSuccess("Reported. A moderator will review it.");
          onReported();
        });
      }}
    >
      Report
    </Button>
  );
}

function EditForm({ post, onSaved }: { post: PublicPost; onSaved: () => void }) {
  const { form, field } = useForm({
    save: (valueOf) => editPost(post.id, valueOf("text")),
    onSaved() {
      showSuccess("Changes saved");
      onSaved();
    },
  });
  return (
    <form {...form} className={styles.edit}>
      <TextArea label="Edit post" hideLabel autoFocus maxLength={500} defaultValue={post.text} {...field("text")} />
      <Button type="submit" variant="primary">
        Save changes
      </Button>
    </form>
  );
}

function Comments({
  postId,
  comments,
  onButtonGone,
}: {
  postId: Id;
  comments: readonly PublicComment[];
  onButtonGone: () => void;
}) {
  const { form, field } = useForm({
    save: (valueOf) => addComment(postId, valueOf("comment")),
    onSaved(_, element) {
      element.reset();
      clearErrors();
    },
  });
  return (
    <div className={`${layout.box} ${styles.comments}`}>
      {comments.length === 0 && <p>No comments yet.</p>}
      <ul aria-label="Comments">
        {comments.map(({ id, displayName, text, isYours, isReported }) => (
          <li key={id} className={`${layout.between} ${styles.comment}`}>
            <p>
              <strong>{displayName}</strong> {text}
            </p>
            {isYours ? (
              <Button
                variant="text"
                aria-label={`Delete your comment: ${text}`}
                onClick={() => {
                  answer(deleteContent({ postId, commentId: id }), onButtonGone);
                }}
              >
                Delete
              </Button>
            ) : (
              <ReportButton
                what={`comment by ${displayName}`}
                reported={isReported ? "Reported" : null}
                report={() => reportContent({ postId, commentId: id })}
                onReported={onButtonGone}
              />
            )}
          </li>
        ))}
      </ul>
      <form {...form}>
        <Field label="Add a comment" maxLength={300} autoComplete="off" {...field("comment")} />
        <Button type="submit" variant="primary">
          Post comment
        </Button>
      </form>
    </div>
  );
}
