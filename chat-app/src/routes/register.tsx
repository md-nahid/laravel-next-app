import { createFileRoute } from "@tanstack/react-router"
import { View } from "@/components/auth/register-view"

export const Route = createFileRoute("/register")({
  component: RegisterPage,
})

function RegisterPage() {
  return <View />
}
