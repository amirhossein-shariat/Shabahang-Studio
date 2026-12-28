"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ServiceIcon from "./ServiceIcon";

/** "Sign in" for visitors, "My panel" once signed in, so signed-in people can still browse the public pages. */
export default function HeaderAccount({ lang, login, panel }: { lang: string; login: string; panel: string }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => { fetch("/api/auth/me", { credentials: "same-origin" }).then((r) => r.json()).then((j) => setSignedIn(!!j.user)).catch(() => {}); }, []);
  const label = signedIn ? panel : login;
  return (
    <Link href={signedIn ? `/${lang}/panel` : `/${lang}/login`} aria-label={label} className={"inline-flex items-center gap-1.5 text-xs transition-colors hover:text-gold " + (signedIn ? "font-bold text-gold" : "text-muted")}>
      <ServiceIcon name="user" size={18} />
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
