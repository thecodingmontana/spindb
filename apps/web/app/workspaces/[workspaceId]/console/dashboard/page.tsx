// import { getServerSession } from "@/lib/auth";
// import { cookies } from "next/headers";
// import { cache } from "react";

// const getSessionData = cache(async () => {
//   const cookieStore = await cookies();
//   const cookieHeader = cookieStore.toString();
//   const serverSessionData = await getServerSession(cookieHeader);
//   return { ...serverSessionData, cookieHeader };
// });

export default function DashboardPage() {
  return <div>Dashboard</div>;
}
