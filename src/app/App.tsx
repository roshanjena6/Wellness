import { MotionConfig } from "motion/react";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { Messages } from "@/components/messages/Messages";
import { routes } from "./routes";

const router = createBrowserRouter(routes);

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Messages />
    </MotionConfig>
  );
}
