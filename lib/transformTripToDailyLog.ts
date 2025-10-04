import type { TripLog } from "./trips-api";
import type { DailyLog, DailyLogData } from "./types";

// For ResultsContent component (returns DailyLog)
export function transformTripToDailyLog(trip: TripLog): DailyLog {
  // Calculate totals
  const calcTotal = (status: string) =>
    trip.schedules
      .filter((s) => s.status === status)
      .reduce((total, s) => {
        const start = new Date(`1970-01-01T${s.start_time}:00Z`);
        const end = new Date(`1970-01-01T${s.end_time}:00Z`);
        const diff = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
        return total + (diff > 0 ? diff : 0);
      }, 0);

  // Map schedules → LogSegments
  const segments = trip.schedules.map((s) => ({
    startTime: new Date(`1970-01-01T${s.start_time}:00Z`),
    endTime: new Date(`1970-01-01T${s.end_time}:00Z`),
    status: s.status as "off-duty" | "sleeper" | "driving" | "on-duty",
    location: s.location,
    activity: s.activity,
  }));

  return {
    date: trip.trip_date,
    totalDriving: calcTotal("driving"),
    totalOnDuty: calcTotal("on-duty"),
    totalSleeper: calcTotal("sleeper"),
    totalOffDuty: calcTotal("off-duty"),
    segments,
    driverInfo: {
      driverName: trip.driver_name,
      driverNumber: trip.driver_number,
      coDriverName: trip.co_driver_name,
      vehicleNumber: trip.vehicle_number,
      trailerNumber: trip.trailer_number,
      carrierName: trip.carrier_name,
      carrierAddress: trip.carrier_address,
    },
    shipperInfo: {
      shipperName: trip.shipper_name,
      commodity: trip.commodity,
      loadNumber: trip.load_number,
    },
    startOdometer: trip.starting_odometer,
    endOdometer: trip.ending_odometer,
  };
}

// For DailyLogList component (returns DailyLogData)
export function transformTripToDailyLogData(trip: TripLog): DailyLogData {
  return {
    id: trip.id?.toString() || `trip-${Date.now()}`, // Use trip ID as the id with fallback
    api_id: null, // Always set to null to match the type
    driverInfo: {
      driverName: trip.driver_name,
      driverNumber: trip.driver_number,
      coDriverName: trip.co_driver_name || "", // Handle optional field
      vehicleNumber: trip.vehicle_number,
      trailerNumber: trip.trailer_number,
      carrierName: trip.carrier_name,
      carrierAddress: trip.carrier_address,
    },
    shipperInfo: {
      shipperName: trip.shipper_name,
      commodity: trip.commodity,
      loadNumber: trip.load_number,
    },
    tripDate: trip.trip_date,
    startOdometer: trip.starting_odometer,
    endOdometer: trip.ending_odometer,
    logEntries: trip.schedules.map((schedule, index) => ({
      id: schedule.id?.toString() || `schedule-${trip.id}-${index}`, // Add id field with fallback
      startTime: schedule.start_time,
      endTime: schedule.end_time,
      status: schedule.status as "off-duty" | "sleeper" | "driving" | "on-duty",
      location: schedule.location,
      activity: schedule.activity,
    }))
  };
}