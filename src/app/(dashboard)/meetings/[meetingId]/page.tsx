import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function MeetingDetailPage({
  params,
}: {
  params: Promise<{ meetingId: string }>;
}) {
  const { meetingId } = await params;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link href="/meetings">
          <ArrowLeft className="size-3.5" />
          Back to meetings
        </Link>
      </Button>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Meeting {meetingId}</CardTitle>
          <CardDescription>
            Connect your Convex deployment (<code className="font-mono text-[11px]">pnpm convex:dev</code>) and sign in to load live reactive meeting data, transcripts, and action items.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-2">
          <Button asChild size="sm">
            <Link href="/demo">Inspect interactive demo</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
