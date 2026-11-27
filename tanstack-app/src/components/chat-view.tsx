import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowLeft,
	MoreHorizontal,
	Send,
	Trash2,
	UserRoundCheck,
	UserRoundX,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "#/components/app-shell";
import {
	ApiError,
	blockUser,
	type Conversation,
	deleteConversation,
	getConversation,
	getCurrentUser,
	getSelectedUser,
	queryKeys,
	sendMessage,
	unblockUser,
} from "#/lib/api";
import { useChatRealtime } from "#/lib/realtime";

export function ChatView({ partnerId }: { partnerId: string }) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const [message, setMessage] = useState("");
	const [notice, setNotice] = useState("");
	const [menuOpen, setMenuOpen] = useState(false);
	const [deleteConfirm, setDeleteConfirm] = useState(false);
	const messageEnd = useRef<HTMLDivElement>(null);
	const previousLatestId = useRef<number | undefined>(undefined);
	const partnerQuery = useQuery({
		queryKey: queryKeys.selectedUser(partnerId),
		queryFn: () => getSelectedUser(partnerId),
		enabled: typeof window !== "undefined",
		retry: false,
	});
	const currentUserQuery = useQuery({
		queryKey: queryKeys.me,
		queryFn: getCurrentUser,
		enabled: typeof window !== "undefined",
		retry: false,
	});
	const messagesQuery = useInfiniteQuery({
		queryKey: queryKeys.conversation(partnerId),
		queryFn: ({ pageParam }) => getConversation(partnerId, pageParam),
		initialPageParam: 1,
		getNextPageParam: (lastPage) =>
			lastPage.current_page < lastPage.last_page
				? lastPage.current_page + 1
				: undefined,
		enabled:
			typeof window !== "undefined" && Number.isSafeInteger(Number(partnerId)),
	});
	const messages = useMemo(
		() =>
			messagesQuery.data?.pages
				.flatMap((page) => page.data)
				.sort((a, b) => a.id - b.id) ?? [],
		[messagesQuery.data],
	);
	useChatRealtime({ currentUserId: currentUserQuery.data?.id, partnerId });

	const sendMutation = useMutation({
		mutationFn: () => sendMessage(partnerId, message.trim()),
		onSuccess: async () => {
			setMessage("");
			setNotice("");
			await queryClient.invalidateQueries({
				queryKey: queryKeys.conversation(partnerId),
			});
		},
		onError: (error) => setNotice(errorMessage(error)),
	});
	const blockMutation = useMutation({
		mutationFn: () =>
			partnerQuery.data?.is_blocked_by_me
				? unblockUser(partnerId)
				: blockUser(partnerId),
		onSuccess: async (result) => {
			setMenuOpen(false);
			setNotice(result.message);
			await queryClient.invalidateQueries({
				queryKey: queryKeys.selectedUser(partnerId),
			});
		},
		onError: (error) => setNotice(errorMessage(error)),
	});
	const deleteMutation = useMutation({
		mutationFn: () => deleteConversation(partnerId),
		onSuccess: async (result) => {
			setDeleteConfirm(false);
			setMenuOpen(false);
			setNotice(result.message);
			await queryClient.invalidateQueries({
				queryKey: queryKeys.conversation(partnerId),
			});
		},
		onError: (error) => setNotice(errorMessage(error)),
	});

	useEffect(() => {
		if (!partnerQuery.data) return;
		if (
			messagesQuery.isError &&
			messagesQuery.error instanceof ApiError &&
			messagesQuery.error.status === 401
		) {
			void navigate({ to: "/" });
		}
	}, [messagesQuery.error, messagesQuery.isError, navigate, partnerQuery.data]);

	useEffect(() => {
		const newestId = messages.at(-1)?.id;
		if (newestId === undefined) return;
		const initialLoad = previousLatestId.current === undefined;
		const hasNewMessage = previousLatestId.current !== newestId;
		previousLatestId.current = newestId;
		if (hasNewMessage) {
			messageEnd.current?.scrollIntoView({
				behavior: initialLoad ? "instant" : "smooth",
				block: "end",
			});
		}
	}, [messages]);

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (
			!message.trim() ||
			sendMutation.isPending ||
			partnerQuery.data?.is_blocking_me
		)
			return;
		sendMutation.mutate();
	}

	if (partnerQuery.isPending)
		return <div className="loading-screen">Opening conversation…</div>;
	if (partnerQuery.isError || !partnerQuery.data) {
		return (
			<section className="conversation-error">
				<p>{errorMessage(partnerQuery.error)}</p>
				<button
					className="text-button"
					onClick={() => void navigate({ to: "/dashboard" })}
					type="button"
				>
					<ArrowLeft size={15} /> Back to people
				</button>
			</section>
		);
	}

	const partner = partnerQuery.data;
	const blockedByPartner = partner.is_blocking_me;

	return (
		<section className="conversation">
			<header className="conversation-header">
				<div className="conversation-person">
					<Avatar name={partner.name} />
					<div>
						<h1>{partner.name}</h1>
						<p>
							{blockedByPartner
								? "You can’t message this person"
								: "Your private conversation"}
						</p>
					</div>
				</div>
				<div className="menu-wrap">
					<button
						aria-expanded={menuOpen}
						aria-label="Conversation options"
						className="icon-button"
						onClick={() => setMenuOpen((open) => !open)}
						type="button"
					>
						<MoreHorizontal size={20} />
					</button>
					{menuOpen && (
						<div className="action-menu">
							<button
								disabled={blockMutation.isPending}
								onClick={() => blockMutation.mutate()}
								type="button"
							>
								{partner.is_blocked_by_me ? (
									<UserRoundCheck size={16} />
								) : (
									<UserRoundX size={16} />
								)}
								{partner.is_blocked_by_me ? "Unblock person" : "Block person"}
							</button>
							<button
								className="danger-action"
								onClick={() => setDeleteConfirm(true)}
								type="button"
							>
								<Trash2 size={16} /> Delete conversation
							</button>
						</div>
					)}
				</div>
			</header>

			{notice && <output className="notice">{notice}</output>}
			<div className="message-scroll">
				<div className="message-list">
					{messagesQuery.hasNextPage && (
						<button
							className="older-button"
							disabled={messagesQuery.isFetchingNextPage}
							onClick={() => void messagesQuery.fetchNextPage()}
							type="button"
						>
							<ArrowDown size={14} />
							{messagesQuery.isFetchingNextPage
								? "Loading older messages…"
								: "Load older messages"}
						</button>
					)}
					{messagesQuery.isPending && (
						<p className="empty-messages">Loading messages…</p>
					)}
					{messagesQuery.isError && (
						<p className="form-error">{errorMessage(messagesQuery.error)}</p>
					)}
					{messages.length === 0 && !messagesQuery.isPending && (
						<div className="empty-messages">
							<span className="welcome-icon">
								<Send size={20} />
							</span>
							<p>Say hello to {partner.name}.</p>
							<span>This is the start of your conversation.</span>
						</div>
					)}
					{messages.map((item) => (
						<MessageBubble key={item.id} conversation={item} />
					))}
					<div ref={messageEnd} />
				</div>
			</div>

			<footer className="composer-wrap">
				{blockedByPartner && (
					<p className="blocked-notice">
						You are blocked by this person and cannot send messages.
					</p>
				)}
				<form className="composer" onSubmit={submit}>
					<input
						aria-label="Write your message"
						maxLength={500}
						onChange={(event) => setMessage(event.target.value)}
						placeholder={
							blockedByPartner ? "Messaging is unavailable" : "Write a message…"
						}
						value={message}
						disabled={blockedByPartner || sendMutation.isPending}
					/>
					<button
						aria-label="Send message"
						className="send-button"
						disabled={
							!message.trim() || blockedByPartner || sendMutation.isPending
						}
						type="submit"
					>
						<Send size={17} />
					</button>
				</form>
				<p className="composer-hint">
					Press Enter to send · Up to 500 characters
				</p>
			</footer>

			{deleteConfirm && (
				<div className="modal-backdrop">
					<div
						className="confirm-card"
						role="dialog"
						aria-modal="true"
						aria-labelledby="delete-title"
					>
						<div className="confirm-icon">
							<Trash2 size={20} />
						</div>
						<h2 id="delete-title">Delete this conversation?</h2>
						<p>
							This hides existing messages from your view only. The other person
							keeps their history, and new messages will appear here as a fresh
							conversation.
						</p>
						<div className="confirm-actions">
							<button
								className="secondary-button"
								disabled={deleteMutation.isPending}
								onClick={() => setDeleteConfirm(false)}
								type="button"
							>
								Cancel
							</button>
							<button
								className="danger-button"
								disabled={deleteMutation.isPending}
								onClick={() => deleteMutation.mutate()}
								type="button"
							>
								{deleteMutation.isPending ? "Deleting…" : "Delete conversation"}
							</button>
						</div>
					</div>
				</div>
			)}
		</section>
	);
}

function MessageBubble({ conversation }: { conversation: Conversation }) {
	const time = new Date(conversation.created_at).toLocaleTimeString([], {
		hour: "numeric",
		minute: "2-digit",
	});
	return (
		<div className={`message-row${conversation.is_mine ? " outgoing" : ""}`}>
			{!conversation.is_mine && (
				<Avatar name={conversation.sender.name} small />
			)}
			<div className="message-content">
				<div className="message-bubble">{conversation.message}</div>
				<span className="message-time">{time}</span>
			</div>
		</div>
	);
}

function errorMessage(error: unknown): string {
	if (error instanceof ApiError) return error.message;
	if (error instanceof Error) return error.message;
	return "Something went wrong. Please try again.";
}
