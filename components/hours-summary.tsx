"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, Moon, Truck, Briefcase, Calendar, RefreshCw } from "lucide-react"
import { getAllTrips } from "@/lib/trips-api"
import { transformTripToDailyLog } from "@/lib/transformTripToDailyLog"
import { DailyLog } from "@/lib/types"

interface HoursSummaryProps {
  dailyTotals?: {
    offDuty: number
    sleeper: number
    driving: number
    onDuty: number
  }
  weeklyTotals?: {
    offDuty: number
    sleeper: number
    driving: number
    onDuty: number
  }
}

export function HoursSummary({ dailyTotals, weeklyTotals }: HoursSummaryProps) {
  const [internalDailyTotals, setInternalDailyTotals] = useState({
    offDuty: 0,
    sleeper: 0,
    driving: 0,
    onDuty: 0,
  })

  const [internalWeeklyTotals, setInternalWeeklyTotals] = useState({
    offDuty: 0,
    sleeper: 0,
    driving: 0,
    onDuty: 0,
  })

  const [isLoading, setIsLoading] = useState(!dailyTotals)

  const displayDailyTotals = dailyTotals || internalDailyTotals
  const displayWeeklyTotals = weeklyTotals || internalWeeklyTotals

  useEffect(() => {
    if (dailyTotals) return

    const fetchData = async () => {
      try {
        setIsLoading(true)
        const trips = await getAllTrips()
        const dailyLogs: DailyLog[] = trips.map(transformTripToDailyLog)

        if (dailyLogs.length > 0) {
          const latestLog = dailyLogs[dailyLogs.length - 1]

          // ✅ Ensure we use correct numeric keys
          setInternalDailyTotals({
            offDuty: latestLog.totalOffDuty || 0,
            sleeper: latestLog.totalSleeper || 0,
            driving: latestLog.totalDriving || 0,
            onDuty: latestLog.totalOnDuty || 0,
          })

          const last7Days = dailyLogs.slice(-7)
          setInternalWeeklyTotals({
            offDuty: last7Days.reduce((sum, log) => sum + (log.totalOffDuty || 0), 0),
            sleeper: last7Days.reduce((sum, log) => sum + (log.totalSleeper || 0), 0),
            driving: last7Days.reduce((sum, log) => sum + (log.totalDriving || 0), 0),
            onDuty: last7Days.reduce((sum, log) => sum + (log.totalOnDuty || 0), 0),
          })
        }
      } catch (error) {
        console.error("❌ Failed to fetch hours data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [dailyTotals])

  const formatHours = (hours: number) => {
    const h = Math.floor(hours)
    const m = Math.round((hours - h) * 60)
    return `${h}h ${m}m`
  }

  const statusConfig = [
    {
      label: "Off Duty",
      icon: Clock,
      color: "bg-blue-500",
      textColor: "text-blue-700",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
      borderColor: "border-blue-200 dark:border-blue-800",
      daily: displayDailyTotals.offDuty,
      weekly: displayWeeklyTotals.offDuty,
    },
    {
      label: "Sleeper Berth",
      icon: Moon,
      color: "bg-indigo-500",
      textColor: "text-indigo-700 dark:text-indigo-300",
      bgColor: "bg-indigo-50 dark:bg-indigo-950/30",
      borderColor: "border-indigo-200 dark:border-indigo-800",
      daily: displayDailyTotals.sleeper,
      weekly: displayWeeklyTotals.sleeper,
    },
    {
      label: "Driving",
      icon: Truck,
      color: "bg-emerald-500",
      textColor: "text-emerald-700 dark:text-emerald-300",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
      borderColor: "border-emerald-200 dark:border-emerald-800",
      daily: displayDailyTotals.driving,
      weekly: displayWeeklyTotals.driving,
    },
    {
      label: "On Duty (Not Driving)",
      icon: Briefcase,
      color: "bg-amber-500",
      textColor: "text-amber-700 dark:text-amber-300",
      bgColor: "bg-amber-50 dark:bg-amber-950/30",
      borderColor: "border-amber-200 dark:border-amber-800",
      daily: displayDailyTotals.onDuty,
      weekly: displayWeeklyTotals.onDuty,
    },
  ]

  if (isLoading) {
    return (
      <Card className="border-2 border-primary/20 shadow-lg">
        <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-emerald-500/5">
          <CardTitle className="flex items-center gap-2 text-lg">
            <RefreshCw className="h-5 w-5 text-primary animate-spin" />
            Loading Hours Summary...
          </CardTitle>
        </CardHeader>
        <CardContent className="py-8 text-center text-muted-foreground">
          Fetching hours data from backend...
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Daily Totals */}
      <Card className="border-2 border-primary/20 shadow-lg">
        <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-emerald-500/5">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Clock className="h-5 w-5 text-primary" />
            Daily Hours Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          {statusConfig.map((status) => (
            <div
              key={status.label}
              className={`p-3 rounded-lg ${status.bgColor} border ${status.borderColor} transition-all hover:shadow-md`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-md ${status.color} shadow-sm`}>
                    <status.icon className="h-4 w-4 text-white" />
                  </div>
                  <span className={`font-medium text-sm ${status.textColor}`}>{status.label}</span>
                </div>
                <span className={`font-bold text-lg ${status.textColor}`}>{formatHours(status.daily)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Weekly Totals */}
      <Card className="border-2 border-secondary/20 shadow-lg">
        <CardHeader className="pb-3 bg-gradient-to-r from-secondary/5 to-primary/5">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-secondary" />
            Weekly Hours Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          {statusConfig.map((status) => (
            <div
              key={status.label}
              className={`p-3 rounded-lg ${status.bgColor} border ${status.borderColor} transition-all hover:shadow-md`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-md ${status.color} shadow-sm`}>
                    <status.icon className="h-4 w-4 text-white" />
                  </div>
                  <span className={`font-medium text-sm ${status.textColor}`}>{status.label}</span>
                </div>
                <span className={`font-bold text-lg ${status.textColor}`}>{formatHours(status.weekly)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
