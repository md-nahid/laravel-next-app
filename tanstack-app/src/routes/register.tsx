import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MessageCircle } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { ApiError, getCurrentUser, queryKeys, register } from "#/lib/api";

export const Route = createFileRoute("/register")({ component: RegisterPage });

function RegisterPage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { data: user } = useQuery({
		queryKey: queryKeys.me,
		queryFn: getCurrentUser,
		enabled: typeof window !== "undefined",
		retry: false,
	});
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [message, setMessage] = useState("");
	const mutation = useMutation({
		mutationFn: register,
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: queryKeys.me });
			void navigate({ to: "/dashboard" });
		},
		onError: (error) => setMessage(errorMessage(error)),
	});

	useEffect(() => {
		if (user) void navigate({ to: "/dashboard" });
	}, [navigate, user]);

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setMessage("");
		if (password !== confirmation) {
			setMessage("Passwords do not match.");
			return;
		}
		if (password.length < 8) {
			setMessage("Password must be at least 8 characters.");
			return;
		}
		mutation.mutate({
			name: name.trim(),
			email: email.trim(),
			password,
			password_confirmation: confirmation,
		});
	}

	return (
		<main className="auth-page">
			<section className="auth-story">
				<div className="brand-lockup">
					<span className="brand-mark">
						<MessageCircle size={21} />
					</span>
					<span>Convo</span>
				</div>
				<div className="story-copy">
					<p className="eyebrow">Your people, one message away</p>
					<h1>Make room for more meaningful moments.</h1>
					<p className="story-description">
						Create your account and start a conversation.
					</p>
				</div>
			</section>
			<section className="auth-panel">
				<div className="auth-card">
					<p className="eyebrow">Get started</p>
					<h2>Create your account</h2>
					<p className="muted">A few details and you’re ready to go.</p>
					<form className="stack-form" onSubmit={submit}>
						<label className="field">
							<span>Name</span>
							<input
								autoComplete="name"
								onChange={(event) => setName(event.target.value)}
								required
								value={name}
							/>
						</label>
						<label className="field">
							<span>Email address</span>
							<input
								autoComplete="email"
								onChange={(event) => setEmail(event.target.value)}
								required
								type="email"
								value={email}
							/>
						</label>
						<label className="field">
							<span>Password</span>
							<input
								autoComplete="new-password"
								minLength={8}
								onChange={(event) => setPassword(event.target.value)}
								required
								type="password"
								value={password}
							/>
						</label>
						<label className="field">
							<span>Confirm password</span>
							<input
								autoComplete="new-password"
								onChange={(event) => setConfirmation(event.target.value)}
								required
								type="password"
								value={confirmation}
							/>
						</label>
						{message && (
							<p className="form-error" role="alert">
								{message}
							</p>
						)}
						<button
							className="primary-button"
							disabled={mutation.isPending}
							type="submit"
						>
							{mutation.isPending ? "Creating account…" : "Create account"}
							{!mutation.isPending && <ArrowRight size={17} />}
						</button>
					</form>
					<p className="auth-switch">
						Already have an account? <Link to="/">Sign in</Link>
					</p>
				</div>
			</section>
		</main>
	);
}

function errorMessage(error: unknown): string {
	if (error instanceof ApiError) return error.message;
	return "Something went wrong. Please try again.";
}
