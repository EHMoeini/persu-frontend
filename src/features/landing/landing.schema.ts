import { z } from 'zod';

import type { ILandingFacility, ILandingFacilityListResponse } from './landing.models';

const landingFacilitySchema: z.ZodType<ILandingFacility> = z.object({
    id: z.string(),
    name: z.string(),
    category: z.string().optional(),
    type: z.string().optional(),
    location: z.string().optional(),
    price: z.number(),
    picture: z.string().optional(),
    rating: z.number(),
});

export const landingFacilityListSchema: z.ZodType<ILandingFacilityListResponse> = z.object({
    results: z.array(landingFacilitySchema),
});
