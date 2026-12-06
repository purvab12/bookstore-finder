import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";
import "../styles.css";
import "./bookloop.css";

export const metadata: Metadata = {
  title: { default: "Bookloop · Indie bookshops", template: "%s · Bookloop" },
  description: "Find independent bookstores and the people and places behind them.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en">
    <body>
      <header className="site-header">
        <a className="wordmark" href="/" aria-label="bookloop home">
          <span className="wordmark-icon" aria-hidden="true">b.</span>
          <span>bookloop<span className="wordmark-period">.</span></span>
        </a>
        <nav className="site-nav" aria-label="Main navigation">
          <a className="nav-link" href="/#cities">Bookshops</a>
          <a className="nav-link" href="/events.html">Events <span aria-hidden="true">↗</span></a>
          <a className="header-link" href="/about.html">About us <span aria-hidden="true">↘</span></a>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="site-footer">
        <span>Made for people who say “just one more book.”</span>
        <span>Go on, take the long way <span aria-hidden="true">✳</span></span>
      </footer>
    </body>
  </html>;
}
