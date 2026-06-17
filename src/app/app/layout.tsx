import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import AppShell from "@/components/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuth();
  if (!auth) redirect("/login");

  return (
    <AppShell
      user={{ name: auth.user.name, email: auth.user.email }}
      workspace={{ name: auth.workspace.name, plan: auth.workspace.plan }}
    >
      {children}
    </AppShell>
  );
}
