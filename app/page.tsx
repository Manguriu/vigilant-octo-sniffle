import { DailyLogForm } from "@/components/daily-log-form"
import { DailyLogList } from "@/components/daily-log-list"
import { AuthCheck } from "@/components/auth-check"
import { LogoutButton } from "@/components/logout-button"
import { Truck } from "lucide-react"
import { DailyLogSheets } from "@/components/daily-log-sheets"

export default function HomePage() {
  return (
    <AuthCheck>
      <main className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-gradient-to-br from-primary to-emerald-600 rounded-2xl shadow-lg">
                  <Truck className="h-12 w-12 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-foreground">ELD Daily Log Generator</h1>
                  <p className="text-muted-foreground text-lg mt-1">
                    Enter your daily schedule to generate DOT-compliant log sheets
                  </p>
                </div>
              </div>
              <LogoutButton />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <DailyLogForm />
            </div>
            <div className="lg:sticky lg:top-8 lg:self-start">
              <DailyLogList />
            </div>
          </div>
        </div>
      </main>
    </AuthCheck>
  )
}
