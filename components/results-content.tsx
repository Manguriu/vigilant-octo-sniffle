"use client"

import { useEffect, useState } from "react"
import { ComplianceInfo } from "@/components/compliance-info"
import { DailyLogSheets } from "@/components/daily-log-sheets"
import { HoursSummary } from "@/components/hours-summary"
import { LogoutButton } from "@/components/logout-button"
import { TripMap } from "@/components/trip-map"
import { Button } from "@/components/ui/button"
import { ArrowLeft, RefreshCw, Trash2 } from "lucide-react"
import Link from "next/link"
import type { DailyLog, HOSCompliance, DailyLogData, LogSegment } from "@/lib/types"
import { getAllTrips, deleteTrip, type TripLog } from "@/lib/trips-api"
import { transformTripToDailyLog } from "@/lib/transformTripToDailyLog"

export function ResultsContent() {
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([])
  const [tripLogs, setTripLogs] = useState<TripLog[]>([])
  const [compliance, setCompliance] = useState<HOSCompliance | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadTripLogs = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const tripLogs: TripLog[] = await getAllTrips()
      setTripLogs(tripLogs)
      
      const processedLogs: DailyLog[] = tripLogs.map(trip => transformTripToDailyLog(trip))
      setDailyLogs(processedLogs)
      calculateCompliance(processedLogs)
      
    } catch (err) {
      console.error("Failed to load trip logs:", err)
      setError("Failed to load trip data. Please try again.")
      loadFromLocalStorage()
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteTrip = async (tripId: number, tripDate: string, driverName: string) => {
    if (!confirm(`Are you sure you want to delete the trip log from ${tripDate} for driver ${driverName}? This action cannot be undone.`)) {
      return
    }

    try {
      setIsDeleting(true)
      await deleteTrip(tripId)
      
      // Remove the trip from local state
      const updatedTripLogs = tripLogs.filter(trip => trip.id !== tripId)
      setTripLogs(updatedTripLogs)
      
      const updatedDailyLogs = updatedTripLogs.map(trip => transformTripToDailyLog(trip))
      setDailyLogs(updatedDailyLogs)
      calculateCompliance(updatedDailyLogs)
      
    } catch (error) {
      console.error("Failed to delete trip:", error)
      alert("Failed to delete trip. Please try again.")
    } finally {
      setIsDeleting(false)
    }
  }

  const loadFromLocalStorage = () => {
    const logsToProcess: DailyLogData[] = []

    // Load from saved logs in localStorage
    const savedLogs = localStorage.getItem("eldSavedLogs")
    if (savedLogs) {
      try {
        const parsedLogs = JSON.parse(savedLogs)
        logsToProcess.push(...parsedLogs)
      } catch (error) {
        console.error("Error parsing saved logs:", error)
      }
    }

    // Add current log if it exists
    const currentLog = localStorage.getItem("eldCurrentLog")
    if (currentLog) {
      try {
        const userLog = JSON.parse(currentLog)
        logsToProcess.push(userLog)
      } catch (error) {
        console.error("Error parsing current log:", error)
      }
    }

    if (logsToProcess.length > 0) {
      const processedLogs = logsToProcess.map(logData => transformLocalLogToDailyLog(logData))
      setDailyLogs(processedLogs)
      calculateCompliance(processedLogs)
    }
  }

  const transformLocalLogToDailyLog = (logData: DailyLogData): DailyLog => {
    const segments: LogSegment[] = logData.logEntries.map((entry) => {
      const [startHour, startMinute] = entry.startTime.split(":").map(Number)
      const [endHour, endMinute] = entry.endTime.split(":").map(Number)

      const logDate = new Date(logData.tripDate)
      const startTime = new Date(logDate)
      startTime.setHours(startHour, startMinute, 0, 0)

      const endTime = new Date(logDate)
      endTime.setHours(endHour, endMinute, 0, 0)

      return {
        startTime,
        endTime,
        status: entry.status,
        location: entry.location,
        activity: entry.activity,
      }
    })

    let totalDriving = 0
    let totalOnDuty = 0
    let totalSleeper = 0
    let totalOffDuty = 0

    segments.forEach((segment) => {
      const duration = (segment.endTime.getTime() - segment.startTime.getTime()) / (1000 * 60 * 60)

      switch (segment.status) {
        case "driving":
          totalDriving += duration
          break
        case "on-duty":
          totalOnDuty += duration
          break
        case "sleeper":
          totalSleeper += duration
          break
        case "off-duty":
          totalOffDuty += duration
          break
      }
    })

    return {
      date: logData.tripDate,
      segments,
      totalDriving,
      totalOnDuty,
      totalSleeper,
      totalOffDuty,
      driverInfo: logData.driverInfo,
      shipperInfo: logData.shipperInfo,
      startOdometer: logData.startOdometer,
      endOdometer: logData.endOdometer,
    }
  }

  const calculateCompliance = (logs: DailyLog[]) => {
    if (logs.length === 0) {
      setCompliance(null)
      return
    }

    const latestLog = logs[logs.length - 1]
    
    // Calculate totals for the latest day
    const remainingDriveTime = Math.max(0, 11 - latestLog.totalDriving)
    const totalOnDutyTime = latestLog.totalDriving + latestLog.totalOnDuty
    const remainingOnDutyTime = Math.max(0, 14 - totalOnDutyTime)
    
    const violations: string[] = []

    if (latestLog.totalDriving > 11) {
      violations.push(`Exceeded 11-hour driving limit by ${(latestLog.totalDriving - 11).toFixed(1)} hours`)
    }
    if (totalOnDutyTime > 14) {
      violations.push(`Exceeded 14-hour on-duty limit by ${(totalOnDutyTime - 14).toFixed(1)} hours`)
    }

    // Calculate 7-day totals for cycle time
    const last7Days = logs.slice(-7)
    const total7DayDriving = last7Days.reduce((sum, log) => sum + log.totalDriving, 0)
    const remainingCycleTime = Math.max(0, 70 - total7DayDriving)

    if (total7DayDriving > 70) {
      violations.push(`Exceeded 70-hour/7-day cycle by ${(total7DayDriving - 70).toFixed(1)} hours`)
    }

    // Calculate next required break (30-minute break after 8 hours of driving)
    let nextBreakTime: Date | null = null
    let cumulativeDriving = 0
    for (const segment of latestLog.segments) {
      if (segment.status === "driving") {
        const segmentDuration = (segment.endTime.getTime() - segment.startTime.getTime()) / (1000 * 60 * 60)
        cumulativeDriving += segmentDuration
        
        if (cumulativeDriving >= 8 && !nextBreakTime) {
          nextBreakTime = segment.endTime
        }
      }
    }

    setCompliance({
      remainingDriveTime,
      remainingOnDutyTime,
      remainingCycleTime,
      nextRequiredBreak: nextBreakTime,
      violations,
    })
  }

  useEffect(() => {
    loadTripLogs()
  }, [])

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-4">Loading your daily logs...</h2>
          <p className="text-muted-foreground">Fetching data from your trip history</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4 text-destructive">Error Loading Data</h2>
          <p className="text-muted-foreground mb-4">{error}</p>
          <div className="flex gap-4 justify-center">
            <Button onClick={loadTripLogs} variant="outline">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
            <Link href="/">
              <Button>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (dailyLogs.length === 0 || !compliance) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">No trip logs found</h2>
          <p className="text-muted-foreground mb-4">Create your first daily log to get started</p>
          <Link href="/">
            <Button>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Create First Log
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const latestLog = dailyLogs[dailyLogs.length - 1]
  const allSegments = dailyLogs.flatMap((log) => log.segments)

  // Calculate weekly totals for the hours summary
  const last7Days = dailyLogs.slice(-7)
  const weeklyTotals = {
    offDuty: last7Days.reduce((sum, log) => sum + log.totalOffDuty, 0),
    sleeper: last7Days.reduce((sum, log) => sum + log.totalSleeper, 0),
    driving: last7Days.reduce((sum, log) => sum + log.totalDriving, 0),
    onDuty: last7Days.reduce((sum, log) => sum + log.totalOnDuty, 0),
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/">
          <Button variant="outline" className="gap-2 bg-transparent">
            <ArrowLeft className="h-4 w-4" />
            New Log Entry
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={loadTripLogs}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          
          {/* Simple Delete Button for Latest Trip */}
          {tripLogs.length > 0 && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                const latestTrip = tripLogs[tripLogs.length - 1]
                handleDeleteTrip(latestTrip.id!, latestTrip.trip_date, latestTrip.driver_name)
              }}
              disabled={isDeleting}
              className="gap-2 text-destructive border-destructive hover:bg-destructive/10"
            >
              {isDeleting ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Delete Latest Trip
            </Button>
          )}

          <div className="text-sm text-muted-foreground bg-primary/5 px-3 py-1.5 rounded-md border border-primary/20">
            📊 {dailyLogs.length} Trip{dailyLogs.length !== 1 ? 's' : ''} Loaded
          </div>
          <LogoutButton />
        </div>
      </div>

      <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-emerald-600 bg-clip-text text-transparent">
        Daily Log Sheet
      </h1>
      <p className="text-muted-foreground mb-6">
        {new Date(latestLog.date).toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
        {dailyLogs.length > 1 && ` • Showing ${dailyLogs.length} trips`}
      </p>

      {/* Trip List with Delete Buttons */}
      {tripLogs.length > 1 && (
        <div className="mb-6 p-4 bg-muted/30 rounded-lg border">
          <h3 className="font-semibold mb-3">All Trips</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {tripLogs.map((trip) => (
              <div key={trip.id} className="flex items-center justify-between p-2 bg-background rounded border">
                <div>
                  <span className="font-medium">
                    {new Date(trip.trip_date).toLocaleDateString()} - {trip.driver_name}
                  </span>
                  <span className="text-sm text-muted-foreground ml-2">
                    ({trip.vehicle_number})
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteTrip(trip.id!, trip.trip_date, trip.driver_name)}
                  disabled={isDeleting}
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <TripMap segments={allSegments} title="All Trips Overview" height="400px" />
          <DailyLogSheets />
        </div>
        <div className="space-y-6">
          <HoursSummary
            dailyTotals={{
              offDuty: latestLog.totalOffDuty,
              sleeper: latestLog.totalSleeper,
              driving: latestLog.totalDriving,
              onDuty: latestLog.totalOnDuty,
            }}
            weeklyTotals={weeklyTotals}
          />
          <ComplianceInfo compliance={compliance} />
        </div>
      </div>
    </div>
  )
}