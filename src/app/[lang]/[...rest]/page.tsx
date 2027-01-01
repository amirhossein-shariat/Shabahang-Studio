import { notFound } from "next/navigation";

/** Any unknown address under /fa or /en: shows the site's own "not found" page (status 404) */
export default function Unknown() { notFound(); }
