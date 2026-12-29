import { MotionConfig } from "motion/react";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { Celebration } from "@/components/celebration/Celebration";
import { Messages } from "@/components/messages/Messages";
import { InstallPopup } from "@/features/install/InstallPopup";
import { UpdateMessage } from "@/features/install/UpdateMessage";
import { routes } from "./routes";
import { useEndingMessage } from "./guards";
import { useStorageMessages } from "./useStorageMessages";

const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });

export function App() {
  useStorageMessages();
  useEndingMessage();
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Messages />
      <UpdateMessage />
      <InstallPopup />
      <Celebration />
    </MotionConfig>
  );
}
