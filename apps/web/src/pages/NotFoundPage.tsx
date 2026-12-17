import { Link } from "react-router";
import PageHeader from "../components/PageHeader";
import { usePageTitle } from "../usePageTitle";

export default function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <PageHeader eyebrow="404" title="This page could not be found." intro="The link may be old, or the address may have a typo.">
      <Link to="/" className="mt-9 inline-block rounded-full bg-sun px-7 py-3.5 text-lg font-bold text-ink transition-colors hover:bg-sun-deep">
        Back to the home page
      </Link>
    </PageHeader>
  );
}
