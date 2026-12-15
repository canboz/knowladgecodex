import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { PagePlaceholder } from "@/components/shared/page-placeholder";
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  title: string;
  description: string;
};

async function ProtectedContent(props: Props) {
  await auth.protect();
  return <PagePlaceholder {...props} />;
}

export function AuthenticatedPagePlaceholder(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-24 h-40 w-full max-w-2xl" />}>
      <ProtectedContent {...props} />
    </Suspense>
  );
}
