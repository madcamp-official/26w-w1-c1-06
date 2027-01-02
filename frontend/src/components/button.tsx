import { Link } from "react-router";

type Variant = "red" | "light";

// 누르면 그림자 쪽으로 살짝 눌립니다.
const base =
  "inline-flex h-[50px] items-center justify-center rounded-[12px] border-3 border-ink px-[22px] font-bold whitespace-nowrap shadow-button active:translate-1 active:shadow-none disabled:translate-0 disabled:border-line disabled:bg-disabled disabled:text-ink-soft disabled:shadow-none";

const variants: Record<Variant, string> = {
  red: "bg-stamp text-white hover:bg-[#c22921]",
  light: "bg-white hover:bg-surface",
};

// 누르면 동작하는 버튼
export function Button({
  variant = "red",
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
  variant = "red",
  className = "",
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant }) {
  return (
    <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
  );
}
