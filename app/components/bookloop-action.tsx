import type { ComponentPropsWithoutRef } from "react";

type ActionStyle = { variant?: "primary" | "secondary"; arrow?: boolean };

function actionClass(variant: ActionStyle["variant"], className?: string) {
  return [variant === "secondary" ? "header-link" : "primary-link", className].filter(Boolean).join(" ");
}

export function BookloopButton({
  variant, arrow, className, children, type = "button", ...props
}: ComponentPropsWithoutRef<"button"> & ActionStyle) {
  return <button {...props} type={type} className={actionClass(variant, className)}>
    {children}{arrow && <span aria-hidden="true">↗</span>}
  </button>;
}

export function BookloopLink({
  variant, arrow, className, children, ...props
}: ComponentPropsWithoutRef<"a"> & ActionStyle) {
  return <a {...props} className={actionClass(variant, className)}>
    {children}{arrow && <span aria-hidden="true">↗</span>}
  </a>;
}
