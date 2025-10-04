"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"

export function LogoutButton() {
  const router = useRouter()

  const handleLogout = () => {
    localStorage.removeItem("eldAuth")
    router.push("/login")
  }

  return (
    <Button variant="outline" onClick={handleLogout} className="gap-2 bg-transparent">
      <LogOut className="h-4 w-4" />
      Logout
    </Button>
  )
}
