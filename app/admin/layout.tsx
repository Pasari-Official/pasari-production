import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin Control Center",
  description: "PASARI Admin Control Center — mock environment.",
  robots: { index: false, follow: false },
};

// Scope wrapper: all admin styles in admin.css are prefixed with .pasari-admin
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="pasari-admin">{children}</div>;
}
