"use client";

import { usePathname } from "next/navigation";

export default function SiteHeader() {
  const pathname = usePathname();
  const onEvents = pathname === "/events.html";
  const onAbout = pathname === "/about.html";
  const onDirectory = pathname === "/" || pathname === "/bookstores";

  return <header className="site-header">
    <a className="wordmark" href={onDirectory ? "#" : "/"} aria-label="bookloop home">
      <span className="wordmark-icon" aria-hidden="true">b.</span>
      <span>bookloop<span className="wordmark-period">.</span></span>
    </a>
    <nav className="site-nav" aria-label="Main navigation">
      <a className="nav-link" href={onDirectory ? "#cities" : "/#cities"}>Bookshops</a>
      <a className="nav-link" href="/events.html" aria-current={onEvents ? "page" : undefined}>
        Events{!onEvents && <> <span aria-hidden="true">↗</span></>}
      </a>
      <a className="header-link" href="/about.html" aria-current={onAbout ? "page" : undefined}>
        About us <span aria-hidden="true">↘</span>
      </a>
    </nav>
  </header>;
}
