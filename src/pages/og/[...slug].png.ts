import type { APIRoute, GetStaticPaths } from "astro";
import { site } from "../../data/site";
import { getPosts, getProjects, formatDate } from "../../lib/content";
import { renderCard } from "../../lib/og";

export const getStaticPaths = (async () => {
  const projects = await getProjects();
  const posts = await getPosts();

  return [
    {
      params: { slug: "index" },
      props: { eyebrow: "Web & Mobile Developer", title: site.name, subtitle: "Fast, private and quietly delightful software." },
    },
    {
      params: { slug: "writing" },
      props: { eyebrow: "Writing", title: "Notes on building software." },
    },
    ...projects.map((p) => ({
      params: { slug: `work/${p.id}` },
      props: { eyebrow: `Work / ${p.data.year}`, title: p.data.name, subtitle: p.data.summary, footer: `hrvs.dev/work/${p.id}` },
    })),
    ...posts.map((p) => ({
      params: { slug: `writing/${p.id}` },
      props: { eyebrow: formatDate(p.data.date), title: p.data.title, footer: `hrvs.dev/writing/${p.id}` },
    })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => renderCard(props as Parameters<typeof renderCard>[0]);
