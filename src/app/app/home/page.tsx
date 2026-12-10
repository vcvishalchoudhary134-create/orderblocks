import { redirect } from "next/navigation";
import AppBar from "@/components/AppBar";
import Home from "@/components/Home";
import { POSTS } from "@/content/posts";
import { hasFullAccess, requireUser } from "@/lib/auth";

export const metadata = { title: "Home | OrderBlocks" };

export default async function Page() {
  const user = await requireUser("/app/home");
  if (user.onboarding === null) redirect("/app/welcome");
  return (
    <>
      <AppBar user={user} />
      <Home name={user.name} premium={await hasFullAccess(user)} guides={POSTS.map(({ slug, title }) => ({ slug, title }))} />
    </>
  );
}
