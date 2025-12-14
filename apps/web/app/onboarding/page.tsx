import { getServerSession } from "@/lib/auth";
import { getWorkspacesServerQuery } from "@/lib/queries/workspaces";
import { UserRole } from "@repo/db/schema/enums";
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import BackgroundPattern from "@repo/ui/svgs/background-pattern";
import OnboardingWrapper from "@/components/onboarding/onboarding-wrapper";
import { getWorkspaceDatabasesServerQuery } from "@/lib/queries/databases";

const getSessionData = cache(async () => {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();
  const serverSessionData = await getServerSession(cookieHeader);
  return { ...serverSessionData, cookieHeader };
});

const getOnboardingData = cache(async () => {
  const { session, user, cookieHeader } = await getSessionData();
  if (!session) {
    return {
      session: null,
      user: null,
      workspaces: null,
      queryClient: null,
      cookieHeader: null,
    };
  }
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
    },
  });
  const workspaces = await queryClient.fetchQuery(
    getWorkspacesServerQuery(session.user_id, cookieHeader, {
      limit: 1,
    }),
  );
  queryClient.setQueryData(["session"], session);
  return { session, workspaces, queryClient, user, cookieHeader };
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
  const { queryClient, workspaces, user, cookieHeader } = data;
  if (!workspaces || !queryClient || !user || !cookieHeader) {
    redirect("/auth/signin");
  }

  if (workspaces.length > 0) {
    const ownedWorkspace = workspaces.find((w) => w.role === UserRole.OWNER);

    // If no owned workspace, redirect to the first workspace's dashboard
    if (!ownedWorkspace) {
      const targetWorkspace = workspaces[0];
      if (targetWorkspace) {
        const databases = await queryClient.fetchQuery(
          getWorkspaceDatabasesServerQuery(targetWorkspace.id, cookieHeader, {
            limit: 1,
          }),
        );

        if (Array.isArray(databases) && databases.length === 1) {
          const db = databases[0];
          if (db && typeof db.id !== "undefined") {
            redirect(`/workspaces/${targetWorkspace.id}/console/dashboard`);
          } else {
            redirect(`/workspaces/${targetWorkspace.id}/getting-started`);
          }
        } else {
          redirect(`/workspaces/${targetWorkspace.id}/getting-started`);
        }
      }
    }

    // If there is an owned workspace, use existing logic
    if (ownedWorkspace) {
      const databases = await queryClient.fetchQuery(
        getWorkspaceDatabasesServerQuery(ownedWorkspace.id, cookieHeader, {
          limit: 1,
        }),
      );

      if (Array.isArray(databases) && databases.length === 1) {
        const db = databases[0];
        if (db && typeof db.id !== "undefined") {
          redirect(`/workspaces/${ownedWorkspace.id}/console/dashboard`);
        } else {
          redirect(`/workspaces/${ownedWorkspace.id}/getting-started`);
        }
      } else {
        redirect(`/workspaces/${ownedWorkspace.id}/getting-started`);
      }
    }
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient!)}>
      <div className="relative flex h-screen w-full flex-col overflow-hidden">
        <div className="absolute inset-0 z-0 dark:hidden">
          <BackgroundPattern className="size-full" />
        </div>
        <OnboardingWrapper user={user} />
      </div>
    </HydrationBoundary>
  );
}
