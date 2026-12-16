import { z } from 'zod';

import type {
    IAvailabilityFacility,
    IAvailabilityResponse,
    IPaginatedReservationResponse,
    IPayment,
    IPaymentCallbackResponse,
    IReservationCreateInput,
    IReservationCreateResponse,
    IReservationWire,
} from './bookings.models';

export const reservationStatusSchema = z.enum([
    'pending_payment',
    'confirmed',
    'cancelled',
    'completed',
    'expired',
]);

export const paymentStatusSchema = z.enum(['initiated', 'paid', 'failed', 'cancelled', 'expired']);

export const reservationWireSchema: z.ZodType<IReservationWire> = z.object({
    id: z.string(),
    status: reservationStatusSchema,
    statusDisplay: z.string(),
    facility: z.object({
        id: z.string(),
        name: z.string(),
        type: z.string().optional(),
        city: z.string().optional(),
        picture: z.string().optional(),
        price: z.number(),
    }),
    date: z.string(),
    gregorianDate: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    startAt: z.string(),
    endAt: z.string(),
    sessions: z.number().int(),
    players: z.number().int(),
    pricePerSession: z.number(),
    totalPrice: z.number(),
    paymentStatus: z.string().nullable(),
    paymentId: z.string().nullable(),
    canCancel: z.boolean(),
    createdAt: z.string(),
    confirmedAt: z.string().nullable().optional(),
    cancelledAt: z.string().nullable().optional(),
    cancellationReason: z.string().nullable().optional(),
});

export const paginatedReservationResponseSchema: z.ZodType<IPaginatedReservationResponse> =
    z.object({
        count: z.number().int(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(reservationWireSchema),
    });

export const paymentSchema: z.ZodType<IPayment> = z.object({
    id: z.string(),
    gateway: z.string().optional(),
    authority: z.string(),
    amount: z.number(),
    status: paymentStatusSchema,
    reference: z.string().optional(),
    createdAt: z.string(),
    paidAt: z.string().nullable().optional(),
});

export const reservationCreateInputSchema: z.ZodType<IReservationCreateInput> = z.object({
    facility: z.string().trim().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    sessions: z.number().int().min(1).max(12),
    players: z.number().int().min(1).max(100),
});

export const reservationCreateResponseSchema: z.ZodType<IReservationCreateResponse> = z.object({
    reservation: reservationWireSchema,
    payment: paymentSchema,
    paymentUrl: z.string(),
});

export const paymentCallbackResponseSchema: z.ZodType<IPaymentCallbackResponse> = z.object({
    payment: paymentSchema,
    reservation: reservationWireSchema,
});

export const availabilityFacilitySchema: z.ZodType<IAvailabilityFacility> = z.object({
    id: z.string(),
    name: z.string(),
    type: z.string().optional(),
    city: z.string().optional(),
    openingHours: z.string().optional(),
    price: z.number(),
    availability: z.boolean().optional(),
});

export const availabilityResponseSchema: z.ZodType<IAvailabilityResponse> = z.object({
    facility: availabilityFacilitySchema,
    date: z.string(),
    gregorianDate: z.string(),
    timezone: z.string(),
    sessions: z.number().int(),
    durationMinutes: z.number().int(),
    pricePerSession: z.number(),
    totalPrice: z.number(),
    slots: z.array(
        z.object({
            start: z.string(),
            end: z.string(),
            startAt: z.string(),
            endAt: z.string(),
            available: z.boolean(),
        }),
    ),
});
