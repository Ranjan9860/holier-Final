import { notFound } from "next/navigation";

// Renders the app-level not-found page (with a 404 status) for the `/404` URL.
export default function NotFoundRoute() {
  notFound();
}
