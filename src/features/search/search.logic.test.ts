import { describe, expect, it } from 'bun:test';

import {
    buildFacilitySearchQueryParams,
    parseSearchParams,
    resolveSearchOrdering,
    serializeSearchParams,
} from './search.logic';

describe('search ordering and server query params', () => {
    it('resolves backend ordering for satisfaction and price', () => {
        expect(resolveSearchOrdering('satisfaction', '')).toBe('-rating');
        expect(resolveSearchOrdering('satisfaction', '  ')).toBe('-rating');
        expect(resolveSearchOrdering('satisfaction', 'پدل')).toBe('relevance');
        expect(resolveSearchOrdering('price', '')).toBe('price');
        expect(resolveSearchOrdering('price', 'پدل')).toBe('price');
    });

    it('builds server-side query params omitting defaults and encoding filters', () => {
        const defaultParams = buildFacilitySearchQueryParams('', {
            sport: 'all',
            sort: 'satisfaction',
            minRating: null,
            maxPrice: null,
            freeSlotsOnly: false,
            page: 1,
            pageSize: 20,
        });

        expect(defaultParams.get('q')).toBeNull();
        expect(defaultParams.get('sport')).toBeNull();
        expect(defaultParams.get('min_rating')).toBeNull();
        expect(defaultParams.get('max_price')).toBeNull();
        expect(defaultParams.get('available')).toBeNull();
        expect(defaultParams.get('ordering')).toBe('-rating');
        expect(defaultParams.get('page')).toBe('1');
        expect(defaultParams.get('page_size')).toBe('20');

        const filteredParams = buildFacilitySearchQueryParams('  پدل  ', {
            sport: 'paddle',
            sort: 'price',
            minRating: 4.5,
            maxPrice: 800_000,
            freeSlotsOnly: true,
            page: 2,
            pageSize: 20,
        });

        expect(filteredParams.get('q')).toBe('پدل');
        expect(filteredParams.get('sport')).toBe('paddle');
        expect(filteredParams.get('min_rating')).toBe('4.5');
        expect(filteredParams.get('max_price')).toBe('800000');
        expect(filteredParams.get('available')).toBe('true');
        expect(filteredParams.get('ordering')).toBe('price');
        expect(filteredParams.get('page')).toBe('2');
        expect(filteredParams.get('page_size')).toBe('20');
    });

    it('round-trips shareable URL search params', () => {
        const serialized = serializeSearchParams(
            {
                sport: 'football',
                sort: 'price',
                minRating: 4.8,
                maxPrice: 500_000,
                freeSlotsOnly: true,
            },
            'چمن',
        );

        expect(parseSearchParams(serialized)).toEqual({
            query: 'چمن',
            sport: 'football',
            sort: 'price',
            minRating: 4.8,
            maxPrice: 500_000,
            freeSlotsOnly: true,
        });
    });
});
