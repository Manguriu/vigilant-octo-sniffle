"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Edit, Clock, MapPin, Activity, Calendar, RefreshCw } from "lucide-react"
import type { DailyLogData, DailyLogEntry } from "@/lib/types"
import { EditEntryDialog } from "./edit-entry-dialog"
import { getAllTrips, type TripLog } from "@/lib/trips-api"
import { transformTripToDailyLogData } from "@/lib/transformTripToDailyLog"

interface DailyLogDataWithTripId extends DailyLogData {
  tripId?: number; 
}

export function DailyLogList() {
  const [dailyLogs, setDailyLogs] = useState<DailyLogDataWithTripId[]>([])
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [editingTripId, setEditingTripId] = useState<number | null>(null)
  const [editingScheduleIndex, setEditingScheduleIndex] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const trips = await getAllTrips()
      
      const transformedLogs: DailyLogDataWithTripId[] = trips.map(trip => ({
        ...transformTripToDailyLogData(trip),
        tripId: trip.id // Store the trip ID for backend operations
      }))
      
      setDailyLogs(transformedLogs)
      
    } catch (err) {
      console.error("Failed to load trip data:", err)
      setError("Failed to load trip data. Please try again.")
      // Fallback to localStorage
      loadFromLocalStorage()
    } finally {
      setIsLoading(false)
    }
  }

  const loadFromLocalStorage = () => {
    const savedLogs = localStorage.getItem("eldSavedLogs")
    if (savedLogs) {
      try {
        const parsedLogs: DailyLogData[] = JSON.parse(savedLogs)
        setDailyLogs(parsedLogs)
      } catch (e) {
        console.error("Failed to load saved data:", e)
      }
    }

    // Also check for current log
    const currentLog = localStorage.getItem("eldCurrentLog")
    if (currentLog) {
      try {
        const currentLogData: DailyLogData = JSON.parse(currentLog)
        setDailyLogs(prev => [...prev, currentLogData])
      } catch (e) {
        console.error("Failed to load current log:", e)
      }
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "off-duty":
        return "bg-gradient-to-r from-blue-500 to-blue-600"
      case "sleeper":
        return "bg-gradient-to-r from-purple-500 to-purple-600"
      case "driving":
        return "bg-gradient-to-r from-emerald-500 to-emerald-600"
      case "on-duty":
        return "bg-gradient-to-r from-amber-500 to-amber-600"
      default:
        return "bg-gradient-to-r from-gray-500 to-gray-600"
    }
  }

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case "off-duty":
        return "bg-blue-50 border-blue-200"
      case "sleeper":
        return "bg-purple-50 border-purple-200"
      case "driving":
        return "bg-emerald-50 border-emerald-200"
      case "on-duty":
        return "bg-amber-50 border-amber-200"
      default:
        return "bg-gray-50 border-gray-200"
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "off-duty":
        return "Off Duty"
      case "sleeper":
        return "Sleeper Berth"
      case "driving":
        return "Driving"
      case "on-duty":
        return "On Duty"
      default:
        return status
    }
  }

  const calculateDuration = (startTime: string, endTime: string) => {
    const [startHour, startMin] = startTime.split(":").map(Number)
    const [endHour, endMin] = endTime.split(":").map(Number)

    let totalMinutes = endHour * 60 + endMin - (startHour * 60 + startMin)
    if (totalMinutes < 0) totalMinutes += 24 * 60 
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60

    return `${hours}h ${minutes}m`
  }

  const handleSaveEdit = (tripIndex: number, scheduleIndex: number, updatedEntry: DailyLogEntry) => {
    // Update local state immediately for better UX
    const updatedLogs = [...dailyLogs]
    updatedLogs[tripIndex].logEntries[scheduleIndex] = updatedEntry
    setDailyLogs(updatedLogs)
    
    setEditingIndex(null)
    setEditingTripId(null)
    setEditingScheduleIndex(null)
  }

  const handleEditEntry = (tripIndex: number, scheduleIndex: number) => {
    setEditingIndex(tripIndex)
    setEditingScheduleIndex(scheduleIndex)
    setEditingTripId(dailyLogs[tripIndex].tripId || null)
  }

  // Flatten all log entries from all trips for display
  const allLogEntries = dailyLogs.flatMap((log, tripIndex) => 
    log.logEntries.map((entry, scheduleIndex) => ({
      ...entry,
      tripIndex,
      scheduleIndex,
      tripDate: log.tripDate,
      driverName: log.driverInfo.driverName,
      vehicleNumber: log.driverInfo.vehicleNumber,
    }))
  )

  if (isLoading) {
    return (
      <Card className="border-2 border-dashed">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl">Daily Log Sheet</CardTitle>
          <CardDescription className="text-base">Loading your log entries...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-16 text-muted-foreground">
            <div className="bg-gradient-to-br from-emerald-100 to-blue-100 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <RefreshCw className="h-12 w-12 text-emerald-600 animate-spin" />
            </div>
            <p className="text-lg font-medium text-foreground mb-2">Loading Data</p>
            <p className="text-sm">Fetching your trip logs from the server</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border-2 border-dashed">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl">Daily Log Sheet</CardTitle>
          <CardDescription className="text-base text-destructive">{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Button onClick={loadData} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Retry Loading
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (allLogEntries.length === 0) {
    return (
      <Card className="border-2 border-dashed">
        <CardHeader className="pb-4">
          <CardTitle className="text-2xl">Daily Log Sheet</CardTitle>
          <CardDescription className="text-base">Your log entries will appear here as you add them</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-16 text-muted-foreground">
            <div className="bg-gradient-to-br from-emerald-100 to-blue-100 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <Clock className="h-12 w-12 text-emerald-600" />
            </div>
            <p className="text-lg font-medium text-foreground mb-2">No entries yet</p>
            <p className="text-sm">Create your first trip log to start tracking your activities</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className="border-2 shadow-lg">
        <CardHeader className="bg-gradient-to-r from-emerald-500 to-blue-500 text-white pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-bold mb-1">Daily Log Sheets</CardTitle>
              <CardDescription className="text-emerald-50 text-sm flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {dailyLogs.length} Trip{dailyLogs.length !== 1 ? 's' : ''} • {allLogEntries.length} Total Entries
              </CardDescription>
            </div>
            <div className="text-right">
              <Button 
                onClick={loadData} 
                variant="secondary" 
                size="sm" 
                className="gap-2 bg-white/20 hover:bg-white/30 text-white border-0"
              >
                <RefreshCw className="h-3 w-3" />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-3">
          <div className="space-y-4">
            {allLogEntries.map((entry, index) => (
              <Card
                key={`${entry.tripIndex}-${entry.scheduleIndex}-${index}`}
                className={`p-3 border-2 hover:shadow-lg transition-all duration-200 ${getStatusBgColor(entry.status)}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`${getStatusColor(entry.status)} text-white px-2 py-0.5 text-sm font-semibold`}>
                        {getStatusLabel(entry.status)}
                      </Badge>
                      <div className="text-xs text-muted-foreground">
                        Trip: {entry.driverName} • {entry.vehicleNumber}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(entry.tripDate).toLocaleDateString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-white/50 rounded-lg p-2 border">
                      <Clock className="h-4 w-4 text-emerald-600" />
                      <div>
                        <div className="text-xs text-muted-foreground">Time Period</div>
                        <div className="text-sm font-bold text-foreground">
                          {entry.startTime} - {entry.endTime}
                        </div>
                        <div className="text-xs font-medium text-emerald-600">
                          Duration: {calculateDuration(entry.startTime, entry.endTime)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="flex items-start gap-2 bg-white/50 rounded-lg p-2 border">
                        <MapPin className="h-4 w-4 text-blue-600 mt-0.5" />
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground">Location</div>
                          <div className="text-sm font-medium text-foreground">{entry.location}</div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 bg-white/50 rounded-lg p-2 border">
                        <Activity className="h-4 w-4 text-purple-600 mt-0.5" />
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground">Activity</div>
                          <div className="text-sm font-medium text-foreground">{entry.activity}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditEntry(entry.tripIndex, entry.scheduleIndex)}
                    className="shrink-0 border-2 hover:bg-emerald-50 hover:border-emerald-500 hover:text-emerald-700 transition-colors"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {editingIndex !== null && editingScheduleIndex !== null && (
        <EditEntryDialog
          entry={dailyLogs[editingIndex].logEntries[editingScheduleIndex]}
          isOpen={editingIndex !== null}
          onClose={() => {
            setEditingIndex(null)
            setEditingTripId(null)
            setEditingScheduleIndex(null)
          }}
          onSave={(updatedEntry) => handleSaveEdit(editingIndex, editingScheduleIndex, updatedEntry)}
          tripId={editingTripId || undefined}
          scheduleIndex={editingScheduleIndex}
        />
      )}
    </>
  )
}