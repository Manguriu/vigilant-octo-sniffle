export interface TripData {
  currentLocation: string;
  pickupLocation: string;
  dropoffLocation: string;
  currentCycleUsed: number;
}

export interface RouteSegment {
  from: string;
  to: string;
  distance: number;
  duration: number;
  type: "driving" | "rest" | "pickup" | "dropoff" | "fuel";
}

export interface DriverInfo {
  driverName: string;
  driverNumber: string;
  coDriverName?: string;
  vehicleNumber: string;
  trailerNumber: string;
  carrierName: string;
  carrierAddress: string;
}

export interface ShipperInfo {
  shipperName: string;
  commodity: string;
  loadNumber: string;
}

export interface StopActivity {
  location: string;
  activity: string;
  duration: number; // hours
  status: "off-duty" | "sleeper" | "on-duty";
}

export interface CompleteTripData {
  driverInfo: DriverInfo;
  shipperInfo: ShipperInfo;

  // Trip details
  tripDate: string;
  startOdometer: number;
  currentLocation: string;
  pickupLocation: string;
  dropoffLocation: string;
  currentCycleUsed: number;

  // Stop activities
  stopActivities: StopActivity[];
}

export interface DailyLogEntry {
  id: number | undefined;
  startTime: string;
  endTime: string;
  status: "off-duty" | "sleeper" | "driving" | "on-duty";
  location: string;
  activity: string;
}

export interface DailyLogData {
  api_id: null;
  id?: string;
  driverInfo: DriverInfo;
  shipperInfo: ShipperInfo;

  // Trip details
  tripDate: string;
  startOdometer: number;
  endOdometer: number;

  // Daily log entries
  logEntries: DailyLogEntry[];
}

export interface DailyLog {
  date: string;
  segments: LogSegment[];
  totalDriving: number;
  totalOnDuty: number;
  totalSleeper: number;
  totalOffDuty: number;
  driverInfo?: DriverInfo;
  shipperInfo?: ShipperInfo;
  startOdometer?: number;
  endOdometer?: number;
}

export interface LogSegment {
  startTime: Date;
  endTime: Date;
  status: "off-duty" | "sleeper" | "driving" | "on-duty";
  location: string;
  odometer?: number;
  activity?: string;
}

export interface HOSCompliance {
  remainingDriveTime: number;
  remainingOnDutyTime: number;
  remainingCycleTime: number;
  nextRequiredBreak: Date | null;
  violations: string[];
}
