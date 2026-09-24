import type { APIRoute, GetStaticPaths } from "astro";
import { renderIcon } from "../../lib/og";

export const getStaticPaths = (() => ["180", "192", "512"].map((size) => ({ params: { size } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => renderIcon(Number(params.size));
