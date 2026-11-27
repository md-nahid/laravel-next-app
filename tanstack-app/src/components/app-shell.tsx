import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOut, MessageCircle, Users } from "lucide-react";
import { useState } from "react";
import { ApiError, getUsers, logout, queryKeys, type User } from "#/lib/api";

export function AppShell({
	children,
	user,
}: {
	children: React.ReactNode;
	user: User;
}) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const [message, setMessage] = useState("");
	const usersQuery = useQuery({
		queryKey: queryKeys.users,
		queryFn: getUsers,
		enabled: typeof window !== "undefined",
		retry: false,
	});
	const logoutMutation = useMutation({
		mutationFn: logout,
		onSuccess: () => {
			queryClient.clear();
			void navigate({ to: "/" });
		},
		onError: (error) => {
			setMessage(
				error instanceof ApiError ? error.message : "Unable to sign out.",
			);
		},
	});

	return (
		<div className="app-layout">
			<aside className="sidebar">
				<Link className="brand-lockup sidebar-brand" to="/dashboard">
					<span className="brand-mark">
						<MessageCircle size={19} />
					</span>
					<span>Convo</span>
				</Link>
				<div className="sidebar-section">
					<div className="section-heading">
						<span>
							<Users size={15} /> People
						</span>
						<span className="people-count">{usersQuery.data?.length ?? 0}</span>
					</div>
					<div className="people-list">
						{usersQuery.isPending && (
							<p className="sidebar-note">Loading people…</p>
						)}
						{usersQuery.isError && (
							<p className="sidebar-error">
								{usersQuery.error instanceof ApiError
									? usersQuery.error.message
									: "Unable to load people."}
							</p>
						)}
						{usersQuery.data?.map((person) => {
							const active = pathname === `/dashboard/${person.id}`;
							return (
								<Link
									className={`person-link${active ? " active" : ""}`}
									key={person.id}
									params={{ id: String(person.id) }}
									to="/dashboard/$id"
								>
									<Avatar name={person.name} />
									<span className="person-name">{person.name}</span>
								</Link>
							);
						})}
						{usersQuery.data?.length === 0 && (
							<p className="sidebar-note">No other accounts yet.</p>
						)}
					</div>
				</div>
				<div className="sidebar-bottom">
					{message && (
						<p className="sidebar-error" role="alert">
							{message}
						</p>
					)}
					<div className="account-row">
						<Avatar name={user.name} />
						<div className="account-copy">
							<strong>{user.name}</strong>
							<span>{user.email}</span>
						</div>
						<button
							aria-label="Sign out"
							className="icon-button"
							disabled={logoutMutation.isPending}
							onClick={() => logoutMutation.mutate()}
							title="Sign out"
							type="button"
						>
							<LogOut size={17} />
						</button>
					</div>
				</div>
			</aside>
			<main className="app-main">
				<div className="mobile-brand">
					<MessageCircle size={18} /> Convo
				</div>
				{children}
			</main>
		</div>
	);
}

export function Avatar({
	name,
	small = false,
}: {
	name: string;
	small?: boolean;
}) {
	return (
		<span
			className={`avatar${small ? " avatar-small" : ""}`}
			aria-hidden="true"
		>
			{name.trim().charAt(0).toUpperCase() || "?"}
		</span>
	);
}
