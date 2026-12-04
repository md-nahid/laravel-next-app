import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Outlet } from "@tanstack/react-router"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { apiQuery } from "@/_api/client"

export const Route = createFileRoute("/dashboard")({
  component: DashboardLayout,
})

function DashboardLayout() {
  const userQuery = useQuery({
    ...apiQuery.me.query(),
    enabled: typeof window !== "undefined",
  })

  if (userQuery.isError) {
    return (
      <div className="loading-screen">
        <p>Unable to connect to your account.</p>
        <button
          className="secondary-button"
          onClick={() => void userQuery.refetch()}
          type="button"
        >
          Try again
        </button>
      </div>
    )
  }

  if (userQuery.isPending || !userQuery.data) {
    return <div className="loading-screen">Connecting to your account…</div>
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
