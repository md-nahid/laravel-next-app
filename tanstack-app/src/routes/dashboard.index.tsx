import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, Sparkles } from "lucide-react";

export const Route = createFileRoute("/dashboard/")({
	component: DashboardHome,
});

function DashboardHome() {
	return (
		<section className="welcome-panel">
			<div className="welcome-icon">
				<MessageCircle size={25} />
			</div>
			<p className="eyebrow">
				<Sparkles size={14} /> Your space to connect
			</p>
			<h1>Good to see you.</h1>
			<p>Choose someone from your people list to start a conversation.</p>
		</section>
	);
}
