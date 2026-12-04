import { createFileRoute } from "@tanstack/react-router"
import {
  ChatContainerContent,
  ChatContainerRoot,
} from "@/components/ui/chat-container"
import { ChatConversations } from "@/components/chat/chat-conversations"
import { ChatForm } from "@/components/chat/chat-form"
import { ChatHeader } from "@/components/chat/chat-header"

export const Route = createFileRoute("/dashboard/$id")({
  component: ChatPage,
})

function ChatPage() {
  const { id } = Route.useParams()

  return (
    <div className="h-screen w-full overflow-hidden">
      <ChatHeader id={id} />
      <ChatContainerRoot className="h-[calc(100vh-13rem)] w-full overflow-y-auto">
        <ChatContainerContent>
          <ChatConversations id={id} />
        </ChatContainerContent>
      </ChatContainerRoot>
      <ChatForm id={id} />
    </div>
  )
}
