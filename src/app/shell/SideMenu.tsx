import { motion } from "motion/react";
import { NavLink } from "react-router";
import { CompanyLogo } from "@/components/CompanyLogo";
import { Icon } from "@/components/Icon";
import { springs } from "@/components/motion/presets";
import type { Company, Role } from "@/domain/types";
import { rolePages } from "../navigation";
import styles from "./SideMenu.module.css";

interface SideMenuProps {
  role: Role;
  /** Null on pages that belong to no company. */
  company: Company | null;
  collapsed: boolean;
  onToggle: () => void;
}

/** The left menu. On phones only the navigation shows, as a bar at the bottom. */
export function SideMenu({ role, company, collapsed, onToggle }: SideMenuProps) {
  const name = company?.name ?? (role === "coach" ? "WorkWell content" : "WorkWell platform");
  return (
    <aside aria-label="Menu" className={`${styles.side} ${collapsed ? styles.collapsed : ""}`}>
      <div className={styles.logo}>
        <CompanyLogo name={name} logo={company?.logo ?? null} compact={collapsed} />
      </div>
      <motion.nav layoutRoot aria-label="Main" className={styles.nav}>
        {rolePages[role].map((page) => (
          <NavLink
            key={page.path}
            to={page.path}
            title={collapsed ? page.label : undefined}
            className={`${styles.item} ${page.more ? styles.more : ""}`}
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="menu-highlight"
                    className={styles.highlight}
                    style={{ borderRadius: 13 }}
                    transition={springs.highlight}
                  />
                )}
                <Icon name={page.icon} className={styles.icon ?? ""} />
                <span className={styles.text}>{page.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </motion.nav>
      <button
        type="button"
        className={styles.fold}
        aria-expanded={!collapsed}
        title={collapsed ? "Expand menu" : undefined}
        onClick={onToggle}
      >
        <Icon name="fold" className={styles.foldIcon ?? ""} />
        <span className={styles.text}>{collapsed ? "Expand menu" : "Collapse menu"}</span>
      </button>
    </aside>
  );
}
