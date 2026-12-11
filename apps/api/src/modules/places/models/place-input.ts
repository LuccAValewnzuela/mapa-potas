export type CreatePlaceInput = {
  name: string;
  latitude: number;
  longitude: number;
  createdBy: string;
};

export type SearchPlacesInput = {
  q: string;
  lat?: number;
  lng?: number;
  limit: number;
};
