import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import Landing from "@/components/landing";

export default async function Home() {
  const auth = await getAuth();
  if (auth) redirect("/app/dashboard");
  return <Landing />;
}
