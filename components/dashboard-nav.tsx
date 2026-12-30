'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/dashboard', label: 'Overview', exact: true },
  { href: '/dashboard/users', label: 'Users', exact: false },
  { href: '/dashboard/projects', label: 'Projects', exact: false },
  { href: '/dashboard/settings', label: 'Settings', exact: false },
];

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="sidebar-nav" aria-label="Dashboard">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} className={`nav-link${active ? ' active' : ''}`}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
