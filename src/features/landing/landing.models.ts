/** Compact facility item from `GET /api/facilities` for the landing carousel. */
export interface ILandingFacility {
    id: string;
    name: string;
    category?: string;
    type?: string;
    location?: string;
    price: number;
    picture?: string;
    rating: number;
}

/** Paginated response envelope from `GET /api/facilities`. */
export interface ILandingFacilityListResponse {
    results: ILandingFacility[];
}
