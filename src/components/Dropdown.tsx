import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon, type IconName } from "./Icon";
import { Popover } from "./Popover";
import styles from "./Dropdown.module.css";

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon: IconName;
}

interface DropdownProps<T extends string> {
  /** Names the button, such as "Role". */
  label: string;
  /** Heading inside the list, such as "Switch role". */
  heading: string;
  options: readonly DropdownOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string | undefined;
}

export function Dropdown<T extends string>({ label, heading, options, value, onChange, className = "" }: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const current = options.find((option) => option.value === value);

  const dismiss = useCallback(() => {
    setOpen(false);
  }, []);
  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`${styles.button} ${className}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? "None"}`}
        onClick={() => {
          setOpen(!open);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          setOpen(true);
        }}
      >
        <Icon name={current?.icon ?? "info"} />
        <span className={styles.value}>{current?.label ?? "None"}</span>
        <Icon name="chev" className={styles.chevron ?? ""} />
      </button>
      <Popover open={open} anchor={button} onDismiss={dismiss} className={styles.popover}>
        <OptionList
          heading={heading}
          options={options}
          value={value}
          onClose={close}
          onChoose={(next) => {
            close();
            if (next !== value) onChange(next);
          }}
        />
      </Popover>
    </>
  );
}

function OptionList<T extends string>({
  heading,
  options,
  value,
  onChoose,
  onClose,
}: {
  heading: string;
  options: readonly DropdownOption<T>[];
  value: T;
  onChoose: (value: T) => void;
  onClose: () => void;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.value === value),
    ),
  );

  useEffect(() => {
    list.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    const last = options.length - 1;
    if (key === "ArrowDown") setActive(active === last ? 0 : active + 1);
    else if (key === "ArrowUp") setActive(active === 0 ? last : active - 1);
    else if (key === "Home") setActive(0);
    else if (key === "End") setActive(last);
    else if (key === "Escape" || key === "Tab") {
      event.stopPropagation();
      onClose();
    } else if (key === "Enter" || (key === " " && !typed.current.text)) {
      const option = options[active];
      if (option) onChoose(option.value);
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const recent = event.timeStamp - typed.current.at < 700;
      const text = (recent ? typed.current.text : "") + key.toLowerCase();
      typed.current = { text, at: event.timeStamp };
      const match = options.findIndex((option) => option.label.toLowerCase().startsWith(text));
      if (match >= 0) setActive(match);
      window.setTimeout(() => {
        if (typed.current.text === text) typed.current.text = "";
      }, 700);
    } else return;
    event.preventDefault();
  };

  return (
    <>
      <h3 id={`${id}-heading`} className={styles.heading}>
        {heading}
      </h3>
      <div
        ref={list}
        role="listbox"
        tabIndex={-1}
        className={styles.list}
        aria-labelledby={`${id}-heading`}
        aria-activedescendant={`${id}-${active}`}
        onKeyDown={onKeyDown}
      >
        {options.map((option, index) => (
          <div
            key={option.value}
            id={`${id}-${index}`}
            role="option"
            aria-selected={option.value === value}
            className={`${styles.option} ${index === active ? styles.active : ""}`}
            onPointerMove={() => {
              if (index !== active) setActive(index);
            }}
            onClick={() => {
              onChoose(option.value);
            }}
          >
            <Icon name={option.icon} />
            <span>
              {option.label}
              {option.description && <small>{option.description}</small>}
            </span>
            {option.value === value && <Icon name="tick" className={styles.tick ?? ""} />}
          </div>
        ))}
      </div>
    </>
  );
}
