import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button, ButtonLink } from "@/components/Button";
import { Field } from "@/components/Field";
import { showSuccess } from "@/components/messages/store";
import { useForm } from "@/components/useForm";
import { getData, useDataStore } from "@/data/stores/dataStore";
import { findPasswordLink } from "@/domain/passwordLinks";
import { setPassword } from "./service";
import { SignedOutPage } from "./SignedOutPage";
import styles from "./auth.module.css";

export function SetPasswordPage() {
  const { emailId = "" } = useParams();
  const link = useDataStore((state) => findPasswordLink(state.data, emailId)?.email ?? null);
  return <SignedOutPage>{link ? <PasswordForm key={emailId} emailId={emailId} /> : <UsedLink />}</SignedOutPage>;
}

function PasswordForm({ emailId }: { emailId: string }) {
  const navigate = useNavigate();
  const [person] = useState(() => findPasswordLink(getData(), emailId)?.person ?? null);
  const { form, field } = useForm({
    save: (valueOf) => setPassword(emailId, valueOf("password"), valueOf("repeated")),
    onSaved() {
      showSuccess("Password saved. You’re signed in.");
      void navigate("/", { replace: true });
    },
  });
  return (
    <>
      <h2>{person?.status === "Invited" ? `Welcome, ${person.firstName}` : "Choose a new password"}</h2>
      <p>
        Use at least 10 characters, with a letter and a number. This is a prototype, so don’t use a password you use
        anywhere else.
      </p>
      <form {...form}>
        <div className={styles.fields}>
          <Field label="New password" type="password" autoComplete="new-password" {...field("password")} />
          <Field label="Type it again" type="password" autoComplete="new-password" {...field("repeated")} />
        </div>
        <Button type="submit" variant="primary">
          Save password
        </Button>
      </form>
    </>
  );
}

const UsedLink = () => (
  <>
    <h2>This link doesn’t work any more</h2>
    <p>Each link works once. Ask for a new one, or sign in if you’ve already chosen a password.</p>
    <div className={styles.row}>
      <ButtonLink to="/forgot-password" variant="primary">
        Send a new link
      </ButtonLink>
      <ButtonLink to="/login" variant="text">
        Back to sign in
      </ButtonLink>
    </div>
  </>
);
