import { Suspense } from "react";
import { DemoWorkspace } from "@/components/demo/demo-workspace";

export default function DemoPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading demo workspace...
        </div>
      }
    >
      <DemoWorkspace />
    </Suspense>
  );
}
