import type {
  CompleteTripData,
  RouteSegment,
  DailyLog,
  HOSCompliance,
  LogSegment,
} from "@/lib/types";

const MAX_DRIVING_HOURS_PER_DAY = 11;
const MAX_ON_DUTY_HOURS_PER_DAY = 14;
const MAX_CYCLE_HOURS = 70;
const REQUIRED_BREAK_AFTER_HOURS = 8;
const REQUIRED_BREAK_DURATION = 0.5;
const REQUIRED_REST_DURATION = 10;
const AVERAGE_SPEED = 55;
const FUEL_STOP_INTERVAL = 1000;

export async function calculateRoute(
  tripData: CompleteTripData
): Promise<RouteSegment[]> {
  const segments: RouteSegment[] = [];

  const distances = await estimateDistances(
    tripData.currentLocation,
    tripData.pickupLocation,
    tripData.dropoffLocation
  );

  let currentTime = new Date(tripData.tripDate + "T08:00:00");
  let currentLocation = tripData.currentLocation;
  let totalDistance = 0;
  let drivingHoursToday = 0;
  let onDutyHoursToday = 0;

  // Check if we need rest before starting
  if (
    tripData.currentCycleUsed >=
    MAX_CYCLE_HOURS - MAX_DRIVING_HOURS_PER_DAY
  ) {
    segments.push({
      from: currentLocation,
      to: currentLocation,
      distance: 0,
      duration: REQUIRED_REST_DURATION,
      type: "rest",
    });
    currentTime = new Date(
      currentTime.getTime() + REQUIRED_REST_DURATION * 60 * 60 * 1000
    );
  }

  // Add fuel stops if needed
  let remainingDistance = distances.currentToPickup;
  let segmentStart = currentLocation;

  while (remainingDistance > 0) {
    const segmentDistance = Math.min(remainingDistance, FUEL_STOP_INTERVAL);
    const segmentDuration = segmentDistance / AVERAGE_SPEED;

    // Check if we need a break
    if (drivingHoursToday + segmentDuration > MAX_DRIVING_HOURS_PER_DAY) {
      segments.push({
        from: segmentStart,
        to: segmentStart,
        distance: 0,
        duration: REQUIRED_REST_DURATION,
        type: "rest",
      });
      currentTime = new Date(
        currentTime.getTime() + REQUIRED_REST_DURATION * 60 * 60 * 1000
      );
      drivingHoursToday = 0;
      onDutyHoursToday = 0;
    } else if (
      drivingHoursToday > 0 &&
      drivingHoursToday % REQUIRED_BREAK_AFTER_HOURS < 0.5
    ) {
      segments.push({
        from: segmentStart,
        to: segmentStart,
        distance: 0,
        duration: REQUIRED_BREAK_DURATION,
        type: "rest",
      });
      currentTime = new Date(
        currentTime.getTime() + REQUIRED_BREAK_DURATION * 60 * 60 * 1000
      );
    }

    const destination =
      remainingDistance <= FUEL_STOP_INTERVAL
        ? tripData.pickupLocation
        : `${segmentStart} (Fuel Stop)`;

    segments.push({
      from: segmentStart,
      to: destination,
      distance: segmentDistance,
      duration: segmentDuration,
      type: "driving",
    });

    drivingHoursToday += segmentDuration;
    onDutyHoursToday += segmentDuration;
    totalDistance += segmentDistance;
    remainingDistance -= segmentDistance;
    currentTime = new Date(
      currentTime.getTime() + segmentDuration * 60 * 60 * 1000
    );

    if (remainingDistance > 0) {
      segments.push({
        from: destination,
        to: destination,
        distance: 0,
        duration: 0.5,
        type: "fuel",
      });
      currentTime = new Date(currentTime.getTime() + 0.5 * 60 * 60 * 1000);
      onDutyHoursToday += 0.5;
      segmentStart = destination;
    }
  }

  // Pickup stop (1 hour)
  segments.push({
    from: tripData.pickupLocation,
    to: tripData.pickupLocation,
    distance: 0,
    duration: 1,
    type: "pickup",
  });
  currentTime = new Date(currentTime.getTime() + 1 * 60 * 60 * 1000);
  onDutyHoursToday += 1;

  // Segment 2: Pickup to Dropoff
  currentLocation = tripData.pickupLocation;
  remainingDistance = distances.pickupToDropoff;
  segmentStart = currentLocation;

  while (remainingDistance > 0) {
    const segmentDistance = Math.min(remainingDistance, FUEL_STOP_INTERVAL);
    const segmentDuration = segmentDistance / AVERAGE_SPEED;

    if (drivingHoursToday + segmentDuration > MAX_DRIVING_HOURS_PER_DAY) {
      segments.push({
        from: segmentStart,
        to: segmentStart,
        distance: 0,
        duration: REQUIRED_REST_DURATION,
        type: "rest",
      });
      currentTime = new Date(
        currentTime.getTime() + REQUIRED_REST_DURATION * 60 * 60 * 1000
      );
      drivingHoursToday = 0;
      onDutyHoursToday = 0;
    } else if (
      drivingHoursToday > 0 &&
      drivingHoursToday % REQUIRED_BREAK_AFTER_HOURS < 0.5
    ) {
      segments.push({
        from: segmentStart,
        to: segmentStart,
        distance: 0,
        duration: REQUIRED_BREAK_DURATION,
        type: "rest",
      });
      currentTime = new Date(
        currentTime.getTime() + REQUIRED_BREAK_DURATION * 60 * 60 * 1000
      );
    }

    const destination =
      remainingDistance <= FUEL_STOP_INTERVAL
        ? tripData.dropoffLocation
        : `${segmentStart} (Fuel Stop)`;

    segments.push({
      from: segmentStart,
      to: destination,
      distance: segmentDistance,
      duration: segmentDuration,
      type: "driving",
    });

    drivingHoursToday += segmentDuration;
    onDutyHoursToday += segmentDuration;
    totalDistance += segmentDistance;
    remainingDistance -= segmentDistance;
    currentTime = new Date(
      currentTime.getTime() + segmentDuration * 60 * 60 * 1000
    );

    if (remainingDistance > 0) {
      segments.push({
        from: destination,
        to: destination,
        distance: 0,
        duration: 0.5,
        type: "fuel",
      });
      currentTime = new Date(currentTime.getTime() + 0.5 * 60 * 60 * 1000);
      onDutyHoursToday += 0.5;
      segmentStart = destination;
    }
  }

  // Dropoff stop (1 hour)
  segments.push({
    from: tripData.dropoffLocation,
    to: tripData.dropoffLocation,
    distance: 0,
    duration: 1,
    type: "dropoff",
  });

  return segments;
}

async function estimateDistances(
  current: string,
  pickup: string,
  dropoff: string
): Promise<{ currentToPickup: number; pickupToDropoff: number }> {
  const hash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  };

  const currentToPickup = 200 + (hash(current + pickup) % 800);
  const pickupToDropoff = 400 + (hash(pickup + dropoff) % 1200);

  return { currentToPickup, pickupToDropoff };
}

export function generateDailyLogs(
  route: RouteSegment[],
  tripData: CompleteTripData
): DailyLog[] {
  const logs: DailyLog[] = [];
  let currentTime = new Date(tripData.tripDate + "T08:00:00");

  let currentDaySegments: LogSegment[] = [];
  let currentDayDate = currentTime.toISOString().split("T")[0];
  let odometer = tripData.startOdometer;

  const allSegments: Array<RouteSegment & { activity?: string }> = [...route];

  // Insert stop activities at appropriate points in the route
  for (const stop of tripData.stopActivities) {
    allSegments.push({
      from: stop.location,
      to: stop.location,
      distance: 0,
      duration: stop.duration,
      type:
        stop.status === "sleeper"
          ? "rest"
          : stop.status === "on-duty"
          ? "pickup"
          : "rest",
      activity: stop.activity,
    });
  }

  for (const segment of allSegments) {
    const startTime = new Date(currentTime);
    const endTime = new Date(
      currentTime.getTime() + segment.duration * 60 * 60 * 1000
    );

    // Check if we've crossed into a new day
    if (endTime.getDate() !== startTime.getDate()) {
      const endOfDay = new Date(startTime);
      endOfDay.setHours(23, 59, 59, 999);

      currentDaySegments.push({
        startTime,
        endTime: endOfDay,
        status: getLogStatus(segment.type),
        location: segment.from,
        odometer,
        activity: "activity" in segment ? segment.activity : undefined,
      });

      const totals = calculateDayTotals(currentDaySegments);
      logs.push({
        date: currentDayDate,
        segments: currentDaySegments,
        ...totals,
        driverInfo: tripData.driverInfo,
        shipperInfo: tripData.shipperInfo,
        startOdometer: currentDaySegments[0].odometer,
        endOdometer: odometer + segment.distance,
      });

      currentDaySegments = [];
      currentDayDate = endTime.toISOString().split("T")[0];

      const startOfNewDay = new Date(endTime);
      startOfNewDay.setHours(0, 0, 0, 0);

      currentDaySegments.push({
        startTime: startOfNewDay,
        endTime,
        status: getLogStatus(segment.type),
        location: segment.to,
        odometer: odometer + segment.distance,
        activity: "activity" in segment ? segment.activity : undefined,
      });
    } else {
      currentDaySegments.push({
        startTime,
        endTime,
        status: getLogStatus(segment.type),
        location: segment.from,
        odometer,
        activity: "activity" in segment ? segment.activity : undefined,
      });
    }

    odometer += segment.distance;
    currentTime = endTime;
  }

  // Add final day
  if (currentDaySegments.length > 0) {
    const totals = calculateDayTotals(currentDaySegments);
    logs.push({
      date: currentDayDate,
      segments: currentDaySegments,
      ...totals,
      driverInfo: tripData.driverInfo,
      shipperInfo: tripData.shipperInfo,
      startOdometer: currentDaySegments[0].odometer,
      endOdometer: odometer,
    });
  }

  return logs;
}

function getLogStatus(segmentType: RouteSegment["type"]): LogSegment["status"] {
  switch (segmentType) {
    case "driving":
      return "driving";
    case "rest":
      return "sleeper";
    case "pickup":
    case "dropoff":
    case "fuel":
      return "on-duty";
    default:
      return "off-duty";
  }
}

function calculateDayTotals(segments: LogSegment[]) {
  let totalDriving = 0;
  let totalOnDuty = 0;
  let totalSleeper = 0;
  let totalOffDuty = 0;

  for (const segment of segments) {
    const duration =
      (segment.endTime.getTime() - segment.startTime.getTime()) /
      (1000 * 60 * 60);

    switch (segment.status) {
      case "driving":
        totalDriving += duration;
        break;
      case "on-duty":
        totalOnDuty += duration;
        break;
      case "sleeper":
        totalSleeper += duration;
        break;
      case "off-duty":
        totalOffDuty += duration;
        break;
    }
  }

  return { totalDriving, totalOnDuty, totalSleeper, totalOffDuty };
}

export function calculateCompliance(
  currentCycleUsed: number,
  route: RouteSegment[]
): HOSCompliance {
  let totalDrivingHours = 0;
  let totalOnDutyHours = 0;

  for (const segment of route) {
    if (segment.type === "driving") {
      totalDrivingHours += segment.duration;
      totalOnDutyHours += segment.duration;
    } else if (
      segment.type === "pickup" ||
      segment.type === "dropoff" ||
      segment.type === "fuel"
    ) {
      totalOnDutyHours += segment.duration;
    }
  }

  const remainingCycleTime =
    MAX_CYCLE_HOURS - currentCycleUsed - totalOnDutyHours;
  const violations: string[] = [];

  if (remainingCycleTime < 0) {
    violations.push(
      `Exceeds 70-hour/8-day limit by ${Math.abs(remainingCycleTime).toFixed(
        1
      )} hours`
    );
  }

  if (totalDrivingHours > MAX_DRIVING_HOURS_PER_DAY) {
    violations.push(`Daily driving exceeds 11-hour limit`);
  }

  if (totalOnDutyHours > MAX_ON_DUTY_HOURS_PER_DAY) {
    violations.push(`Daily on-duty time exceeds 14-hour limit`);
  }

  return {
    remainingDriveTime: Math.max(
      0,
      MAX_DRIVING_HOURS_PER_DAY - totalDrivingHours
    ),
    remainingOnDutyTime: Math.max(
      0,
      MAX_ON_DUTY_HOURS_PER_DAY - totalOnDutyHours
    ),
    remainingCycleTime: Math.max(0, remainingCycleTime),
    nextRequiredBreak: null,
    violations,
  };
}
