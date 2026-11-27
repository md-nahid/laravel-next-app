import { useQueryClient } from "@tanstack/react-query";
import type { ChannelAuthorizationHandler } from "pusher-js";
import { useEffect } from "react";
import {
	authorizeBroadcast,
	type ConversationBroadcast,
	queryKeys,
} from "#/lib/api";

const appKey = import.meta.env.VITE_REVERB_APP_KEY;
const host = import.meta.env.VITE_REVERB_HOST;
const port = Number(import.meta.env.VITE_REVERB_PORT ?? 8080);
const scheme = import.meta.env.VITE_REVERB_SCHEME ?? "http";

export function useChatRealtime({
	currentUserId,
	partnerId,
}: {
	currentUserId?: number;
	partnerId: string;
}) {
	const queryClient = useQueryClient();

	useEffect(() => {
		const numericPartnerId = Number(partnerId);
		if (
			typeof window === "undefined" ||
			!currentUserId ||
			!Number.isSafeInteger(numericPartnerId) ||
			numericPartnerId <= 0 ||
			!appKey ||
			!host
		) {
			return;
		}

		let cancelled = false;
		let disconnect: (() => void) | undefined;
		void Promise.all([import("laravel-echo"), import("pusher-js")])
			.then(([echoModule, pusherModule]) => {
				if (cancelled) return;
				const Pusher = pusherModule.default;
				const Echo = echoModule.default;
				const authorizeChannel: ChannelAuthorizationHandler = (
					params,
					callback,
				) => {
					void authorizeBroadcast(params.socketId, params.channelName)
						.then((data) => callback(null, data))
						.catch((error: unknown) => {
							callback(
								error instanceof Error
									? error
									: new Error("Channel authorization failed."),
								null,
							);
						});
				};
				const pusher = new Pusher(appKey, {
					cluster: "mt1",
					wsHost: host,
					wsPort: port,
					wssPort: port,
					forceTLS: scheme === "https",
					enabledTransports: scheme === "https" ? ["wss"] : ["ws", "wss"],
					channelAuthorization: {
						customHandler: authorizeChannel,
					},
				});
				const echo = new Echo({
					broadcaster: "reverb",
					key: appKey,
					client: pusher,
				});
				echo
					.private(`users.${currentUserId}`)
					.listen(".message.sent", (event: ConversationBroadcast) => {
						if (
							event.receiver_id === currentUserId &&
							event.sender_id === numericPartnerId
						) {
							void queryClient.invalidateQueries({
								queryKey: queryKeys.conversation(partnerId),
							});
						}
					});
				disconnect = () => echo.disconnect();
			})
			.catch((error: unknown) => {
				console.error("Unable to initialize realtime chat.", error);
			});

		return () => {
			cancelled = true;
			disconnect?.();
		};
	}, [currentUserId, partnerId, queryClient]);
}
