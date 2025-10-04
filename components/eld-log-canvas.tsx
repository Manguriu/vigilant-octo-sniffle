// components/eld-log-canvas.tsx
"use client"

import { useEffect, useRef } from "react"
import type { DailyLog, LogSegment } from "@/lib/types"

interface ELDLogCanvasProps {
  log: DailyLog
  canvasId: string
}

export function ELDLogCanvas({ log, canvasId }: ELDLogCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      console.log("Canvas element not found")
      return
    }

    const ctx = canvas.getContext("2d")
    if (!ctx) {
      console.log("Canvas context not available")
      return
    }

    // Defensive: make sure log exists
    if (!log) {
      console.warn("No log provided to ELDLogCanvas")
      return
    }

    console.log("ELDLogCanvas rendering with log:", log)

    const width = 1200
    const height = 550
    canvas.width = width
    canvas.height = height

    // Clear canvas with white background
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, width, height)

    // Transform the log to ensure proper Date objects and sane defaults
    const parsedLog = transformLogForCanvas(log)
    console.log("Parsed log for canvas:", parsedLog)

    try {
      drawHeader(ctx, parsedLog, width)

      const gridStartY = 140
      const gridHeight = 220
      const gridStartX = 150
      const gridWidth = 1000

      ctx.font = "bold 10px Arial"
      ctx.fillStyle = "#1e40af"
      const statuses = [
        { label: "1: OFF DUTY", color: "#94a3b8" },
        { label: "2: SLEEPER BERTH", color: "#3b82f6" },
        { label: "3: DRIVING", color: "#15803d" },
        { label: "4: ON DUTY (NOT DRIVING)", color: "#f59e0b" },
      ]
      const statusHeight = gridHeight / 4

      // Draw status labels and horizontal lines
      statuses.forEach((status, index) => {
        const y = gridStartY + index * statusHeight
        ctx.fillStyle = "#1e40af"
        ctx.fillText(status.label, 10, y + statusHeight / 2 + 4)

        ctx.strokeStyle = "#4b5563"
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(gridStartX, y)
        ctx.lineTo(gridStartX + gridWidth, y)
        ctx.stroke()
      })

      // Draw bottom border
      ctx.strokeStyle = "#4b5563"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(gridStartX, gridStartY + gridHeight)
      ctx.lineTo(gridStartX + gridWidth, gridStartY + gridHeight)
      ctx.stroke()

      // Draw hour markers and vertical lines
      const hourWidth = gridWidth / 24
      ctx.lineWidth = 0.5

      for (let i = 0; i <= 24; i++) {
        const x = gridStartX + i * hourWidth

        ctx.strokeStyle = "#4b5563"
        ctx.lineWidth = i % 2 === 0 ? 1.5 : 1
        ctx.beginPath()
        ctx.moveTo(x, gridStartY)
        ctx.lineTo(x, gridStartY + gridHeight)
        ctx.stroke()

        ctx.fillStyle = "#000000"
        ctx.font = "9px Arial"
        const hourLabel = i === 0 ? "Midnight" : i === 12 ? "noon" : i.toString()
        ctx.fillText(hourLabel, x - 8, gridStartY - 5)

        // Draw quarter hour markers
        if (i < 24) {
          ctx.strokeStyle = "#d1d5db"
          ctx.lineWidth = 0.5
          for (let j = 1; j < 4; j++) {
            const subX = x + (j * hourWidth) / 4
            ctx.beginPath()
            ctx.moveTo(subX, gridStartY)
            ctx.lineTo(subX, gridStartY + gridHeight)
            ctx.stroke()
          }
        }
      }

      ctx.fillStyle = "#1e40af"
      ctx.font = "bold 10px Arial"
      ctx.fillText("HOURS", gridStartX + gridWidth + 10, gridStartY - 5)

      // Draw the segments if they exist
      if (parsedLog.segments && parsedLog.segments.length > 0) {
        drawSegmentsWithTransitions(
          ctx,
          parsedLog.segments,
          gridStartX,
          gridStartY,
          gridWidth,
          statusHeight,
          statuses,
        )
      } else {
        // Draw a message when no segments
        ctx.fillStyle = "#6b7280"
        ctx.font = "14px Arial"
        ctx.fillText("No log entries available", gridStartX + gridWidth / 2 - 70, gridStartY + gridHeight / 2)
      }

      drawRemarks(ctx, parsedLog, gridStartY + gridHeight + 25, width)
      drawShipperInfo(ctx, parsedLog, gridStartY + gridHeight + 110, width)

      console.log("Canvas rendering completed successfully")
    } catch (error) {
      console.error("Error rendering canvas:", error)
      // Draw error message on canvas
      ctx.fillStyle = "#dc2626"
      ctx.font = "16px Arial"
      ctx.fillText("Error rendering log sheet", width / 2 - 80, height / 2)
    }
  }, [log])

  return (
    <div className="border-2 border-slate-300 rounded-lg overflow-hidden bg-white shadow-lg">
      <canvas ref={canvasRef} id={canvasId} className="w-full h-auto" style={{ display: "block" }} />
    </div>
  )
}

/* ------------------------------
   Transformation helper
   Ensures each segment has valid Date objects for startTime/endTime
   ------------------------------ */

function parseTime(rawTime: any, index = 0): Date {
  // Already a valid Date
  if (rawTime instanceof Date && !isNaN(rawTime.getTime())) {
    return rawTime
  }

  // If it's a string, try HH:MM first, then ISO parse
  if (typeof rawTime === "string") {
    const s = rawTime.trim()

    // HH:MM or HH:MM:SS
    const hhmmMatch = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
    if (hhmmMatch) {
      const hours = parseInt(hhmmMatch[1], 10)
      const minutes = parseInt(hhmmMatch[2], 10)
      if (!isNaN(hours) && !isNaN(minutes) && hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
        const d = new Date()
        d.setHours(hours, minutes, 0, 0)
        return d
      }
    }

    // Try ISO / Date.parse
    const iso = new Date(s)
    if (!isNaN(iso.getTime())) {
      return iso
    }
  }

  // If it's an object that contains the time fields (backend format)
  if (rawTime && typeof rawTime === "object") {
    if ((rawTime as any).start_time) return parseTime((rawTime as any).start_time, index)
    if ((rawTime as any).end_time) return parseTime((rawTime as any).end_time, index)
    if ((rawTime as any).time) return parseTime((rawTime as any).time, index)
  }

  // Fallback: create a deterministic fallback time per index to avoid total overlap.
  const fallback = new Date("1970-01-01T08:00:00Z")
  fallback.setHours(fallback.getHours() + (index % 12)) // stagger fallback times
  return fallback
}

function transformLogForCanvas(log: DailyLog): DailyLog {
  // Defensive copy
  const segmentsRaw = Array.isArray(log.segments) ? log.segments : []

  const segments: LogSegment[] = segmentsRaw.map((seg: any, idx: number) => {
    // Accept both naming conventions: startTime/endTime OR start_time/end_time
    const startRaw = seg.startTime ?? seg.start_time ?? seg.start
    const endRaw = seg.endTime ?? seg.end_time ?? seg.end

    const startTime = parseTime(startRaw, idx)
    const endTime = parseTime(endRaw, idx)

    // Ensure status normalized to expected values (lowercase)
    const status = typeof seg.status === "string" ? seg.status.toLowerCase() : "off-duty"

    return {
      ...seg,
      // ensure we override with Date objects
      startTime,
      endTime,
      status,
      location: seg.location ?? "",
      odometer: seg.odometer,
      activity: seg.activity ?? "",
    } as LogSegment
  })

  // Return a copy of log with transformed segments
  return {
    ...log,
    segments,
  }
}

/* ------------------------------
   Drawing helpers (unchanged, but safe)
   ------------------------------ */

function drawHeader(ctx: CanvasRenderingContext2D, log: DailyLog, width: number) {
  const driverInfo = log.driverInfo
  const logDate = new Date(log.date || new Date())

  ctx.fillStyle = "#1e40af"
  ctx.font = "bold 18px Arial"
  ctx.fillText("DRIVER'S DAILY LOG", width / 2 - 110, 25)

  ctx.font = "10px Arial"
  ctx.fillStyle = "#000000"
  ctx.fillText("(ONE CALENDAR DAY - 24 HOURS)", width / 2 - 80, 40)
  ctx.fillText("CN only: Cycle: 70 hr. / 7day", width / 2 - 70, 52)

  ctx.fillStyle = "#1e40af"
  ctx.font = "bold 12px Arial"
  const dateStr = `${String(logDate.getMonth() + 1).padStart(2, "0")}/${String(logDate.getDate()).padStart(
    2,
    "0",
  )}/${logDate.getFullYear()}`
  ctx.fillText(`Date: ${dateStr}`, width - 150, 25)

  if (driverInfo) {
    ctx.fillStyle = "#000000"
    ctx.font = "10px Arial"

    ctx.fillText(`Driver: ${driverInfo.driverName}`, 15, 70)
    ctx.fillText(`Driver #: ${driverInfo.driverNumber}`, 15, 85)
    ctx.fillText(`Co-Driver: ${driverInfo.coDriverName ?? "N/A"}`, 15, 100)

    ctx.fillText(`Vehicle: ${driverInfo.vehicleNumber}`, 280, 70)
    ctx.fillText(`Trailer: ${driverInfo.trailerNumber}`, 280, 85)

    ctx.fillText(`Carrier: ${driverInfo.carrierName}`, 520, 70)
    ctx.fillText(`Address: ${driverInfo.carrierAddress}`, 520, 85)

    if (log.startOdometer !== undefined) {
      ctx.fillText(`Starting Odometer: ${log.startOdometer}`, 850, 70)
    }
    if (log.endOdometer !== undefined) {
      ctx.fillText(`Ending Odometer: ${log.endOdometer}`, 850, 85)
    }

    ctx.strokeStyle = "#4b5563"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(15, 115)
    ctx.lineTo(width - 15, 115)
    ctx.stroke()
  }
}

function drawRemarks(ctx: CanvasRenderingContext2D, log: DailyLog, startY: number, width: number) {
  ctx.fillStyle = "#1e40af"
  ctx.font = "bold 12px Arial"
  ctx.fillText("REMARKS", 15, startY)

  ctx.strokeStyle = "#4b5563"
  ctx.lineWidth = 1
  ctx.strokeRect(15, startY + 5, width - 30, 65)

  ctx.fillStyle = "#000000"
  ctx.font = "9px Arial"
  let remarkY = startY + 20
  let remarkX = 25

  let hasRemarks = false
  log.segments.forEach((segment) => {
    if (segment.location) {
      hasRemarks = true
      const time = new Date(segment.startTime).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })

      let remarkText = `${time} - ${segment.location}`
      if (segment.activity) {
        remarkText += ` (${segment.activity})`
      }

      const statusText =
        segment.status === "driving" ? "Driving" : segment.status === "sleeper" ? "Sleeper" : segment.status === "on-duty" ? "On Duty" : "Off Duty"
      remarkText += ` - ${statusText}`

      ctx.fillText(remarkText, remarkX, remarkY)
      remarkY += 12

      if (remarkY > startY + 62) {
        remarkY = startY + 20
        remarkX = width / 2 + 15
      }
      if (remarkX > width / 2 && remarkY > startY + 62) return
    }
  })

  if (!hasRemarks) {
    ctx.fillStyle = "#6b7280"
    ctx.font = "9px Arial"
    ctx.fillText("No remarks available", 25, startY + 30)
  }

  ctx.fillStyle = "#000000"
  ctx.font = "bold 10px Arial"
  const summaryY = startY + 78
  ctx.fillText(`Total Driving: ${Number(log.totalDriving || 0).toFixed(1)} hrs`, 25, summaryY)
  ctx.fillText(`Total On-Duty: ${Number(log.totalOnDuty || 0).toFixed(1)} hrs`, 200, summaryY)
  ctx.fillText(`Total Sleeper: ${Number(log.totalSleeper || 0).toFixed(1)} hrs`, 375, summaryY)
  ctx.fillText(`Total Off-Duty: ${Number(log.totalOffDuty || 0).toFixed(1)} hrs`, 550, summaryY)
}

function drawShipperInfo(ctx: CanvasRenderingContext2D, log: DailyLog, startY: number, width: number) {
  if (!log.shipperInfo) {
    return
  }

  ctx.fillStyle = "#1e40af"
  ctx.font = "bold 12px Arial"
  ctx.fillText("SHIPPING DOCUMENTS", 15, startY)

  ctx.strokeStyle = "#4b5563"
  ctx.lineWidth = 1
  ctx.strokeRect(15, startY + 5, width - 30, 50)

  ctx.fillStyle = "#000000"
  ctx.font = "10px Arial"
  ctx.fillText(`Shipper: ${log.shipperInfo.shipperName}`, 25, startY + 25)
  ctx.fillText(`Commodity: ${log.shipperInfo.commodity}`, 320, startY + 25)
  ctx.fillText(`Load Number: ${log.shipperInfo.loadNumber}`, 620, startY + 25)
}

function drawSegmentsWithTransitions(
  ctx: CanvasRenderingContext2D,
  segments: LogSegment[],
  gridStartX: number,
  gridStartY: number,
  gridWidth: number,
  statusHeight: number,
  statuses: Array<{ label: string; color: string }>,
) {
  const hourWidth = gridWidth / 24

  const sortedSegments = [...segments].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

  for (let i = 0; i < sortedSegments.length; i++) {
    const segment = sortedSegments[i]

    const startTime = new Date(segment.startTime)
    const endTime = new Date(segment.endTime)

    const startHour = startTime.getHours() + startTime.getMinutes() / 60
    const endHour = endTime.getHours() + endTime.getMinutes() / 60

    const x1 = gridStartX + startHour * hourWidth
    const x2 = gridStartX + endHour * hourWidth

    let statusIndex = 0
    let color = "#94a3b8"

    switch (segment.status) {
      case "off-duty":
        statusIndex = 0
        color = statuses[0].color
        break
      case "sleeper":
        statusIndex = 1
        color = statuses[1].color
        break
      case "driving":
        statusIndex = 2
        color = statuses[2].color
        break
      case "on-duty":
        statusIndex = 3
        color = statuses[3].color
        break
      default:
        statusIndex = 0
        color = statuses[0].color
    }

    const y = gridStartY + statusIndex * statusHeight + statusHeight / 2

    // Draw the main segment line
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(x1, y)
    ctx.lineTo(x2, y)
    ctx.stroke()

    // Draw transition lines between segments
    if (i < sortedSegments.length - 1) {
      const nextSegment = sortedSegments[i + 1]
      let nextStatusIndex = 0

      switch (nextSegment.status) {
        case "off-duty":
          nextStatusIndex = 0
          break
        case "sleeper":
          nextStatusIndex = 1
          break
        case "driving":
          nextStatusIndex = 2
          break
        case "on-duty":
          nextStatusIndex = 3
          break
        default:
          nextStatusIndex = 0
      }

      const nextY = gridStartY + nextStatusIndex * statusHeight + statusHeight / 2

      if (statusIndex !== nextStatusIndex) {
        ctx.beginPath()
        ctx.moveTo(x2, y)
        ctx.lineTo(x2, nextY)
        ctx.stroke()
      }
    }

    // Draw start and end points
    ctx.fillStyle = "#111827"
    ctx.beginPath()
    ctx.arc(x1, y, 3, 0, 2 * Math.PI)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x2, y, 3, 0, 2 * Math.PI)
    ctx.fill()
  }
}



// "use client"

// import { useEffect, useRef } from "react"
// import type { DailyLog, LogSegment } from "@/lib/types"

// interface ELDLogCanvasProps {
//   log: DailyLog
//   canvasId: string
// }

// export function ELDLogCanvas({ log, canvasId }: ELDLogCanvasProps) {
//   const canvasRef = useRef<HTMLCanvasElement>(null)

//   useEffect(() => {
//     const canvas = canvasRef.current
//     if (!canvas) return

//     const ctx = canvas.getContext("2d")
//     if (!ctx) return

//     const width = 1200
//     const height = 550
//     canvas.width = width
//     canvas.height = height

//     ctx.fillStyle = "#ffffff"
//     ctx.fillRect(0, 0, width, height)

//     // Transform the log to ensure proper Date objects
//     const parsedLog = transformLogForCanvas(log)

//     drawHeader(ctx, parsedLog, width)

//     const gridStartY = 140
//     const gridHeight = 220
//     const gridStartX = 150
//     const gridWidth = 1000

//     ctx.font = "bold 10px Arial"
//     ctx.fillStyle = "#1e40af"
//     const statuses = [
//       { label: "1: OFF DUTY", color: "#94a3b8" },
//       { label: "2: SLEEPER BERTH", color: "#3b82f6" },
//       { label: "3: DRIVING", color: "#15803d" },
//       { label: "4: ON DUTY (NOT DRIVING)", color: "#f59e0b" },
//     ]
//     const statusHeight = gridHeight / 4

//     statuses.forEach((status, index) => {
//       const y = gridStartY + index * statusHeight
//       ctx.fillStyle = "#1e40af"
//       ctx.fillText(status.label, 10, y + statusHeight / 2 + 4)

//       ctx.strokeStyle = "#4b5563"
//       ctx.lineWidth = 1
//       ctx.beginPath()
//       ctx.moveTo(gridStartX, y)
//       ctx.lineTo(gridStartX + gridWidth, y)
//       ctx.stroke()
//     })

//     ctx.strokeStyle = "#4b5563"
//     ctx.lineWidth = 2
//     ctx.beginPath()
//     ctx.moveTo(gridStartX, gridStartY + gridHeight)
//     ctx.lineTo(gridStartX + gridWidth, gridStartY + gridHeight)
//     ctx.stroke()

//     const hourWidth = gridWidth / 24
//     ctx.lineWidth = 0.5

//     for (let i = 0; i <= 24; i++) {
//       const x = gridStartX + i * hourWidth

//       ctx.strokeStyle = "#4b5563"
//       ctx.lineWidth = i % 2 === 0 ? 1.5 : 1
//       ctx.beginPath()
//       ctx.moveTo(x, gridStartY)
//       ctx.lineTo(x, gridStartY + gridHeight)
//       ctx.stroke()

//       ctx.fillStyle = "#000000"
//       ctx.font = "9px Arial"
//       const hourLabel = i === 0 ? "Midnight" : i === 12 ? "noon" : i.toString()
//       ctx.fillText(hourLabel, x - 8, gridStartY - 5)

//       if (i < 24) {
//         ctx.strokeStyle = "#d1d5db"
//         ctx.lineWidth = 0.5
//         for (let j = 1; j < 4; j++) {
//           const subX = x + (j * hourWidth) / 4
//           ctx.beginPath()
//           ctx.moveTo(subX, gridStartY)
//           ctx.lineTo(subX, gridStartY + gridHeight)
//           ctx.stroke()
//         }
//       }
//     }

//     ctx.fillStyle = "#1e40af"
//     ctx.font = "bold 10px Arial"
//     ctx.fillText("HOURS", gridStartX + gridWidth + 10, gridStartY - 5)

//     drawSegmentsWithTransitions(ctx, parsedLog.segments, gridStartX, gridStartY, gridWidth, statusHeight, statuses)

//     drawRemarks(ctx, parsedLog, gridStartY + gridHeight + 25, width)

//     drawShipperInfo(ctx, parsedLog, gridStartY + gridHeight + 110, width)
//   }, [log])

//   return (
//     <div className="border-2 border-slate-300 rounded-lg overflow-hidden bg-white shadow-lg">
//       <canvas ref={canvasRef} id={canvasId} className="w-full h-auto" />
//     </div>
//   )
// }

// // Helper function to transform backend data for canvas
// function transformLogForCanvas(log: DailyLog): DailyLog {
//   return {
//     ...log,
//     segments: log.segments.map(segment => {
//       const parseTime = (time: any): Date => {
//         if (time instanceof Date) {
//           return time
//         }
        
//         if (typeof time === 'string') {
//           // Handle "HH:MM" format from backend
//           const timeString = time as string
//           const timeParts = timeString.split(':')
//           if (timeParts.length >= 2) {
//             const hours = parseInt(timeParts[0], 10)
//             const minutes = parseInt(timeParts[1], 10)
//             const date = new Date()
//             date.setHours(hours, minutes, 0, 0)
//             return date
//           }
//         }
        
//         // Fallback: try to parse as Date
//         try {
//           return new Date(time)
//         } catch {
//           // Final fallback: current time
//           return new Date()
//         }
//       }

//       return {
//         ...segment,
//         startTime: parseTime(segment.startTime),
//         endTime: parseTime(segment.endTime)
//       }
//     })
//   }
// }

// function drawHeader(ctx: CanvasRenderingContext2D, log: DailyLog, width: number) {
//   const driverInfo = log.driverInfo
//   const logDate = new Date(log.date)

//   ctx.fillStyle = "#1e40af"
//   ctx.font = "bold 18px Arial"
//   ctx.fillText("DRIVER'S DAILY LOG", width / 2 - 110, 25)

//   ctx.font = "10px Arial"
//   ctx.fillStyle = "#000000"
//   ctx.fillText("(ONE CALENDAR DAY - 24 HOURS)", width / 2 - 80, 40)
//   ctx.fillText("CN only: Cycle: 70 hr. / 7day", width / 2 - 70, 52)

//   ctx.fillStyle = "#1e40af"
//   ctx.font = "bold 12px Arial"
//   const dateStr = `${String(logDate.getMonth() + 1).padStart(2, "0")}/${String(logDate.getDate()).padStart(2, "0")}/${logDate.getFullYear()}`
//   ctx.fillText(`Date: ${dateStr}`, width - 150, 25)

//   if (driverInfo) {
//     ctx.fillStyle = "#000000"
//     ctx.font = "10px Arial"

//     ctx.fillText(`Driver: ${driverInfo.driverName}`, 15, 70)
//     ctx.fillText(`Driver #: ${driverInfo.driverNumber}`, 15, 85)
//     if (driverInfo.coDriverName) {
//       ctx.fillText(`Co-Driver: ${driverInfo.coDriverName}`, 15, 100)
//     } else {
//       ctx.fillText(`Co-Driver: N/A`, 15, 100)
//     }

//     ctx.fillText(`Vehicle: ${driverInfo.vehicleNumber}`, 280, 70)
//     ctx.fillText(`Trailer: ${driverInfo.trailerNumber}`, 280, 85)

//     ctx.fillText(`Carrier: ${driverInfo.carrierName}`, 520, 70)
//     ctx.fillText(`Address: ${driverInfo.carrierAddress}`, 520, 85)

//     if (log.startOdometer !== undefined) {
//       ctx.fillText(`Starting Odometer: ${log.startOdometer}`, 850, 70)
//     }
//     if (log.endOdometer !== undefined) {
//       ctx.fillText(`Ending Odometer: ${log.endOdometer}`, 850, 85)
//     }

//     ctx.strokeStyle = "#4b5563"
//     ctx.lineWidth = 2
//     ctx.beginPath()
//     ctx.moveTo(15, 115)
//     ctx.lineTo(width - 15, 115)
//     ctx.stroke()
//   }
// }

// function drawRemarks(ctx: CanvasRenderingContext2D, log: DailyLog, startY: number, width: number) {
//   ctx.fillStyle = "#1e40af"
//   ctx.font = "bold 12px Arial"
//   ctx.fillText("REMARKS", 15, startY)

//   ctx.strokeStyle = "#4b5563"
//   ctx.lineWidth = 1
//   ctx.strokeRect(15, startY + 5, width - 30, 65)

//   ctx.fillStyle = "#000000"
//   ctx.font = "9px Arial"
//   let remarkY = startY + 20
//   let remarkX = 25

//   log.segments.forEach((segment, index) => {
//     if (segment.location) {
//       const time = new Date(segment.startTime).toLocaleTimeString([], {
//         hour: "2-digit",
//         minute: "2-digit",
//       })

//       let remarkText = `${time} - ${segment.location}`
//       if (segment.activity) {
//         remarkText += ` (${segment.activity})`
//       }

//       const statusText =
//         segment.status === "driving"
//           ? "Driving"
//           : segment.status === "sleeper"
//             ? "Sleeper"
//             : segment.status === "on-duty"
//               ? "On Duty"
//               : "Off Duty"
//       remarkText += ` - ${statusText}`

//       ctx.fillText(remarkText, remarkX, remarkY)
//       remarkY += 12

//       if (remarkY > startY + 62) {
//         remarkY = startY + 20
//         remarkX = width / 2 + 15
//       }
//       if (remarkX > width / 2 && remarkY > startY + 62) return
//     }
//   })

//   ctx.fillStyle = "#000000"
//   ctx.font = "bold 10px Arial"
//   const summaryY = startY + 78
//   ctx.fillText(`Total Driving: ${log.totalDriving.toFixed(1)} hrs`, 25, summaryY)
//   ctx.fillText(`Total On-Duty: ${log.totalOnDuty.toFixed(1)} hrs`, 200, summaryY)
//   ctx.fillText(`Total Sleeper: ${log.totalSleeper.toFixed(1)} hrs`, 375, summaryY)
//   ctx.fillText(`Total Off-Duty: ${log.totalOffDuty.toFixed(1)} hrs`, 550, summaryY)
// }

// function drawShipperInfo(ctx: CanvasRenderingContext2D, log: DailyLog, startY: number, width: number) {
//   if (!log.shipperInfo) return

//   ctx.fillStyle = "#1e40af"
//   ctx.font = "bold 12px Arial"
//   ctx.fillText("SHIPPING DOCUMENTS", 15, startY)

//   ctx.strokeStyle = "#4b5563"
//   ctx.lineWidth = 1
//   ctx.strokeRect(15, startY + 5, width - 30, 50)

//   ctx.fillStyle = "#000000"
//   ctx.font = "10px Arial"
//   ctx.fillText(`Shipper: ${log.shipperInfo.shipperName}`, 25, startY + 25)
//   ctx.fillText(`Commodity: ${log.shipperInfo.commodity}`, 320, startY + 25)
//   ctx.fillText(`Load Number: ${log.shipperInfo.loadNumber}`, 620, startY + 25)
// }

// function drawSegmentsWithTransitions(
//   ctx: CanvasRenderingContext2D,
//   segments: LogSegment[],
//   gridStartX: number,
//   gridStartY: number,
//   gridWidth: number,
//   statusHeight: number,
//   statuses: Array<{ label: string; color: string }>,
// ) {
//   const hourWidth = gridWidth / 24

//   const sortedSegments = [...segments].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

//   for (let i = 0; i < sortedSegments.length; i++) {
//     const segment = sortedSegments[i]
//     const startTime = new Date(segment.startTime)
//     const endTime = new Date(segment.endTime)

//     const startHour = startTime.getHours() + startTime.getMinutes() / 60
//     const endHour = endTime.getHours() + endTime.getMinutes() / 60

//     const x1 = gridStartX + startHour * hourWidth
//     const x2 = gridStartX + endHour * hourWidth

//     let statusIndex = 0
//     let color = "#94a3b8"

//     switch (segment.status) {
//       case "off-duty":
//         statusIndex = 0
//         color = statuses[0].color
//         break
//       case "sleeper":
//         statusIndex = 1
//         color = statuses[1].color
//         break
//       case "driving":
//         statusIndex = 2
//         color = statuses[2].color
//         break
//       case "on-duty":
//         statusIndex = 3
//         color = statuses[3].color
//         break
//     }

//     const y = gridStartY + statusIndex * statusHeight + statusHeight / 2

//     ctx.strokeStyle = "#000000"
//     ctx.lineWidth = 2
//     ctx.beginPath()
//     ctx.moveTo(x1, y)
//     ctx.lineTo(x2, y)
//     ctx.stroke()

//     if (i < sortedSegments.length - 1) {
//       const nextSegment = sortedSegments[i + 1]
//       let nextStatusIndex = 0

//       switch (nextSegment.status) {
//         case "off-duty":
//           nextStatusIndex = 0
//           break
//         case "sleeper":
//           nextStatusIndex = 1
//           break
//         case "driving":
//           nextStatusIndex = 2
//           break
//         case "on-duty":
//           nextStatusIndex = 3
//           break
//       }

//       const nextY = gridStartY + nextStatusIndex * statusHeight + statusHeight / 2

//       if (statusIndex !== nextStatusIndex) {
//         ctx.beginPath()
//         ctx.moveTo(x2, y)
//         ctx.lineTo(x2, nextY)
//         ctx.stroke()
//       }
//     }

//     ctx.fillStyle = "#dc2626"
//     ctx.beginPath()
//     ctx.arc(x1, y, 3, 0, 2 * Math.PI)
//     ctx.fill()
//     ctx.beginPath()
//     ctx.arc(x2, y, 3, 0, 2 * Math.PI)
//     ctx.fill()
//   }
// }
