import { useNavigate } from "react-router";
import { useSignInState } from "@/app/guards";
import { Button, ButtonLink } from "@/components/Button";
import { Field } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { useForm } from "@/components/useForm";
import { setInboxOpen } from "./authStore";
import { requestReset, RESET_ANSWER } from "./service";
import { SignedOutPage } from "./SignedOutPage";
import styles from "./auth.module.css";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { wanted } = useSignInState();
  const { form, field } = useForm({
    save: (valueOf) => requestReset(valueOf("email")),
    onSaved() {
      setInboxOpen(true);
      void navigate("/login", { state: { wanted, notice: RESET_ANSWER } });
    },
  });
  return (
    <SignedOutPage>
      <h2>
        Reset your password <InfoNote note="email" />
      </h2>
      <p>Enter your work email. If it has an account, a reset link goes to the demo inbox.</p>
      <form {...form}>
        <div className={styles.fields}>
          <Field label="Work email" type="email" autoComplete="username" {...field("email")} />
        </div>
        <div className={styles.row}>
          <Button type="submit" variant="primary">
            Send reset link
          </Button>
          <ButtonLink to="/login" state={{ wanted }} variant="text">
            Back to sign in
          </ButtonLink>
        </div>
      </form>
    </SignedOutPage>
  );
}
