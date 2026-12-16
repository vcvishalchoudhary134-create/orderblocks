import { Suspense } from "react";
import AppBar from "@/components/AppBar";
import Home from "@/components/Home";
import SuggestPopup from "@/components/SuggestPopup";
import { POSTS } from "@/content/posts";
import { hasFullAccess, requirePaid, viewedUser } from "@/lib/auth";
import { get } from "@/lib/db";

export const metadata = { title: "Home | OrderBlocks" };

export default async function Page() {
  const user = await requirePaid("/app/home");
  return (
    <>
      <AppBar user={user} />
      <Home name={user.name} premium={await hasFullAccess(user)} guides={POSTS.map(({ slug, title }) => ({ slug, title }))} />
      <Suspense><Suggest userId={user.id} /></Suspense>
    </>
  );
}

// Once per account, and not for people who already suggested something or for an admin looking at the account.
async function Suggest({ userId }: { userId: number }) {
  if (await viewedUser()) return <SuggestPopup show={false} />;
  const known = await get(
    `SELECT 1 FROM user_store WHERE user_id = ? AND key = 'suggest-seen'
     UNION ALL SELECT 1 FROM feedback WHERE user_id = ? AND kind = 'feature' LIMIT 1`, userId, userId,
  );
  return <SuggestPopup show={!known} />;
}
