export type User = {
	id: number;
	name: string;
	email: string;
};

export type SelectedUser = User & {
	is_blocked_by_me: boolean;
	is_blocking_me: boolean;
};

export type Conversation = {
	id: number;
	sender: User;
	receiver: User;
	message: string;
	is_mine: boolean;
	created_at: string;
	updated_at: string;
};

export type ConversationBroadcast = {
	id: number;
	sender_id: number;
	receiver_id: number;
	message: string;
	created_at: string;
	updated_at: string;
};

export type Paginated<T> = {
	current_page: number;
	data: T[];
	last_page: number;
	per_page: number;
	total: number;
};

export type LoginResult = {
	two_factor?: boolean;
};

export type BroadcastAuthorization = {
	auth: string;
	channel_data?: string;
	shared_secret?: string;
};

export const queryKeys = {
	me: ["me"] as const,
	users: ["users"] as const,
	selectedUser: (id: string) => ["users", id] as const,
	conversation: (id: string) => ["conversations", id] as const,
};

export class ApiError extends Error {
	constructor(
		message: string,
		public readonly status: number,
		public readonly validationErrors?: Record<string, string[]>,
	) {
		super(message);
		this.name = "ApiError";
	}
}

const apiOrigin = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

function apiUrl(path: string): string {
	if (!apiOrigin) {
		throw new Error(
			"VITE_API_URL is not set. Add it to tanstack-app/.env.local.",
		);
	}
	return `${apiOrigin}${path.startsWith("/") ? path : `/${path}`}`;
}

function xsrfHeaders(): Record<string, string> {
	const token = document.cookie
		.split("; ")
		.find((cookie) => cookie.startsWith("XSRF-TOKEN="))
		?.slice("XSRF-TOKEN=".length);

	return token ? { "X-XSRF-TOKEN": decodeURIComponent(token) } : {};
}

async function ensureCsrfCookie(): Promise<void> {
	const response = await fetch(apiUrl("/sanctum/csrf-cookie"), {
		credentials: "include",
		headers: {
			Accept: "application/json",
			"X-Requested-With": "XMLHttpRequest",
		},
	});
	if (!response.ok) {
		throw new ApiError(
			"Unable to initialize the secure session.",
			response.status,
		);
	}
}

async function request<T>(
	path: string,
	init: RequestInit = {},
): Promise<T | undefined> {
	const method = (init.method ?? "GET").toUpperCase();
	const headers = new Headers(init.headers);
	headers.set("Accept", "application/json");
	headers.set("X-Requested-With", "XMLHttpRequest");
	if (method !== "GET" && method !== "HEAD") {
		await ensureCsrfCookie();
		for (const [key, value] of Object.entries(xsrfHeaders()))
			headers.set(key, value);
	}
	if (init.body && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}

	const response = await fetch(apiUrl(path), {
		...init,
		method,
		headers,
		credentials: "include",
	});
	const raw = await response.text();
	let data: unknown;
	if (raw) {
		try {
			data = JSON.parse(raw);
		} catch {
			if (!response.ok) {
				throw new ApiError(raw, response.status);
			}
			throw new ApiError(
				"The server returned an invalid response.",
				response.status,
			);
		}
	}
	if (!response.ok) {
		const payload =
			typeof data === "object" && data !== null
				? (data as { message?: unknown; errors?: Record<string, string[]> })
				: undefined;
		const validationMessage = payload?.errors
			? Object.values(payload.errors).flat()[0]
			: undefined;
		const message =
			(typeof payload?.message === "string" && payload.message) ||
			validationMessage ||
			`Request failed (${response.status}).`;
		throw new ApiError(message, response.status, payload?.errors);
	}
	return data as T | undefined;
}

export function getCurrentUser(): Promise<User> {
	return request<User>("/api/user").then(requireResponse);
}

export function getUsers(): Promise<User[]> {
	return request<User[]>("/api/users?pagination=false").then(requireResponse);
}

export function getSelectedUser(id: string): Promise<SelectedUser> {
	return request<SelectedUser>(`/api/users/${encodeURIComponent(id)}`).then(
		requireResponse,
	);
}

export function getConversation(
	id: string,
	page: number,
): Promise<Paginated<Conversation>> {
	return request<Paginated<Conversation>>(
		`/api/conversations/${encodeURIComponent(id)}?per_page=20&page=${page}`,
	).then(requireResponse);
}

export async function login(input: {
	email: string;
	password: string;
}): Promise<LoginResult | undefined> {
	return request<LoginResult>("/api/login", {
		method: "POST",
		body: JSON.stringify(input),
	});
}

export async function loginTwoFactor(input: { code: string }): Promise<void> {
	await request<void>("/api/two-factor-challenge", {
		method: "POST",
		body: JSON.stringify(input),
	});
}

export async function register(input: {
	name: string;
	email: string;
	password: string;
	password_confirmation: string;
}): Promise<void> {
	await request<void>("/api/register", {
		method: "POST",
		body: JSON.stringify(input),
	});
}

export async function logout(): Promise<void> {
	await request<void>("/api/logout", { method: "POST", body: "{}" });
}

export async function sendMessage(id: string, message: string): Promise<void> {
	await request<void>(`/api/conversations/${encodeURIComponent(id)}`, {
		method: "POST",
		body: JSON.stringify({ message }),
	});
}

export async function deleteConversation(
	id: string,
): Promise<{ message: string }> {
	return requireResponse(
		await request<{ message: string }>(
			`/api/conversations/${encodeURIComponent(id)}`,
			{ method: "DELETE" },
		),
	);
}

export async function blockUser(id: string): Promise<{ message: string }> {
	return requireResponse(
		await request<{ message: string }>(
			`/api/blocks/${encodeURIComponent(id)}`,
			{ method: "POST", body: "{}" },
		),
	);
}

export async function unblockUser(id: string): Promise<{ message: string }> {
	return requireResponse(
		await request<{ message: string }>(
			`/api/blocks/${encodeURIComponent(id)}`,
			{ method: "DELETE" },
		),
	);
}

export async function authorizeBroadcast(
	socketId: string,
	channelName: string,
): Promise<BroadcastAuthorization> {
	await ensureCsrfCookie();
	const response = await fetch(apiUrl("/broadcasting/auth"), {
		method: "POST",
		credentials: "include",
		headers: {
			Accept: "application/json",
			"Content-Type": "application/x-www-form-urlencoded",
			"X-Requested-With": "XMLHttpRequest",
			...xsrfHeaders(),
		},
		body: new URLSearchParams({
			socket_id: socketId,
			channel_name: channelName,
		}),
	});
	const raw = await response.text();
	if (!response.ok) {
		throw new ApiError(
			raw || "Unable to authorize the private chat channel.",
			response.status,
		);
	}
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		throw new ApiError(
			"The server returned an invalid channel authorization response.",
			response.status,
		);
	}
	if (
		typeof data === "object" &&
		data !== null &&
		"auth" in data &&
		typeof data.auth === "string"
	) {
		return data as BroadcastAuthorization;
	}
	throw new ApiError(
		"The server returned an invalid channel authorization response.",
		response.status,
	);
}

function requireResponse<T>(value: T | undefined): T {
	if (value === undefined) {
		throw new ApiError("The server returned an empty response.", 200);
	}
	return value;
}
