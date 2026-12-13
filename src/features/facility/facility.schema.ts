import { z } from 'zod';

import type { IAvailabilityResponse, IFacilityDetailResponse } from './facility.models';

export const facilityDetailResponseSchema: z.ZodType<IFacilityDetailResponse> = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string().optional(),
    category: z.string().optional(),
    type: z.string().optional(),
    location: z.string().optional(),
    price: z.number(),
    picture: z.string().optional(),
    rating: z.number(),
    availability: z.boolean().optional(),
    city: z.string().optional(),
    province: z.string().optional(),
    district: z.string().optional(),
    address: z.string().optional(),
    latitude: z.number().nullable().optional(),
    longitude: z.number().nullable().optional(),
    phone: z.string().optional(),
    price_irr: z.number().nullable().optional(),
    price_display: z.string().optional(),
    rating_count: z.number().optional(),
    opening_hours: z.string().optional(),
    sports: z.unknown().optional(),
    amenities: z.unknown().optional(),
    gender: z.string().optional(),
    image_url: z.string().optional(),
    source_name: z.string().optional(),
    source_url: z.string().optional(),
});

const availabilityFacilitySchema = z.object({
    id: z.string(),
    name: z.string(),
    type: z.string().optional(),
    city: z.string().optional(),
    openingHours: z.string(),
    price: z.number(),
    availability: z.boolean().optional(),
});

const availabilitySlotSchema = z.object({
    start: z.string(),
    end: z.string(),
    startAt: z.string(),
    endAt: z.string(),
    available: z.boolean(),
});

export const availabilityResponseSchema: z.ZodType<IAvailabilityResponse> = z.object({
    facility: availabilityFacilitySchema,
    date: z.string(),
    gregorianDate: z.string(),
    timezone: z.string(),
    sessions: z.number(),
    durationMinutes: z.number(),
    pricePerSession: z.number(),
    totalPrice: z.number(),
    slots: z.array(availabilitySlotSchema),
});
