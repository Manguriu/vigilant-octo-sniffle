


"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import type { LogSegment } from "@/lib/types"

const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false })
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false })
const Marker = dynamic(() => import("react-leaflet").then((mod) => mod.Marker), { ssr: false })
const Popup = dynamic(() => import("react-leaflet").then((mod) => mod.Popup), { ssr: false })
const Polyline = dynamic(() => import("react-leaflet").then((mod) => mod.Polyline), { ssr: false })

interface TripMapProps {
  segments: LogSegment[]
  title?: string
  height?: string
}

interface LocationCoords {
  lat: number
  lng: number
  name: string
  status: string
  time: string
}

export function TripMap({ segments, title = "Trip Route", height = "400px" }: TripMapProps) {
  const [locations, setLocations] = useState<LocationCoords[]>([])
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)

    // Helper function to format time from Date object or string
    const formatTime = (time: Date | string): string => {
      if (time instanceof Date) {
        return time.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        })
      } else if (typeof time === 'string') {
        // Handle "HH:MM" format from backend
        return time
      } else {
        return "Unknown time"
      }
    }

    // Geocode locations
    const geocodeLocations = async () => {
      const uniqueLocations = new Map<string, LogSegment>()

      segments.forEach((segment) => {
        if (!uniqueLocations.has(segment.location)) {
          uniqueLocations.set(segment.location, segment)
        }
      })

      const coords: LocationCoords[] = []

      for (const [location, segment] of uniqueLocations) {
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`,
            {
              headers: {
                "User-Agent": "ELD-Logs-App",
              },
            },
          )
          const data = await response.json()

          if (data && data.length > 0) {
            coords.push({
              lat: Number.parseFloat(data[0].lat),
              lng: Number.parseFloat(data[0].lon),
              name: location,
              status: segment.status,
              time: formatTime(segment.startTime),
            })
          }

          // Add delay to respect Nominatim's usage policy
          await new Promise((resolve) => setTimeout(resolve, 1000))
        } catch (error) {
          console.error(`Error geocoding ${location}:`, error)
          
          // Add fallback coordinates for common locations
          const fallbackCoords = getFallbackCoordinates(location)
          if (fallbackCoords) {
            coords.push({
              ...fallbackCoords,
              name: location,
              status: segment.status,
              time: formatTime(segment.startTime),
            })
          }
        }
      }

      setLocations(coords)
    }

    if (segments.length > 0) {
      geocodeLocations()
    }
  }, [segments])

  // Fallback coordinates for common locations
  const getFallbackCoordinates = (location: string): { lat: number; lng: number } | null => {
    const fallbackLocations: Record<string, { lat: number; lng: number }> = {
      "new york": { lat: 40.7128, lng: -74.0060 },
      "los angeles": { lat: 34.0522, lng: -118.2437 },
      "chicago": { lat: 41.8781, lng: -87.6298 },
      "houston": { lat: 29.7604, lng: -95.3698 },
      "phoenix": { lat: 33.4484, lng: -112.0740 },
      "philadelphia": { lat: 39.9526, lng: -75.1652 },
      "san antonio": { lat: 29.4241, lng: -98.4936 },
      "san diego": { lat: 32.7157, lng: -117.1611 },
      "dallas": { lat: 32.7767, lng: -96.7970 },
      "san jose": { lat: 37.3382, lng: -121.8863 },
      "austin": { lat: 30.2672, lng: -97.7431 },
      "jacksonville": { lat: 30.3322, lng: -81.6557 },
      "fort worth": { lat: 32.7555, lng: -97.3308 },
      "columbus": { lat: 39.9612, lng: -82.9988 },
      "charlotte": { lat: 35.2271, lng: -80.8431 },
      "san francisco": { lat: 37.7749, lng: -122.4194 },
      "indianapolis": { lat: 39.7684, lng: -86.1581 },
      "seattle": { lat: 47.6062, lng: -122.3321 },
      "denver": { lat: 39.7392, lng: -104.9903 },
      "washington dc": { lat: 38.9072, lng: -77.0369 },
    }

    const normalizedLocation = location.toLowerCase()
    for (const [key, coords] of Object.entries(fallbackLocations)) {
      if (normalizedLocation.includes(key)) {
        return coords
      }
    }

    return null
  }

  if (!isClient) {
    return (
      <div className="w-full rounded-lg overflow-hidden border border-border bg-muted/30">
        <div className="bg-gradient-to-r from-primary/10 to-emerald-500/10 px-4 py-2 border-b border-border">
          <h4 className="font-semibold text-sm">{title}</h4>
        </div>
        <div style={{ height }} className="flex items-center justify-center">
          <p className="text-muted-foreground text-sm">Loading map...</p>
        </div>
      </div>
    )
  }

  if (locations.length === 0) {
    return (
      <div className="w-full rounded-lg overflow-hidden border border-border bg-muted/30">
        <div className="bg-gradient-to-r from-primary/10 to-emerald-500/10 px-4 py-2 border-b border-border">
          <h4 className="font-semibold text-sm">{title}</h4>
        </div>
        <div style={{ height }} className="flex items-center justify-center">
          <p className="text-muted-foreground text-sm">
            {segments.length > 0 ? "Geocoding locations..." : "No location data available"}
          </p>
        </div>
      </div>
    )
  }

  const centerLat = locations.reduce((sum, loc) => sum + loc.lat, 0) / locations.length
  const centerLng = locations.reduce((sum, loc) => sum + loc.lng, 0) / locations.length

  const pathCoords: [number, number][] = locations.map((loc) => [loc.lat, loc.lng])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "driving":
        return "#10b981" 
      case "on-duty":
        return "#f59e0b" 
      case "sleeper":
        return "#3b82f6" 
      case "off-duty":
        return "#6b7280" 
      default:
        return "#6b7280"
    }
  }

  return (
    <div className="w-full rounded-lg overflow-hidden border border-border">
      <div className="bg-gradient-to-r from-primary/10 to-emerald-500/10 px-4 py-2 border-b border-border">
        <h4 className="font-semibold text-sm">{title}</h4>
      </div>
      <div style={{ height }}>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <MapContainer 
          center={[centerLat, centerLng]} 
          zoom={locations.length === 1 ? 10 : 6} 
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Draw route line */}
          {pathCoords.length > 1 && (
            <Polyline 
              positions={pathCoords}
              pathOptions={{
                color: "#3b82f6",
                weight: 3,
                opacity: 0.7
              }}
            />
          )}

          {/* Add markers for each location */}
          {locations.map((location, index) => (
            <Marker key={index} position={[location.lat, location.lng]}>
              <Popup>
                <div className="text-sm">
                  <p className="font-semibold">{location.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Status: <span style={{ color: getStatusColor(location.status) }} className="capitalize">
                      {location.status.replace('-', ' ')}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">Time: {location.time}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  )
}