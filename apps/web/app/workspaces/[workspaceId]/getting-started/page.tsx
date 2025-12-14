import OnboardingUser from "@/components/onboarding/onboarding-user";
import CreateDatabaseForm from "@/components/workspace/getting-started/create-database-form";
import { getServerSession } from "@/lib/auth";
import { getWorkspaceDatabasesServerQuery } from "@/lib/queries/databases";
import {
  getWorkspaceServerQuery,
  getWorkspacesServerQuery,
} from "@/lib/queries/workspaces";
import BackgroundPattern from "@repo/ui/svgs/background-pattern";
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

const getGetstartedData = cache(async (workspaceId: string) => {
  const { session, user, cookieHeader } = await getSessionData();

  if (!session) {
    return {
      session: null,
      user: null,
      workspace: null,
      databases: null,
      queryClient: null,
      cookieHeader: null,
      workspaces: null,
    };
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
      },
    },
  });

  // Fetch user workspaces first
  const workspaces = await queryClient.fetchQuery(
    getWorkspacesServerQuery(session.user_id, cookieHeader, {
      limit: 1,
    }),
  );

  // Fetch workspace info
  const workspace = await queryClient.fetchQuery(
    getWorkspaceServerQuery(workspaceId, cookieHeader),
  );

  // If no workspace found, return early
  if (!workspace) {
    queryClient.setQueryData(["session"], session);
    return {
      session,
      user,
      workspace: null,
      databases: null,
      queryClient,
      cookieHeader,
      workspaces,
    };
  }

  // If workspace exists, fetch databases for the workspace
  const databases = await queryClient.fetchQuery(
    getWorkspaceDatabasesServerQuery(workspaceId, cookieHeader, {
      limit: 1,
    }),
  );

  queryClient.setQueryData(["session"], session);

  return {
    session,
    user,
    workspace,
    databases,
    queryClient,
    cookieHeader,
    workspaces,
  };
});

export async function generateMetadata(props: {
  params: Promise<{ workspaceId: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const workspaceId = params.workspaceId;
  const data = await getGetstartedData(workspaceId);

  if (!data.session) {
    return {
      title: "Login Required | SpinDB",
      description: "Please sign in to access your workspace",
    };
  }

  if (data.workspace) {
    return {
      title: `${data.workspace.name ?? "Workspace"} | Getting Started • SpinDB`,
      description: `Getting started with ${data.workspace.name ?? "your workspace"} on SpinDB`,
    };
  }

  return {
    title: "Workspace Not Found | SpinDB",
    description: "Workspace not found — create or select a workspace",
  };
}

export default async function GettingStartedPage(props: {
  params: Promise<{ workspaceId: string }>;
}) {
  const params = await props.params;
  const workspaceId = params.workspaceId;
  const data = await getGetstartedData(workspaceId);

  if (!data.session) {
    redirect("/auth/signin");
  }

  const { workspace, databases, queryClient, user } = data;

  if (!workspace) {
    redirect("/onboarding");
  }

  console.log("databases", databases);

  if (Array.isArray(databases) && databases.length > 0) {
    redirect(`/workspaces/${workspaceId}/console/dashboard`);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient!)}>
      <main className="min-h-screen flex items-center justify-center p-8 relative overflow-hidden">
        <OnboardingUser
          user={user!}
          className="absolute top-5 right-5 z-20 animate-in fade-in slide-in-from-top-4 duration-700"
        />

        <div className="absolute inset-0 -z-10 dark:hidden animate-in fade-in duration-1000">
          <BackgroundPattern className="size-full" />
        </div>

        <div className="mx-auto w-full max-w-xl p-6 space-y-4 relative z-10">
          <div className="flex flex-col items-center text-center space-y-2 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <h1 className="text-3xl font-semibold bg-linear-to-r from-foreground to-foreground/70 bg-clip-text">
              Getting Started
            </h1>
            <p className="max-w-sm w-full text-sm text-muted-foreground">
              Create your first database. Choose a database type and configure
              it in seconds.
            </p>
          </div>

          <div
            className="animate-in fade-in slide-in-from-bottom-8 duration-700"
            style={{ animationDelay: "200ms", animationFillMode: "backwards" }}
          >
            <CreateDatabaseForm />
          </div>
        </div>
      </main>
    </HydrationBoundary>
  );
}
