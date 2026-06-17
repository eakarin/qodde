import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import AuthForm from "@/components/auth-form";

export default async function SignupPage() {
  if (await getAuth()) redirect("/app/dashboard");
  return <AuthForm mode="signup" />;
}
