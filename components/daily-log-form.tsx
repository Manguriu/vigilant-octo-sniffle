"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createTrip } from "@/lib/trips-api" 
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Truck, Plus, Trash2, Clock } from "lucide-react"

export function DailyLogForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const [formData, setFormData] = useState({
    driverInfo: {
      driverName: "",
      driverNumber: "",
      coDriverName: "",
      vehicleNumber: "",
      trailerNumber: "",
      carrierName: "",
      carrierAddress: "",
    },
    shipperInfo: {
      shipperName: "",
      commodity: "",
      loadNumber: "",
    },
    tripDate: new Date().toISOString().split("T")[0],
    startOdometer: 0,
    endOdometer: 0,
    logEntries: [] as {
      startTime: string
      endTime: string
      status: string
      location: string
      activity: string
    }[],
  })

  const addLogEntry = () => {
    setFormData({
      ...formData,
      logEntries: [
        ...formData.logEntries,
        { startTime: "00:00", endTime: "06:30", status: "off-duty", location: "", activity: "" },
      ],
    })
  }

  const removeLogEntry = (index: number) => {
    setFormData({
      ...formData,
      logEntries: formData.logEntries.filter((_, i) => i !== index),
    })
  }

  const updateLogEntry = (index: number, field: string, value: string) => {
    const updated = [...formData.logEntries]
    updated[index] = { ...updated[index], [field]: value }
    setFormData({ ...formData, logEntries: updated })
  }

  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault()
  //   setIsLoading(true)

  //   if (formData.logEntries.length === 0) {
  //     alert("Please add at least one log entry.")
  //     setIsLoading(false)
  //     return
  //   }

  //   try {
  //     // ✅ Build the payload for the backend
  //     const payload = {
  //       driver_name: formData.driverInfo.driverName,
  //       driver_number: formData.driverInfo.driverNumber,
  //       co_driver_name: formData.driverInfo.coDriverName,
  //       vehicle_number: formData.driverInfo.vehicleNumber,
  //       trailer_number: formData.driverInfo.trailerNumber,
  //       carrier_name: formData.driverInfo.carrierName,
  //       carrier_address: formData.driverInfo.carrierAddress,
  //       shipper_name: formData.shipperInfo.shipperName,
  //       commodity: formData.shipperInfo.commodity,
  //       load_number: formData.shipperInfo.loadNumber,
  //       trip_date: formData.tripDate,
  //       starting_odometer: formData.startOdometer,
  //       ending_odometer: formData.endOdometer,
  //       schedules: formData.logEntries.map((entry) => ({
  //         start_time: entry.startTime,
  //         end_time: entry.endTime,
  //         status: entry.status,
  //         location: entry.location,
  //         activity: entry.activity,
  //         driver_log: 1, // ✅ you can replace this with actual driver_log ID if backend requires it
  //       })),
  //     }

  //     // ✅ Send data through centralized API helper
  //     await createTrip(payload)

  //     alert("Trip log submitted successfully!")
  //     router.push("/results")
  //   } catch (error: any) {
  //     console.error("Error submitting log:", error)
  //     alert("Failed to submit log. Please check your connection or try again.")
  //   } finally {
  //     setIsLoading(false)
  //   }
  // }


  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  setIsLoading(true)

  if (formData.logEntries.length === 0) {
    alert("Please add at least one log entry.")
    setIsLoading(false)
    return
  }

  try {
    // ✅ Build the payload for the backend
    const payload = {
      driver_name: formData.driverInfo.driverName,
      driver_number: formData.driverInfo.driverNumber,
      co_driver_name: formData.driverInfo.coDriverName,
      vehicle_number: formData.driverInfo.vehicleNumber,
      trailer_number: formData.driverInfo.trailerNumber,
      carrier_name: formData.driverInfo.carrierName,
      carrier_address: formData.driverInfo.carrierAddress,
      shipper_name: formData.shipperInfo.shipperName,
      commodity: formData.shipperInfo.commodity,
      load_number: formData.shipperInfo.loadNumber,
      trip_date: formData.tripDate,
      starting_odometer: formData.startOdometer,
      ending_odometer: formData.endOdometer,
      schedules: formData.logEntries.map((entry) => ({
        id: 0, // Temporary ID that backend will replace
        start_time: entry.startTime,
        end_time: entry.endTime,
        status: entry.status,
        location: entry.location,
        activity: entry.activity,
        driver_log: 1,
      })),
    }

    // ✅ Send data through centralized API helper
    await createTrip(payload as any) // Use type assertion if needed

    alert("Trip log submitted successfully!")
    router.push("/results")
  } catch (error: any) {
    console.error("Error submitting log:", error)
    alert("Failed to submit log. Please check your connection or try again.")
  } finally {
    setIsLoading(false)
  }
}

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary rounded-lg">
              <Truck className="h-6 w-6 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl">Daily Log Entry</CardTitle>
          </div>
          <CardDescription>Enter your daily schedule to generate the ELD log sheet</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* ✅ Driver Information */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b border-border pb-2">Driver Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries({
                  driverName: "Driver Name",
                  driverNumber: "Driver Number",
                  coDriverName: "Co-Driver Name",
                  vehicleNumber: "Vehicle Number",
                  trailerNumber: "Trailer Number",
                  carrierName: "Carrier Name",
                  carrierAddress: "Carrier Address",
                }).map(([key, label]) => (
                  <div key={key} className="space-y-2">
                    <Label htmlFor={key}>{label}</Label>
                    <Input
                      id={key}
                      value={(formData.driverInfo as any)[key]}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          driverInfo: { ...formData.driverInfo, [key]: e.target.value },
                        })
                      }
                      required={key !== "coDriverName"}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* ✅ Shipper Information */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b border-border pb-2">Shipper Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries({
                  shipperName: "Shipper Name",
                  commodity: "Commodity",
                  loadNumber: "Load Number",
                }).map(([key, label]) => (
                  <div key={key} className="space-y-2">
                    <Label htmlFor={key}>{label}</Label>
                    <Input
                      id={key}
                      value={(formData.shipperInfo as any)[key]}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          shipperInfo: { ...formData.shipperInfo, [key]: e.target.value },
                        })
                      }
                      required
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* ✅ Trip Details */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold border-b border-border pb-2">Trip Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="tripDate">Trip Date *</Label>
                  <Input
                    type="date"
                    id="tripDate"
                    value={formData.tripDate}
                    onChange={(e) => setFormData({ ...formData, tripDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="startOdometer">Start Odometer *</Label>
                  <Input
                    type="number"
                    id="startOdometer"
                    value={formData.startOdometer}
                    onChange={(e) => setFormData({ ...formData, startOdometer: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="endOdometer">End Odometer *</Label>
                  <Input
                    type="number"
                    id="endOdometer"
                    value={formData.endOdometer}
                    onChange={(e) => setFormData({ ...formData, endOdometer: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>
            </section>

            {/* ✅ Log Entries */}
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  <h3 className="text-lg font-semibold">Daily Schedule *</h3>
                </div>
                <Button type="button" onClick={addLogEntry} variant="outline" size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Entry
                </Button>
              </div>

              {formData.logEntries.length === 0 && (
                <p className="text-center text-muted-foreground py-4">No log entries yet.</p>
              )}

              {formData.logEntries.map((entry, index) => (
                <Card key={index} className="p-4 bg-muted/30">
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                    {["startTime", "endTime", "status", "location", "activity"].map((field) => (
                      <div key={field} className="space-y-2">
                        <Label className="text-xs capitalize">{field}</Label>
                        {field === "status" ? (
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={entry.status}
                            onChange={(e) => updateLogEntry(index, "status", e.target.value)}
                          >
                            <option value="off-duty">Off Duty</option>
                            <option value="sleeper">Sleeper Berth</option>
                            <option value="driving">Driving</option>
                            <option value="on-duty">On Duty</option>
                          </select>
                        ) : (
                          <Input
                            type={field.includes("Time") ? "time" : "text"}
                            value={(entry as any)[field]}
                            onChange={(e) => updateLogEntry(index, field, e.target.value)}
                            required
                          />
                        )}
                      </div>
                    ))}

                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        onClick={() => removeLogEntry(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </section>

            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? "Submitting..." : "Submit Daily Log"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
