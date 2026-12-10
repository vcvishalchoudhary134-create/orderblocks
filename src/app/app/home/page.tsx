import AppBar from "@/components/AppBar";
import Home from "@/components/Home";
import { POSTS } from "@/content/posts";
import { hasFullAccess, requirePaid } from "@/lib/auth";

export const metadata = { title: "Home | OrderBlocks" };

export default async function Page() {
  const user = await requirePaid("/app/home");
  return (
    <>
      <AppBar user={user} />
      <Home name={user.name} premium={await hasFullAccess(user)} guides={POSTS.map(({ slug, title }) => ({ slug, title }))} />
    </>
  );
}
