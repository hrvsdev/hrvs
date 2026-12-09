import { getCollection } from "astro:content";

export async function getPosts() {
  const posts = await getCollection("writing", (post) => import.meta.env.DEV || !post.data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getDraftCount() {
  const drafts = await getCollection("writing", (post) => post.data.draft);
  return drafts.length;
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
