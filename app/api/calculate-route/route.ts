import { NextResponse } from "next/server"
import type { CompleteTripData } from "@/lib/types"
import { calculateRoute, generateDailyLogs, calculateCompliance } from "@/lib/route-calculator"

export async function POST(request: Request) {
  try {
    const tripData: CompleteTripData = await request.json()

    // Calculate the route with stops
    const route = await calculateRoute(tripData)

    const dailyLogs = generateDailyLogs(route, tripData)

    // Calculate HOS compliance
    const compliance = calculateCompliance(tripData.currentCycleUsed, route)

    return NextResponse.json({
      route,
      dailyLogs,
      compliance,
    })
  } catch (error) {
    console.error("[v0] Error calculating route:", error)
    return NextResponse.json({ error: "Failed to calculate route" }, { status: 500 })
  }
}
