import { getServerSession } from "@/lib/auth";
import { getWorkspacesServerQuery } from "@/lib/queries/workspaces";
import { UserRole } from "@repo/db/schema/enums";
import { ThemeToggle } from "@repo/ui/components/common/theme-toggle";
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const getSessionData = cache(async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const serverSessionData = await getServerSession(cookieHeader);
  return { ...serverSessionData, cookieHeader };
});

const getOnboardingData = cache(async () => {
  const { session, user, cookieHeader } = await getSessionData();

  if (!session) {
    return { session: null, user: null, workspaces: null };
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
    },
  });

  const workspaces = await queryClient.fetchQuery(
    getWorkspacesServerQuery(session.user_id, cookieHeader),
  );

  queryClient.setQueryData(["session"], session);

  return { session, workspaces, queryClient, user };
});

export async function generateMetadata(): Promise<Metadata> {
  const { session } = await getOnboardingData();

  if (!session) {
    return {
      title: "Login Required | SpinDB",
      description: "Please log in to start creating your workspace",
    };
  }

  return {
    title: "Create Workspace | SpinDB",
    description: "Start creating your workspace on SpinDB",
  };
}

export default async function OnboardingPage() {
  const data = await getOnboardingData();

  if (!data.session) {
    redirect("/auth/signin");
  }

  const { queryClient, workspaces } = data;

  if (!workspaces || !queryClient) {
    redirect("/auth/signin");
  }

  if (workspaces.length > 0) {
    const ownedWorkspace = workspaces.find((w) => w.role === UserRole.OWNER);
    const targetWorkspace = ownedWorkspace ?? workspaces[0];

    if (targetWorkspace) {
      redirect(`/stores/${targetWorkspace.id}/dashboard`);
    }
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <main className="relative">
        <ThemeToggle className="absolute right-3 top-3 rounded-full" />
        <div>Hello</div>
      </main>
    </HydrationBoundary>
  );
}
