"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { DailyLogEntry } from "@/lib/types"
import { getTripById, updateTrip } from "@/lib/trips-api" 

interface EditEntryDialogProps {
  entry: DailyLogEntry
  isOpen: boolean
  onClose: () => void
  onSave: (entry: DailyLogEntry) => void
  tripId?: number 
  scheduleIndex?: number
}

export function EditEntryDialog({ 
  entry, 
  isOpen, 
  onClose, 
  onSave, 
  tripId, 
  scheduleIndex 
}: EditEntryDialogProps) {
  const [editedEntry, setEditedEntry] = useState<DailyLogEntry>(entry)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setEditedEntry(entry)
  }, [entry])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      // If we have a tripId, we're editing an existing trip's schedule
      if (tripId) {
        const currentTrip = await getTripById(tripId)
        
        const updatedSchedules = [...currentTrip.schedules]
        
        if (scheduleIndex !== undefined && scheduleIndex >= 0) {
          updatedSchedules[scheduleIndex] = {
            ...updatedSchedules[scheduleIndex],
            start_time: editedEntry.startTime,
            end_time: editedEntry.endTime,
            status: editedEntry.status,
            location: editedEntry.location,
            activity: editedEntry.activity,
          }
        } else {
          updatedSchedules.push({
            start_time: editedEntry.startTime,
            end_time: editedEntry.endTime,
            status: editedEntry.status,
            location: editedEntry.location,
            activity: editedEntry.activity,
            driver_log: tripId,
            id: undefined
          })
        }

        await updateTrip(tripId, {
          ...currentTrip, 
          schedules: updatedSchedules, 
        })
      } else {
        console.warn("No tripId provided - entry won't be saved to backend")
      }

      // Update UI
      onSave(editedEntry)
      onClose()
    } catch (error) {
      console.error("Failed to save trip entry:", error)
      alert("Failed to save changes. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Log Entry</DialogTitle>
          <DialogDescription>
            Make changes to your log entry. {!tripId && "Note: This entry will only be saved locally without a trip association."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-startTime">Start Time</Label>
              <Input
                id="edit-startTime"
                type="time"
                value={editedEntry.startTime}
                onChange={(e) => setEditedEntry({ ...editedEntry, startTime: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-endTime">End Time</Label>
              <Input
                id="edit-endTime"
                type="time"
                value={editedEntry.endTime}
                onChange={(e) => setEditedEntry({ ...editedEntry, endTime: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-status">Status</Label>
            <select
              id="edit-status"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={editedEntry.status}
              onChange={(e) => setEditedEntry({ ...editedEntry, status: e.target.value as DailyLogEntry["status"] })}
            >
              <option value="off-duty">Off Duty</option>
              <option value="sleeper">Sleeper Berth</option>
              <option value="driving">Driving</option>
              <option value="on-duty">On Duty (Not Driving)</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-location">Location</Label>
            <Input
              id="edit-location"
              placeholder="City, State"
              value={editedEntry.location}
              onChange={(e) => setEditedEntry({ ...editedEntry, location: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-activity">Activity</Label>
            <Input
              id="edit-activity"
              placeholder="e.g., Fueling, Rest"
              value={editedEntry.activity}
              onChange={(e) => setEditedEntry({ ...editedEntry, activity: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}