import { describe, expect, it } from 'vitest';
import { toFluentDate } from '../nodes/Fluentcart/resources/license/hooks';

describe('toFluentDate', () => {
	it.each([
		['2027-06-15', '2027-06-15 00:00:00'],
		['2027-06-15T10:30:00Z', '2027-06-15 10:30:00'],
		['2027-06-15T10:30:00+02:00', '2027-06-15 08:30:00'],
		['lifetime', 'lifetime'],
	])('%s → %s', (input, expected) => {
		expect(toFluentDate(input)).toBe(expected);
	});

	it('rejects text that is not a date', () => {
		expect(toFluentDate('soon')).toBeUndefined();
		expect(toFluentDate('')).toBeUndefined();
	});
});
