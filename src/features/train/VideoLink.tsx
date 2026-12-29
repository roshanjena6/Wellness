import { VisuallyHidden } from "@/components/VisuallyHidden";
import type { Exercise } from "@/domain/types";

export const VideoLink = ({ exercise: { name, videoUrl } }: { exercise: Exercise }) =>
  videoUrl?.startsWith("https://") ? (
    <p>
      <a href={videoUrl} target="_blank" rel="noopener noreferrer">
        Watch the video<VisuallyHidden> for {name}</VisuallyHidden>
      </a>
    </p>
  ) : null;
