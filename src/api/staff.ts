import { api } from './client';
import { ENDPOINTS, venueStaffPath } from '../shared/apiContract';
import type { StaffInput, StaffMember, StaffRole } from '../shared/apiContract';

type VenueRouteType = 'hotels' | 'restaurants';

/** Team of a venue (owner and admins only; 404 otherwise). */
export async function fetchStaff(type: VenueRouteType, venueId: number) {
  return (await api.get<{ data: StaffMember[] }>(venueStaffPath(type, venueId))).data.data;
}

export async function addStaff(type: VenueRouteType, venueId: number, input: StaffInput) {
  return (await api.post<{ data: StaffMember }>(venueStaffPath(type, venueId), input)).data.data;
}

export async function changeStaffRole(id: number, role: StaffRole) {
  return (await api.patch<{ data: StaffMember }>(`${ENDPOINTS.hostStaff}/${id}`, { role })).data.data;
}

export async function removeStaff(id: number) {
  await api.delete(`${ENDPOINTS.hostStaff}/${id}`);
}
