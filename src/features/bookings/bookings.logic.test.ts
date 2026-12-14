import { describe, expect, test } from 'bun:test';

import {
    buildRebookDateOptions,
    countReservations,
    filterReservations,
    formatFullJalaliDate,
    formatReservationDate,
    formatReservationTrackingCode,
    formatShortReservationId,
    getBookingErrorMessage,
    mapReservation,
    paymentStatusLabel,
    reservationStatusLabel,
} from './bookings.logic';
import type { IReservationWire } from './bookings.models';

function makeWire(overrides: Partial<IReservationWire> = {}): IReservationWire {
    return {
        id: '11111111-2222-3333-4444-555555555555',
        status: 'confirmed',
        statusDisplay: 'Confirmed',
        facility: {
            id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
            name: 'باشگاه پدل اسپین نیاوران',
            type: 'پدل',
            city: 'تهران',
            picture: 'https://cdn.example.com/padel.png',
            price: 580_000,
        },
        date: '1405-09-22',
        gregorianDate: '2026-12-13',
        startTime: '18:30',
        endTime: '20:00',
        startAt: '2026-12-13T15:00:00Z',
        endAt: '2026-12-13T16:30:00Z',
        sessions: 2,
        players: 4,
        pricePerSession: 290_000,
        totalPrice: 580_000,
        paymentStatus: 'paid',
        paymentId: '99999999-8888-7777-6666-555555555555',
        canCancel: true,
        createdAt: '2026-12-12T10:00:00Z',
        confirmedAt: '2026-12-12T10:05:00Z',
        cancelledAt: null,
        cancellationReason: '',
        ...overrides,
    };
}

describe('mapReservation', () => {
    test('maps wire facility, times, price, and sport badge without inventing court/code', () => {
        const mapped = mapReservation(makeWire());

        expect(mapped.id).toBe('11111111-2222-3333-4444-555555555555');
        expect(mapped.facilityId).toBe('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee');
        expect(mapped.facilityName).toBe('باشگاه پدل اسپین نیاوران');
        expect(mapped.facilityCity).toBe('تهران');
        expect(mapped.subtitle).toBe('پدل • تهران • ۲ سانس');
        expect(mapped.sportLabel).toBe('پدل');
        expect(mapped.sportIcon).toBe('/assets/icons/landing/sport-paddle.svg');
        expect(mapped.date).toBe('2026-12-13');
        expect(mapped.jalaliDate).toBe('1405-09-22');
        expect(mapped.timeLabel).toBe('۱۸:۳۰ تا ۲۰:۰۰');
        expect(mapped.pricePerSession).toBe(290_000);
        expect(mapped.price).toBe(580_000);
        expect(mapped.canCancel).toBe(true);
        expect(mapped.image).toBe('https://cdn.example.com/padel.png');
    });

    test('handles omitted optional facility fields safely', () => {
        const mapped = mapReservation(
            makeWire({
                facility: { id: 'f1', name: 'مجموعه المپیک', price: 320_000 },
                sessions: 1,
            }),
        );

        expect(mapped.subtitle).toBe('۱ سانس');
        expect(mapped.image).toBeUndefined();
        expect(mapped.sportLabel).toBe('ورزشی');
    });
});

describe('countReservations', () => {
    test('buckets 5 wire statuses into 3 summary tiles', () => {
        const items = [
            mapReservation(makeWire({ id: '1', status: 'confirmed' })),
            mapReservation(makeWire({ id: '2', status: 'pending_payment' })),
            mapReservation(makeWire({ id: '3', status: 'completed' })),
            mapReservation(makeWire({ id: '4', status: 'cancelled' })),
            mapReservation(makeWire({ id: '5', status: 'expired' })),
        ];

        expect(countReservations(items)).toEqual({
            total: 5,
            active: 2,
            completed: 1,
            cancelled: 2,
        });
    });
});

describe('filterReservations', () => {
    test('keeps upcoming and recent slots inside the window, newest first', () => {
        const today = '2026-12-13';
        const items = [
            mapReservation(makeWire({ id: 'old', gregorianDate: '2026-10-01' })),
            mapReservation(makeWire({ id: 'recent', gregorianDate: '2026-12-10' })),
            mapReservation(makeWire({ id: 'upcoming', gregorianDate: '2026-12-15' })),
        ];

        const week = filterReservations(items, 'week', today);
        expect(week.map((r) => r.id)).toEqual(['upcoming', 'recent']);

        const all = filterReservations(items, 'all', today);
        expect(all.map((r) => r.id)).toEqual(['upcoming', 'recent', 'old']);
    });
});

describe('labels and date helpers', () => {
    test('formats reservation and payment status labels in Persian', () => {
        expect(reservationStatusLabel('pending_payment')).toBe('در انتظار پرداخت');
        expect(reservationStatusLabel('confirmed')).toBe('رزروشده');
        expect(reservationStatusLabel('completed')).toBe('تکمیل شده');
        expect(reservationStatusLabel('cancelled')).toBe('لغو شده');
        expect(reservationStatusLabel('expired')).toBe('منقضی‌شده');

        expect(paymentStatusLabel('initiated')).toBe('در انتظار پرداخت');
        expect(paymentStatusLabel('paid')).toBe('پرداخت‌شده');
        expect(paymentStatusLabel('failed')).toBe('ناموفق');
        expect(paymentStatusLabel('cancelled')).toBe('لغو شده');
        expect(paymentStatusLabel('expired')).toBe('منقضی‌شده');
    });

    test('formats reservation date relative to given reference day', () => {
        expect(formatReservationDate('2026-12-13', '2026-12-13')).toContain('(امروز)');
        expect(formatReservationDate('2026-12-14', '2026-12-13')).toContain('(۱ روز بعد)');
        expect(formatReservationDate('2026-12-10', '2026-12-13')).toContain('(۳ روز پیش)');
    });

    test('builds upcoming Jalali YYYY-MM-DD options starting from a reference date', () => {
        const options = buildRebookDateOptions(3, new Date('2026-12-13T12:00:00Z'));

        expect(options).toHaveLength(3);
        expect(options[0].jalaliDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(options[0].jalaliDate).toBe('1405-09-22');
        expect(options[1].jalaliDate).toBe('1405-09-23');
        expect(options[2].jalaliDate).toBe('1405-09-24');
    });

    test('formats short reservation id and tracking codes in uppercase', () => {
        expect(formatShortReservationId('11111111-2222-3333-4444-555555555555')).toBe('11111111');
        expect(formatReservationTrackingCode('11111111-2222-3333-4444-555555555555')).toBe(
            'PRS-111111',
        );
        expect(formatReservationTrackingCode('mock-res-ab12cd-998877')).toBe('PRS-AB12CD');
    });

    test('formats full Jalali date with weekday and year in Persian', () => {
        const formatted = formatFullJalaliDate('2026-12-13');
        expect(formatted).toContain('۱۴۰۵');
        expect(formatted).toContain('آذر');
    });

    test('maps API error codes and fallback statuses to Persian copy', () => {
        expect(getBookingErrorMessage('slot_unavailable', 409)).toContain('پر شده');
        expect(getBookingErrorMessage(undefined, 404)).toContain('پیدا نشد');
        expect(getBookingErrorMessage(undefined, 500)).toContain('خطا در برقراری ارتباط');
    });
});
