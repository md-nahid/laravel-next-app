
import { useEffect } from "react"

function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)")
    const updateTheme = () => {
      document.documentElement.classList.toggle("dark", colorScheme.matches)
    }

    updateTheme()
    colorScheme.addEventListener("change", updateTheme)
    return () => colorScheme.removeEventListener("change", updateTheme)
  }, [])

  return children
}

export { ThemeProvider }
