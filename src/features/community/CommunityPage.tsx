import { AnimatePresence } from "motion/react";
import { useRef, useState } from "react";
import { usePageHeader } from "@/app/shell/pageHeader";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Field, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { clearErrors, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Pager } from "@/components/Pager";
import { useForm } from "@/components/useForm";
import { VisuallyHidden } from "@/components/VisuallyHidden";
import type { PublicPost } from "@/domain/community";
import { clampPage } from "@/domain/paging";
import type { EmployeeProfile } from "@/domain/types";
import styles from "./community.module.css";
import { PostItem, type OpenPart } from "./PostItem";
import { joinCommunity, publishPost } from "./service";
import { useCommunity } from "./useCommunity";

const PAGE_SIZE = 15;

export function CommunityPage() {
  const { profile } = useShell();
  return profile && <Community key={profile.id} profile={profile} />;
}

function Community({ profile }: { profile: EmployeeProfile }) {
  const { suspended, posts, preview } = useCommunity(profile.id);
  const joined = profile.inCommunity;
  const subtitle = joined
    ? `You’re posting as ${profile.alias}. Your employer is hidden.`
    : "One shared space for shift workers from every company on WorkWell.";
  usePageHeader("Community", suspended ? "" : subtitle);
  if (suspended)
    return (
      <PageGrid key="suspended">
        <Panel>
          <p>You can’t take part in the community at the moment. A moderator has suspended your access.</p>
        </Panel>
      </PageGrid>
    );
  return joined ? (
    <Feed key="feed" posts={posts} zone={profile.timeZone} />
  ) : (
    <Join key="join" displayName={profile.alias} preview={preview} />
  );
}

function Join({ displayName, preview }: { displayName: string; preview: readonly PublicPost[] }) {
  const { form, field } = useForm({
    save: (valueOf) => joinCommunity(valueOf("displayName")),
    onSaved() {
      clearErrors();
      // The form is replaced by the feed, so the title says where they are now.
      document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    },
  });
  return (
    <PageGrid>
      <Panel span={7}>
        <h2>
          Choose how you appear <InfoNote note="storage" />
        </h2>
        <p>People see your display name only. Your employer, food log and workouts are never shown here.</p>
        <form {...form}>
          <div className={styles.joinField}>
            <Field
              label="Display name"
              defaultValue={displayName}
              maxLength={24}
              autoComplete="off"
              {...field("displayName")}
            />
          </div>
          <Button type="submit" variant="primary">
            Join community
          </Button>
        </form>
      </Panel>
      <Panel span={5} dark>
        <h2>What people are saying</h2>
        {preview.length === 0 && <p>No posts yet. Join and write the first one.</p>}
        <ul className={styles.preview}>
          {preview.map((post) => (
            <li key={post.id}>
              <p>{post.text}</p>
              <p className="muted small">{post.displayName}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </PageGrid>
  );
}

function Feed({ posts, zone }: { posts: readonly PublicPost[]; zone: EmployeeProfile["timeZone"] }) {
  const [wantedPage, setPage] = useState(0);
  const [open, setOpen] = useState<OpenPart | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const page = clampPage(wantedPage, posts.length, PAGE_SIZE);
  const goTo = (next: number) => {
    setPage(next);
    setOpen(null);
  };
  return (
    <PageGrid>
      <Panel span={8}>
        <Composer
          onPublished={() => {
            goTo(0);
          }}
        />
        <div>
          <h2 ref={heading} tabIndex={-1} className={layout.landing}>
            <VisuallyHidden>Posts</VisuallyHidden>
          </h2>
        </div>
        {posts.length === 0 && <p>No posts yet. Write the first one.</p>}
        {/* The key stops posts fading when the whole page of them changes. */}
        <ul key={page} className={styles.posts} aria-label="Posts">
          <AnimatePresence initial={false}>
            {posts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((post) => (
              <PostItem
                key={post.id}
                post={post}
                zone={zone}
                open={open?.postId === post.id ? open.part : null}
                onOpen={(part) => {
                  setOpen(part && { postId: post.id, part });
                }}
                onDeleted={() => heading.current?.focus({ preventScroll: true })}
              />
            ))}
          </AnimatePresence>
        </ul>
        <Pager page={page} size={PAGE_SIZE} total={posts.length} noun="posts" onChange={goTo} />
      </Panel>
      <Panel span={4} className={styles.kind ?? ""}>
        <h2>Keep it kind</h2>
        <p>
          Share what works for you. Don’t name employers or workmates, give medical advice or sell things.
        </p>
        <p>Moderators review anything you report.</p>
      </Panel>
    </PageGrid>
  );
}

function Composer({ onPublished }: { onPublished: () => void }) {
  const { form, field } = useForm({
    save: (valueOf) => publishPost(valueOf("text")),
    onSaved(_, element) {
      element.reset();
      showSuccess("Published");
      onPublished();
    },
  });
  return (
    <form {...form}>
      <TextArea
        label="Write a post"
        hideLabel
        maxLength={500}
        placeholder="How’s your week of shifts going?"
        {...field("text")}
      />
      <div className={`${layout.row} ${styles.publish}`}>
        <Button type="submit" variant="primary">
          Publish
        </Button>
        <InfoNote note="storage" />
      </div>
    </form>
  );
}
