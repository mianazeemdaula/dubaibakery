import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { getSession } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";

export const metadata: Metadata = {
  title: "Dubai Bakery - Management System",
  description: "Complete bakery management system",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();

  return (
    <html lang="en">
      <body>
        {user ? (
          <>
            <Sidebar />
            <main className="main-content">
              <div className="user-bar">
                <span>👤 {user.name}</span>
                <LogoutButton />
              </div>
              {children}
            </main>
          </>
        ) : (
          <main>{children}</main>
        )}
      </body>
    </html>
  );
}
