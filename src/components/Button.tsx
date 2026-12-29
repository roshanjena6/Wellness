import { motion, type HTMLMotionProps } from "motion/react";
import { Link } from "react-router";
import type { ReactNode, Ref } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "./Button.module.css";

export type ButtonVariant = "default" | "primary" | "accent" | "text";

const press = { whileTap: { scale: 0.96 }, transition: { duration: 0.18 } } as const;
const classFor = (variant: ButtonVariant, className: string) =>
  [styles.button, styles[variant], className].filter(Boolean).join(" ");

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  icon?: IconName;
  children?: ReactNode;
}

export function Button({ variant = "default", icon, className = "", children, ...rest }: ButtonProps) {
  return (
    <motion.button type="button" {...press} className={classFor(variant, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </motion.button>
  );
}

const MotionLink = motion.create(Link);

export function ButtonLink({
  to,
  state,
  variant = "default",
  icon,
  children,
  ...rest
}: {
  ref?: Ref<HTMLAnchorElement>;
  "aria-label"?: string;
  to: string;
  /** Passed to the next page with the address. */
  state?: unknown;
  variant?: ButtonVariant;
  icon?: IconName;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <MotionLink to={to} state={state} {...press} className={classFor(variant, "")} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </MotionLink>
  );
}
