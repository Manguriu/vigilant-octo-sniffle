import { Suspense } from "react"
import { ResultsContent } from "@/components/results-content"
import { AuthCheck } from "@/components/auth-check"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Trip Results | ELD Compliance Calculator",
  description: "View your calculated route, HOS compliance status, and downloadable DOT daily log sheets",
}

export default function ResultsPage() {
  return (
    <AuthCheck>
      <main className="min-h-screen bg-background">
        <Suspense
          fallback={
            <div className="container mx-auto px-4 py-8">
              <div className="text-center py-12">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent mb-4" />
                <h2 className="text-2xl font-bold mb-2">Calculating your route...</h2>
                <p className="text-muted-foreground">Analyzing HOS compliance and generating log sheets</p>
              </div>
            </div>
          }
        >
          <ResultsContent />
        </Suspense>
      </main>
    </AuthCheck>
  )
}
