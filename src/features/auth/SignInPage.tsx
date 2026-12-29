import { useNavigate } from "react-router";
import { useSignInState } from "@/app/guards";
import { Button, ButtonLink } from "@/components/Button";
import { Field } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { clearErrors } from "@/components/messages/store";
import { useForm } from "@/components/useForm";
import { signIn } from "./service";
import { Notice, SignedOutPage } from "./SignedOutPage";
import styles from "./auth.module.css";

export function SignInPage() {
  const navigate = useNavigate();
  const { notice, wanted } = useSignInState();
  // Once signed in, the guard around this page moves on to the page they wanted.
  const { form, field } = useForm({
    async save(valueOf) {
      const result = await signIn(valueOf("email"), valueOf("password"), wanted);
      // The seconds left change on every try, so the newest message replaces the last one.
      if (!result.ok && result.title === "Sign-in is locked") clearErrors();
      return result;
    },
    onSaved({ needsCode }) {
      clearErrors();
      if (needsCode) void navigate("/verify", { state: { wanted } });
    },
  });
  return (
    <SignedOutPage>
      <h2>
        Sign in <InfoNote note="login" />
      </h2>
      {notice && <Notice>{notice}</Notice>}
      <form {...form}>
        <div className={styles.fields}>
          <Field label="Work email" type="email" autoComplete="username" {...field("email")} />
          <Field label="Password" type="password" autoComplete="current-password" {...field("password")} />
        </div>
        <div className={styles.row}>
          <Button type="submit" variant="primary">
            Sign in
          </Button>
          <ButtonLink to="/forgot-password" state={{ wanted }} variant="text">
            Forgot password
          </ButtonLink>
        </div>
      </form>
    </SignedOutPage>
  );
}
