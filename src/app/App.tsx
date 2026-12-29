import { MotionConfig } from "motion/react";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { Celebration } from "@/components/celebration/Celebration";
import { Messages } from "@/components/messages/Messages";
import { routes } from "./routes";
import { useEndingMessage } from "./guards";
import { useStorageMessages } from "./useStorageMessages";

const router = createBrowserRouter(routes);

export function App() {
  useStorageMessages();
  useEndingMessage();
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Messages />
      <Celebration />
    </MotionConfig>
  );
}
