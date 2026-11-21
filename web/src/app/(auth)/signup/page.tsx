import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { SlidingAuth } from "@/components/auth/sliding-auth";

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return <SlidingAuth initialMode="signup" />;
}
