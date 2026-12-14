import Link from "next/link";
import { NavbarBrand } from "./NavbarBrand";
import { DashboardSidebarToggle } from "./dashboard/DashboardSidebarToggle";
import { NavAuth } from "./NavAuth";

const navLinks = [
  { href: "/#home", label: "Home" },
  { href: "/#matches", label: "Matches" },
  { href: "/#features-heading", label: "Features" },
  { href: "/#team-heading", label: "Team" },
] as const;

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-midnight-surface/80 backdrop-blur-xl">
      <nav
        className="flex w-full items-center justify-between gap-4 py-4 pl-3 pr-4 sm:pl-4 lg:pl-6 lg:pr-8"
        aria-label="Primary"
      >
        <div className="flex items-center gap-2">
          <NavbarBrand />
          <DashboardSidebarToggle />
        </div>
        <ul className="hidden items-center gap-6 md:flex">
          {navLinks.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="text-sm font-medium text-white/70 transition-colors hover:text-accent"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <NavAuth />
        </div>
      </nav>
    </header>
  );
}