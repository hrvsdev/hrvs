import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      summary: z.string(),
      order: z.number(),
      year: z.string(),
      platform: z.string(),
      stack: z.array(z.string()),
      status: z.enum(["Live", "Offline", "Archived"]),
      url: z.url().optional(),
      urlLabel: z.string().default("Visit"),
      source: z.url(),
      // Put images next to the Markdown file; videos go in public/ and are referenced by path.
      cover: image().optional(),
      coverAlt: z.string().optional(),
      video: z.string().optional(),
    }),
});

const writing = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, writing };
