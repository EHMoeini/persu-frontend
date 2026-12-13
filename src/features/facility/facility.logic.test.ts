import { describe, expect, it } from 'bun:test';

import {
    buildWeekDays,
    formatWeekRangeLabel,
    mapFacilityDetail,
    toJalaliDateParam,
    toSelectedSlot,
} from './facility.logic';
import type { IAvailabilityResponse, IFacilityDetailResponse } from './facility.models';

describe('facility Jalali calendar helpers', () => {
    const baseDate = new Date('2026-12-13T12:00:00Z'); // 1405-09-22 in Asia/Tehran

    it('formats a Date as a Jalali YYYY-MM-DD parameter in Asia/Tehran', () => {
        expect(toJalaliDateParam(baseDate)).toBe('1405-09-22');
        // 21:00 UTC on Dec 13 is 00:30 Dec 14 in Asia/Tehran (+03:30).
        expect(toJalaliDateParam(new Date('2026-12-13T21:00:00Z'))).toBe('1405-09-23');
    });

    it('builds 7 consecutive Jalali days with today/tomorrow badges on weekOffset 0', () => {
        const days = buildWeekDays(0, baseDate);

        expect(days).toHaveLength(7);
        expect(days[0]).toMatchObject({
            date: '1405-09-22',
            badge: 'today',
        });
        expect(days[1]).toMatchObject({
            date: '1405-09-23',
            badge: 'tomorrow',
        });
        expect(days[2].badge).toBeUndefined();
        expect(days[6].date).toBe('1405-09-28');
    });

    it('omits today/tomorrow badges on future weeks and builds a readable week range', () => {
        const nextWeek = buildWeekDays(1, baseDate);

        expect(nextWeek[0].date).toBe('1405-09-29');
        expect(nextWeek[0].badge).toBeUndefined();
        expect(nextWeek[6].date).toBe('1405-10-05');

        const label = formatWeekRangeLabel(nextWeek);
        expect(label).toContain('۲۹');
        expect(label).toContain('۵');
    });
});

describe('mapFacilityDetail', () => {
    it('deduplicates images, computes map URL, and extracts specs and amenities', () => {
        const raw: IFacilityDetailResponse = {
            id: '11111111-1111-1111-1111-111111111111',
            name: 'باشگاه پدل',
            description: 'شرح مجموعه',
            category: 'پدل',
            type: 'پدل',
            price: 480_000,
            picture: 'https://cdn.example.com/a.jpg',
            image_url: 'https://cdn.example.com/a.jpg',
            rating: 4.8,
            rating_count: 14,
            availability: true,
            city: 'تهران',
            address: 'تهران، نیاوران',
            latitude: 35.81,
            longitude: 51.47,
            opening_hours: '07:00 - 23:00',
            phone: '02122223333',
            gender: 'آقایان و بانوان',
            sports: ['پدل', 'تنیس'],
            amenities: ['پارکینگ اختصاصی', 'رختکن و دوش'],
        };

        const view = mapFacilityDetail(raw);

        expect(view.gallery).toHaveLength(1);
        expect(view.gallery[0].src).toBe('https://cdn.example.com/a.jpg');
        expect(view.mapHref).toBe('https://maps.google.com/?q=35.81,51.47');
        expect(view.address).toBe('تهران، نیاوران');
        expect(view.specs.map((spec) => spec.id)).toEqual(['hours', 'sports', 'gender', 'phone']);
        expect(view.amenities.map((amenity) => amenity.icon)).toEqual([
            '/assets/icons/facility/amenity-parking.svg',
            '/assets/icons/facility/amenity-locker.svg',
        ]);
    });

    it('handles missing optional fields, object-shaped amenities, and null coordinates', () => {
        const raw: IFacilityDetailResponse = {
            id: '22222222-2222-2222-2222-222222222222',
            name: 'سالن فوتسال',
            price: 300_000,
            rating: 4.2,
            city: 'شیراز',
            district: 'معالی‌آباد',
            latitude: null,
            longitude: null,
            sports: { futsal: 'فوتسال', volleyball: true, tennis: false },
            amenities: { wifi: true, cafe: 'بوفه سلامت', pool: false },
        };

        const view = mapFacilityDetail(raw);

        expect(view.gallery).toHaveLength(0);
        expect(view.mapHref).toBeNull();
        expect(view.address).toBe('شیراز، معالی‌آباد');
        expect(view.sportLabel).toBe('فوتسال');
        expect(view.specs.find((spec) => spec.id === 'sports')?.label).toBe('فوتسال، volleyball');
        expect(view.amenities.map((amenity) => amenity.title)).toEqual(['wifi', 'بوفه سلامت']);
    });
});

describe('toSelectedSlot', () => {
    it('builds the booking bar summary from a Jalali day and availability slot', () => {
        const day = buildWeekDays(0, new Date('2026-12-13T12:00:00Z'))[0];
        const availability: IAvailabilityResponse = {
            facility: {
                id: '11111111-1111-1111-1111-111111111111',
                name: 'باشگاه پدل',
                openingHours: '07:00-23:00',
                price: 480_000,
            },
            date: day.date,
            gregorianDate: '2026-12-13',
            timezone: 'Asia/Tehran',
            sessions: 1,
            durationMinutes: 60,
            pricePerSession: 480_000,
            totalPrice: 480_000,
            slots: [],
        };

        const selected = toSelectedSlot(
            day,
            {
                start: '17:00',
                end: '18:00',
                startAt: '2026-12-13T13:30:00Z',
                endAt: '2026-12-13T14:30:00Z',
                available: true,
            },
            availability,
        );

        expect(selected.key).toBe(`${day.date}:17:00`);
        expect(selected.dayLabel).toStartWith('امروز (');
        expect(selected.time).toBe('17:00 - 18:00');
        expect(selected.price).toBe(480_000);
        expect(selected.durationMinutes).toBe(60);
    });
});
