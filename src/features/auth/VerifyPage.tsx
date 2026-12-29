import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { showDemo } from "@/app/config";
import { useSignInState } from "@/app/guards";
import { Button, ButtonLink } from "@/components/Button";
import { Field } from "@/components/Field";
import { clearErrors } from "@/components/messages/store";
import { useForm } from "@/components/useForm";
import { setInboxOpen, useAuthStore } from "./authStore";
import { verifyCode } from "./service";
import { SignedOutPage } from "./SignedOutPage";
import styles from "./auth.module.css";

export function VerifyPage() {
  const navigate = useNavigate();
  const { wanted } = useSignInState();
  // Read once: the code is gone after a refresh, but it is also cleared the moment it is accepted.
  const [email] = useState(() => useAuthStore.getState().pending?.email);
  const { form, field } = useForm({
    save(valueOf) {
      const result = verifyCode(valueOf("code"));
      if (!result.ok && result.leavesPage) void navigate("/login", { replace: true, state: { wanted } });
      return result;
    },
    onSaved: clearErrors,
  });
  if (email === undefined) return <Navigate to="/login" replace state={{ wanted }} />;
  return (
    <SignedOutPage>
      <h2>Enter your code</h2>
      <p>We sent a 6-digit code to {email}. Open the demo inbox to read it.</p>
      <form {...form}>
        <div className={styles.fields}>
          <Field label="Code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" {...field("code")} />
        </div>
        <div className={styles.row}>
          <Button type="submit" variant="primary">
            Continue
          </Button>
          {showDemo && (
            <Button
              onClick={() => {
                setInboxOpen(true);
              }}
            >
              Open demo inbox
            </Button>
          )}
          <ButtonLink to="/login" state={{ wanted }} variant="text">
            Back
          </ButtonLink>
        </div>
      </form>
    </SignedOutPage>
  );
}
