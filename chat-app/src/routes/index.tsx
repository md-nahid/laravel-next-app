import { createFileRoute } from "@tanstack/react-router"
import { View } from "@/components/auth/login-view"

export const Route = createFileRoute("/")({
  component: LoginPage,
})

function LoginPage() {
  return <View />
}
