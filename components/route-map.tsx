
"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { RouteSegment, LogSegment } from "@/lib/types"
import { MapPin, Fuel, Coffee, Package, Navigation, Truck } from "lucide-react"

interface RouteMapProps {
  segments: LogSegment[] // Changed from route to segments to match TripMap
  title?: string
}

export function RouteMap({ segments, title = "Route Overview" }: RouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const [routeSegments, setRouteSegments] = useState<RouteSegment[]>([])

  useEffect(() => {
    // Transform LogSegments to RouteSegments for display
    const transformedSegments: RouteSegment[] = []

    for (let i = 0; i < segments.length; i++) {
      const currentSegment = segments[i]
      const nextSegment = segments[i + 1]

      // Create a route segment for each log entry
      transformedSegments.push({
        from: currentSegment.location,
        to: nextSegment ? nextSegment.location : currentSegment.location, // If last segment, stay at same location
        distance: calculateDistance(currentSegment, nextSegment),
        duration: calculateDuration(currentSegment),
        type: getSegmentType(currentSegment.status, currentSegment.activity)
      })
    }

    setRouteSegments(transformedSegments)
    console.log("Transformed route segments:", transformedSegments)
  }, [segments])

  // Calculate approximate distance between segments (simplified)
  const calculateDistance = (current: LogSegment, next?: LogSegment): number => {
    if (!next) return 0 // Last segment has no distance
    
    // Simplified distance calculation - in a real app, you'd use geocoding
    const baseDistance = 50 // miles between locations
    return baseDistance * (Math.random() * 0.5 + 0.5) // Random variation
  }

  // Calculate duration from time difference
  const calculateDuration = (segment: LogSegment): number => {
    const startTime = segment.startTime instanceof Date ? segment.startTime : new Date(`1970-01-01T${segment.startTime}:00`)
    const endTime = segment.endTime instanceof Date ? segment.endTime : new Date(`1970-01-01T${segment.endTime}:00`)
    
    return (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60) // Convert to hours
  }

  // Determine segment type based on status and activity
  const getSegmentType = (status: string, activity?: string): RouteSegment["type"] => {
    if (activity?.toLowerCase().includes("fuel")) return "fuel"
    if (activity?.toLowerCase().includes("rest") || status === "off-duty") return "rest"
    if (activity?.toLowerCase().includes("pickup")) return "pickup"
    if (activity?.toLowerCase().includes("drop")) return "dropoff"
    if (status === "driving") return "driving"
    return "driving" // default
  }

  const getSegmentIcon = (type: RouteSegment["type"]) => {
    switch (type) {
      case "fuel":
        return <Fuel className="h-4 w-4" />
      case "rest":
        return <Coffee className="h-4 w-4" />
      case "pickup":
      case "dropoff":
        return <Package className="h-4 w-4" />
      case "driving":
        return <Truck className="h-4 w-4" />
      default:
        return <Navigation className="h-4 w-4" />
    }
  }

  const getSegmentColor = (type: RouteSegment["type"]) => {
    switch (type) {
      case "fuel":
        return "bg-blue-500"
      case "rest":
        return "bg-amber-500"
      case "pickup":
        return "bg-green-600"
      case "dropoff":
        return "bg-purple-600"
      case "driving":
        return "bg-primary"
      default:
        return "bg-gray-400"
    }
  }

  const getSegmentLabel = (type: RouteSegment["type"]) => {
    switch (type) {
      case "fuel":
        return "Fuel Stop"
      case "rest":
        return "Rest Break"
      case "pickup":
        return "Pickup"
      case "dropoff":
        return "Drop-off"
      case "driving":
        return "Driving"
      default:
        return "Segment"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Your trip route with activity segments and locations</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Map placeholder */}
        <div
          ref={mapContainerRef}
          className="w-full h-64 bg-gradient-to-br from-green-50 to-blue-50 rounded-lg mb-6 flex items-center justify-center border-2 border-dashed border-border"
        >
          <div className="text-center text-muted-foreground">
            <MapPin className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="font-medium">Route Visualization</p>
            <p className="text-sm">{segments.length} locations mapped</p>
            <p className="text-xs mt-1">Based on your log entries</p>
          </div>
        </div>

        {/* Route segments list */}
        <div className="space-y-3">
          <h3 className="font-semibold text-lg mb-3">Trip Segments</h3>
          {routeSegments.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No route segments to display</p>
          ) : (
            routeSegments.map((segment, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-3 bg-card rounded-lg border hover:border-primary/50 transition-colors"
              >
                <div className={`p-2 rounded-full ${getSegmentColor(segment.type)} text-white flex-shrink-0`}>
                  {getSegmentIcon(segment.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm mb-1">
                    {segment.from} {segment.to !== segment.from && `→ ${segment.to}`}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {segment.distance > 0 && <span>{segment.distance.toFixed(1)} miles</span>}
                    <span>{segment.duration.toFixed(1)} hours</span>
                    <span className="capitalize font-medium text-foreground">{getSegmentLabel(segment.type)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary */}
        {routeSegments.length > 0 && (
          <div className="mt-4 p-3 bg-muted/30 rounded-lg">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Total Locations: </span>
                {new Set(segments.map(s => s.location)).size}
              </div>
              <div>
                <span className="font-medium">Total Segments: </span>
                {routeSegments.length}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}