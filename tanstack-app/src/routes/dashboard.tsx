import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "#/components/app-shell";
import { ApiError, getCurrentUser, queryKeys } from "#/lib/api";

export const Route = createFileRoute("/dashboard")({
	component: DashboardLayout,
});

function DashboardLayout() {
	const navigate = useNavigate();
	const userQuery = useQuery({
		queryKey: queryKeys.me,
		queryFn: getCurrentUser,
		enabled: typeof window !== "undefined",
		retry: false,
	});

	useEffect(() => {
		if (userQuery.error instanceof ApiError && userQuery.error.status === 401) {
			void navigate({ to: "/" });
		}
	}, [navigate, userQuery.error]);

	if (userQuery.error instanceof ApiError && userQuery.error.status === 401) {
		return <div className="loading-screen">Connecting to your account…</div>;
	}
	if (userQuery.isPending || !userQuery.data) {
		if (userQuery.isError) {
			return (
				<div className="loading-screen">
					<p>
						{userQuery.error instanceof Error
							? userQuery.error.message
							: "Unable to connect to your account."}
					</p>
					<button
						className="secondary-button"
						onClick={() => void userQuery.refetch()}
						type="button"
					>
						Try again
					</button>
				</div>
			);
		}
		return <div className="loading-screen">Connecting to your account…</div>;
	}

	return (
		<AppShell user={userQuery.data}>
			<Outlet />
		</AppShell>
	);
}
