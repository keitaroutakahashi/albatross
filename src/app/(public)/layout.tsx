import { GoogleAnalytics } from "@next/third-parties/google";
import type { ReactNode } from "react";
import { PublicShell } from "@/app/_components/ui/public-shell";

export default function Layout({ children }: { children: ReactNode }) {
  const gaId = process.env.GA_MEASUREMENT_ID;

  return (
    <>
      <PublicShell>{children}</PublicShell>
      {/* root layout には置かない。招待リンクの URL に入っているトークンが、
          表示したページの URL として Google に送られるため */}
      {gaId && <GoogleAnalytics gaId={gaId} />}
    </>
  );
}
