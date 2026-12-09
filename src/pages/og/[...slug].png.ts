import type { APIRoute, GetStaticPaths } from "astro";
import { site } from "../../data/site";
import { getPosts, formatDate } from "../../lib/content";
import { renderCard } from "../../lib/og";

export const getStaticPaths = (async () => {
  const posts = await getPosts();

  return [
    {
      params: { slug: "index" },
      props: {
        eyebrow: "not Inter or Geist",
        title: `Hi I'm ${site.firstName}`,
        subtitle: `I can code. currently @${site.currentOrg.name}.`,
      },
    },
    {
      params: { slug: "writing" },
      props: {
        eyebrow: '"blog"',
        title: "Writing",
        subtitle: "Occasional notes, mostly drafts.",
        footer: "hrvs.dev/writing",
      },
    },
    ...posts.map((p) => ({
      params: { slug: `writing/${p.id}` },
      props: {
        eyebrow: formatDate(p.data.date),
        title: p.data.title,
        subtitle: p.data.description,
        footer: `hrvs.dev/writing/${p.id}`,
      },
    })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => renderCard(props as Parameters<typeof renderCard>[0]);
