import { OutsideLink } from "@/components/OutsideLink";
import { VisuallyHidden } from "@/components/VisuallyHidden";
import type { Exercise } from "@/domain/types";

export const VideoLink = ({ exercise: { name, videoUrl } }: { exercise: Exercise }) =>
  videoUrl?.startsWith("https://") ? (
    <p>
      <OutsideLink href={videoUrl}>
        Watch the video<VisuallyHidden> for {name}</VisuallyHidden>
      </OutsideLink>
    </p>
  ) : null;
