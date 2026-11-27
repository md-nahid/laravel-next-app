import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, ShieldCheck } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import {
	ApiError,
	getCurrentUser,
	login,
	loginTwoFactor,
	queryKeys,
} from "#/lib/api";

export const Route = createFileRoute("/")({ component: LoginPage });

function LoginPage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { data: user } = useQuery({
		queryKey: queryKeys.me,
		queryFn: getCurrentUser,
		enabled: typeof window !== "undefined",
		retry: false,
	});
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [code, setCode] = useState("");
	const [challengeRequired, setChallengeRequired] = useState(false);
	const [message, setMessage] = useState("");
	const loginMutation = useMutation({
		mutationFn: login,
		onSuccess: (result) => {
			if (result?.two_factor) {
				setChallengeRequired(true);
				return;
			}
			void queryClient.invalidateQueries({ queryKey: queryKeys.me });
			void navigate({ to: "/dashboard" });
		},
		onError: (error) => setMessage(errorMessage(error)),
	});
	const challengeMutation = useMutation({
		mutationFn: () => loginTwoFactor({ code }),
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
		if (challengeRequired) {
			challengeMutation.mutate();
			return;
		}
		loginMutation.mutate({ email, password });
	}

	const pending = loginMutation.isPending || challengeMutation.isPending;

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
					<p className="eyebrow">A little closer, wherever you are</p>
					<h1>Good conversations make every day better.</h1>
					<p className="story-description">
						A simple, private space to catch up with the people who matter.
					</p>
				</div>
				<div className="story-footnote">
					<ShieldCheck size={17} /> Private, session-based sign in
				</div>
			</section>

			<section className="auth-panel">
				<div className="auth-card">
					<p className="eyebrow">Welcome back</p>
					<h2>{challengeRequired ? "Verify it’s you" : "Sign in to Convo"}</h2>
					<p className="muted">
						{challengeRequired
							? "Enter the 6-digit code from your authenticator app."
							: "Use your account details to continue your conversations."}
					</p>
					<form className="stack-form" onSubmit={submit}>
						{challengeRequired ? (
							<label className="field">
								<span>Authentication code</span>
								<input
									autoComplete="one-time-code"
									inputMode="numeric"
									maxLength={6}
									onChange={(event) => setCode(event.target.value)}
									required
									value={code}
								/>
							</label>
						) : (
							<>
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
										autoComplete="current-password"
										onChange={(event) => setPassword(event.target.value)}
										required
										type="password"
										value={password}
									/>
								</label>
							</>
						)}
						{message && (
							<p className="form-error" role="alert">
								{message}
							</p>
						)}
						<button className="primary-button" disabled={pending} type="submit">
							{pending
								? "Please wait…"
								: challengeRequired
									? "Verify and sign in"
									: "Sign in"}
							{!pending && <ArrowRight size={17} />}
						</button>
					</form>
					<p className="auth-switch">
						New to Convo? <Link to="/register">Create an account</Link>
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
