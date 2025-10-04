"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, FileText, Clock, Truck, Moon, Briefcase } from "lucide-react"
import { ELDLogCanvas } from "@/components/eld-log-canvas"
import { TripMap } from "@/components/trip-map"
import { getAllTrips } from "@/lib/trips-api"
import { transformTripToDailyLog } from "@/lib/transformTripToDailyLog"
import type { DailyLog } from "@/lib/types"

export function DailyLogSheets() {
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchLogs() {
      try {
        const trips = await getAllTrips()
        const dailyLogs = trips.map(transformTripToDailyLog)
        setLogs(dailyLogs)
      } catch (error) {
        console.error("Error fetching logs:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchLogs()
  }, [])

  const handleDownloadAll = () => {
    logs.forEach((log, index) => {
      setTimeout(() => {
        const canvas = document.getElementById(`log-canvas-${index}`) as HTMLCanvasElement
        if (canvas) {
          const link = document.createElement("a")
          link.download = `eld-log-${log.date}.png`
          link.href = canvas.toDataURL()
          link.click()
        }
      }, index * 100)
    })
  }

  const formatHours = (hours: number) => {
    const h = Math.floor(hours)
    const m = Math.round((hours - h) * 60)
    return `${h}h ${m}m`
  }

  if (loading) {
    return (
      <Card className="border-2 border-primary/20 shadow-2xl p-8 text-center text-muted-foreground">
        Loading log sheets...
      </Card>
    )
  }

  if (logs.length === 0) {
    return (
      <Card className="border-2 border-primary/20 shadow-2xl p-8 text-center text-muted-foreground">
        No log sheets available yet.
      </Card>
    )
  }

  return (
    <Card className="border-2 border-primary/20 shadow-2xl">
      <CardHeader className="bg-gradient-to-r from-primary/10 via-emerald-500/10 to-blue-500/10 pb-6">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3 text-2xl">
            <div className="p-2 bg-primary rounded-lg shadow-md">
              <FileText className="h-6 w-6 text-primary-foreground" />
            </div>
            Generated ELD Log Sheets
          </CardTitle>
          <Button onClick={handleDownloadAll} variant="default" size="lg" className="gap-2 shadow-lg">
            <Download className="h-5 w-5" />
            Download All
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-8 pt-8">
        {logs.map((log, index) => (
          <div key={index} className="space-y-6">
            <div className="bg-gradient-to-r from-primary/5 to-emerald-500/5 p-6 rounded-xl border-2 border-primary/20">
              <h3 className="font-bold text-2xl mb-4 text-primary">
                {new Date(log.date).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-lg border border-emerald-200 dark:border-emerald-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Truck className="h-5 w-5 text-emerald-600" />
                    <span className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">Driving</span>
                  </div>
                  <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                    {formatHours(log.totalDriving)}
                  </p>
                </div>

                <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Briefcase className="h-5 w-5 text-amber-600" />
                    <span className="text-sm font-semibold text-amber-900 dark:text-amber-100">On-Duty</span>
                  </div>
                  <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                    {formatHours(log.totalOnDuty)}
                  </p>
                </div>

                <div className="bg-indigo-50 dark:bg-indigo-950/30 p-4 rounded-lg border border-indigo-200 dark:border-indigo-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Moon className="h-5 w-5 text-indigo-600" />
                    <span className="text-sm font-semibold text-indigo-900 dark:text-indigo-100">Sleeper</span>
                  </div>
                  <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                    {formatHours(log.totalSleeper)}
                  </p>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">Off-Duty</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                    {formatHours(log.totalOffDuty)}
                  </p>
                </div>
              </div>
            </div>

            <TripMap
              segments={log.segments}
              title={`Trip Route - ${new Date(log.date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`}
              height="300px"
            />

            <div className="bg-white dark:bg-gray-950 p-6 rounded-xl border-2 border-gray-200 dark:border-gray-800 shadow-lg">
              <ELDLogCanvas log={log} canvasId={`log-canvas-${index}`} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
