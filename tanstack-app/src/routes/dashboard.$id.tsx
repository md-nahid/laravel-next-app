import { createFileRoute } from "@tanstack/react-router";
import { ChatView } from "#/components/chat-view";

export const Route = createFileRoute("/dashboard/$id")({
	component: ConversationPage,
});

function ConversationPage() {
	const { id } = Route.useParams();
	return <ChatView partnerId={id} />;
}
