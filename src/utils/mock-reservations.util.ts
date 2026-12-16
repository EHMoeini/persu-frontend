/**
 * safeLocalStorage-backed mock reservation and payment ledger for offline/mock booking flows.
 * // shortcut: localStorage-backed mock ledger, replace once live /api/reservations and /api/payments are guaranteed reachable
 */

import { getMockFacilityDetail, jalaliToGregorianDate, toTehranUtcIso } from './mock-catalog.util';
import { safeLocalStorage } from './safe-storage.util';

export const MOCK_RESERVATIONS_STORAGE_KEY = 'persu.mock.reservations.v1';

export type TMockReservationStatus =
    'pending_payment' | 'confirmed' | 'cancelled' | 'completed' | 'expired';

export type TMockPaymentStatus = 'initiated' | 'paid' | 'failed' | 'cancelled' | 'expired';

/** Wire shape matching OpenAPI `ReservationFacility`. */
export interface IMockReservationFacility {
    id: string;
    name: string;
    type?: string;
    city?: string;
    picture?: string;
    price: number;
}

/** Wire shape matching OpenAPI `Reservation`. */
export interface IMockReservation {
    id: string;
    status: TMockReservationStatus;
    statusDisplay: string;
    facility: IMockReservationFacility;
    date: string;
    gregorianDate: string;
    startTime: string;
    endTime: string;
    startAt: string;
    endAt: string;
    sessions: number;
    players: number;
    pricePerSession: number;
    totalPrice: number;
    paymentStatus: string | null;
    paymentId: string | null;
    canCancel: boolean;
    createdAt: string;
    confirmedAt: string | null;
    cancelledAt: string | null;
    cancellationReason: string;
}

/** Wire shape matching OpenAPI `Payment`. */
export interface IMockPayment {
    id: string;
    gateway?: string;
    authority: string;
    amount: number;
    status: TMockPaymentStatus;
    reference?: string;
    createdAt: string;
    paidAt: string | null;
}

/** Wire shape matching OpenAPI `ReservationCreateResponse`. */
export interface IMockReservationCreateResponse {
    reservation: IMockReservation;
    payment: IMockPayment;
    paymentUrl: string;
}

/** Wire shape matching OpenAPI `PaymentCallbackResponse`. */
export interface IMockPaymentCallbackResponse {
    payment: IMockPayment;
    reservation: IMockReservation;
}

export interface IMockReservationCreateInput {
    facility: {
        id: string;
        name: string;
        type?: string;
        city?: string;
        picture?: string;
        price?: number;
    };
    date: string;
    startTime: string;
    endTime?: string;
    sessions: number;
    players: number;
}

type TStoredMockBooking = {
    reservation: IMockReservation;
    payment: IMockPayment;
};

const STATUS_DISPLAY: Record<TMockReservationStatus, string> = {
    pending_payment: 'در انتظار پرداخت',
    confirmed: 'رزروشده',
    cancelled: 'لغو شده',
    completed: 'تکمیل شده',
    expired: 'منقضی‌شده',
};

export function isMockId(id: string): boolean {
    return id.startsWith('mock-');
}

function readLedger(): TStoredMockBooking[] {
    const raw = safeLocalStorage.getItem(MOCK_RESERVATIONS_STORAGE_KEY);
    if (!raw) return [];

    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as TStoredMockBooking[]) : [];
    } catch {
        return [];
    }
}

function writeLedger(entries: TStoredMockBooking[]): void {
    safeLocalStorage.setItem(MOCK_RESERVATIONS_STORAGE_KEY, JSON.stringify(entries));
}

function generateMockSuffix(): string {
    const randomPart = Math.random().toString(36).slice(2, 8);
    return `${Date.now().toString(36)}-${randomPart}`;
}

function addHoursToTime(startTime: string, sessions: number): string {
    const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(startTime.trim());
    if (!match) return startTime;
    const hour = (Number(match[1]) + sessions) % 24;
    return `${String(hour).padStart(2, '0')}:${match[2]}`;
}

/** Creates a `pending_payment` mock reservation + `initiated` payment in safeLocalStorage. */
export function createMockReservation(
    input: IMockReservationCreateInput,
): IMockReservationCreateResponse {
    const suffix = generateMockSuffix();
    const reservationId = `mock-res-${suffix}`;
    const paymentId = `mock-pay-${suffix}`;
    const now = new Date().toISOString();
    const safeSessions = Math.max(1, Math.min(12, Math.floor(input.sessions || 1)));
    const safePlayers = Math.max(1, Math.min(100, Math.floor(input.players || 1)));

    const catalogDetail = getMockFacilityDetail(input.facility.id);
    const pricePerSession = input.facility.price ?? catalogDetail?.price ?? 500_000;
    const totalPrice = pricePerSession * safeSessions;
    const endTime = input.endTime ?? addHoursToTime(input.startTime, safeSessions);
    const gregorianDate = jalaliToGregorianDate(input.date);
    const startAt = toTehranUtcIso(gregorianDate, input.startTime);
    const endAt = new Date(new Date(startAt).getTime() + safeSessions * 60 * 60_000).toISOString();

    const reservation: IMockReservation = {
        id: reservationId,
        status: 'pending_payment',
        statusDisplay: STATUS_DISPLAY.pending_payment,
        facility: {
            id: input.facility.id,
            name: input.facility.name,
            type: input.facility.type ?? catalogDetail?.type,
            city: input.facility.city ?? catalogDetail?.city,
            picture: input.facility.picture ?? catalogDetail?.picture,
            price: pricePerSession,
        },
        date: input.date,
        gregorianDate,
        startTime: input.startTime,
        endTime,
        startAt,
        endAt,
        sessions: safeSessions,
        players: safePlayers,
        pricePerSession,
        totalPrice,
        paymentStatus: 'initiated',
        paymentId,
        canCancel: true,
        createdAt: now,
        confirmedAt: null,
        cancelledAt: null,
        cancellationReason: '',
    };

    const payment: IMockPayment = {
        id: paymentId,
        gateway: 'mock',
        authority: `MOCK-AUTH-${suffix.toUpperCase()}`,
        amount: totalPrice,
        status: 'initiated',
        reference: '',
        createdAt: now,
        paidAt: null,
    };

    const ledger = readLedger();
    ledger.unshift({ reservation, payment });
    writeLedger(ledger);

    return {
        reservation,
        payment,
        paymentUrl: `/bookings/${reservationId}/payment?mock=1`,
    };
}

/** Lists all stored mock reservations, newest start time first. */
export function listMockReservations(): IMockReservation[] {
    return readLedger()
        .map((entry) => entry.reservation)
        .sort(
            (a, b) => b.startAt.localeCompare(a.startAt) || b.createdAt.localeCompare(a.createdAt),
        );
}

export function getMockReservation(id: string): IMockReservation | null {
    return readLedger().find((entry) => entry.reservation.id === id)?.reservation ?? null;
}

export function getMockPayment(paymentId: string): IMockPayment | null {
    return readLedger().find((entry) => entry.payment.id === paymentId)?.payment ?? null;
}

export interface IMockPaymentSeed {
    reservation: IMockReservation;
    payment?: IMockPayment | null;
}

/** Completes a mock payment by reservation ID or payment ID, seeding live records if provided. */
export function completeMockPayment(
    id: string,
    outcome: 'success' | 'failed',
    seed?: IMockPaymentSeed,
): IMockPaymentCallbackResponse {
    const ledger = readLedger();
    let index = ledger.findIndex((entry) => entry.reservation.id === id || entry.payment.id === id);

    if (index === -1) {
        if (!seed) {
            throw new Error(`Mock reservation or payment not found: ${id}`);
        }

        const paymentId =
            seed.payment?.id || seed.reservation.paymentId || `mock-pay-${seed.reservation.id}`;
        const seedPayment: IMockPayment = seed.payment
            ? { ...seed.payment }
            : {
                  id: paymentId,
                  gateway: 'mock',
                  authority: `MOCK-AUTH-${seed.reservation.id.slice(0, 8).toUpperCase()}`,
                  amount: seed.reservation.totalPrice,
                  status: 'initiated',
                  reference: '',
                  createdAt: seed.reservation.createdAt,
                  paidAt: null,
              };
        const seedReservation: IMockReservation = seed.reservation.paymentId
            ? { ...seed.reservation }
            : { ...seed.reservation, paymentId };

        ledger.unshift({ reservation: seedReservation, payment: seedPayment });
        index = 0;
    }

    const current = ledger[index];
    const now = new Date().toISOString();

    const updatedPayment: IMockPayment =
        outcome === 'success'
            ? {
                  ...current.payment,
                  status: 'paid',
                  reference: `TRX-${Date.now().toString().slice(-8)}`,
                  paidAt: now,
              }
            : {
                  ...current.payment,
                  status: 'failed',
              };

    const updatedReservation: IMockReservation =
        outcome === 'success'
            ? {
                  ...current.reservation,
                  status: 'confirmed',
                  statusDisplay: STATUS_DISPLAY.confirmed,
                  paymentStatus: 'paid',
                  confirmedAt: now,
                  canCancel: true,
              }
            : {
                  ...current.reservation,
                  status: 'pending_payment',
                  statusDisplay: STATUS_DISPLAY.pending_payment,
                  paymentStatus: 'failed',
                  canCancel: true,
              };

    ledger[index] = { reservation: updatedReservation, payment: updatedPayment };
    writeLedger(ledger);

    return { payment: updatedPayment, reservation: updatedReservation };
}

/** Cancels a stored mock reservation and disables further cancellation. */
export function cancelMockReservation(id: string): IMockReservation {
    const ledger = readLedger();
    const index = ledger.findIndex((entry) => entry.reservation.id === id);
    if (index === -1) {
        throw new Error(`Mock reservation not found: ${id}`);
    }

    const current = ledger[index];
    const now = new Date().toISOString();
    const shouldCancelPayment = current.payment.status === 'initiated';

    const updatedPayment: IMockPayment = shouldCancelPayment
        ? { ...current.payment, status: 'cancelled' }
        : current.payment;

    const updatedReservation: IMockReservation = {
        ...current.reservation,
        status: 'cancelled',
        statusDisplay: STATUS_DISPLAY.cancelled,
        cancelledAt: now,
        canCancel: false,
        paymentStatus: shouldCancelPayment ? 'cancelled' : current.reservation.paymentStatus,
    };

    ledger[index] = { reservation: updatedReservation, payment: updatedPayment };
    writeLedger(ledger);

    return updatedReservation;
}
