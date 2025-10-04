import api from "./api";

// 🧩 Interfaces
export interface Schedule {
  id: any;
  start_time: string;
  end_time: string;
  status: string;
  location: string;
  activity: string;
  driver_log: number;
}

export interface TripLog {
  id?: number;
  driver_name: string;
  driver_number: string;
  co_driver_name: string;
  vehicle_number: string;
  trailer_number: string;
  carrier_name: string;
  carrier_address: string;
  shipper_name: string;
  commodity: string;
  load_number: string;
  trip_date: string;
  starting_odometer: number;
  ending_odometer: number;
  schedules: Schedule[];
}

//atching and logging errors
async function handleRequest<T>(promise: Promise<{ data: T }>): Promise<T> {
  try {
    const response = await promise;
    return response.data;
  } catch (error: any) {
    console.error("API Error:", error.response?.data || error.message);
    throw error;
  }
}

// Get all trip logs
export async function getAllTrips(): Promise<TripLog[]> {
  return handleRequest(api.get("/trips/logs/"));
}

// Get a single trip log
export async function getTripById(id: number): Promise<TripLog> {
  return handleRequest(api.get(`/trips/logs/${id}/`));
}

// Create a new trip log
export async function createTrip(data: TripLog): Promise<TripLog> {
  return handleRequest(api.post("/trips/logs/", data));
}

// Update an existing trip log
export async function updateTrip(id: number, data: TripLog): Promise<TripLog> {
  return handleRequest(api.put(`/trips/logs/${id}/`, data));
}

// Delete a trip log
export async function deleteTrip(id: number): Promise<void> {
  await handleRequest(api.delete(`/trips/logs/${id}/`));
}
