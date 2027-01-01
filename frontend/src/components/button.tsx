import { Link } from "react-router";

type Variant = "dark" | "light";

const base =
  "inline-flex h-[50px] items-center justify-center rounded-[13px] px-[22px] font-bold whitespace-nowrap";

const variants: Record<Variant, string> = {
  dark: "bg-ink text-white hover:bg-ink/85 disabled:bg-disabled disabled:text-ink-soft",
  light:
    "border border-line-strong bg-white hover:bg-surface disabled:text-ink-soft",
};

// 누르면 동작하는 버튼
export function Button({
  variant = "dark",
  className = "",
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

// 누르면 다른 화면으로 가는 버튼
export function ButtonLink({
  variant = "dark",
  className = "",
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant }) {
  return (
    <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
  );
}
