import { Suspense } from "react";
import { connection } from "next/server";
import ServiceView from "./ServiceView";

/** The tab title is built from the address, so Next.js needs this page rendered per request. */
async function RequestTimeMarker() {
  await connection();
  return null;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <Suspense>
        <ServiceView params={params} />
      </Suspense>
      <Suspense>
        <RequestTimeMarker />
      </Suspense>
    </>
  );
}
