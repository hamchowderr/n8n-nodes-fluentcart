import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { Fluentcart } from '../nodes/Fluentcart/Fluentcart.node';
import researchJson from '../docs/research/fluentcart-operations.json';
import undocumentedJson from '../docs/research/fluentcart-undocumented-routes.json';

interface ResearchOperation {
	m: string;
	p: string;
	pro: boolean;
}

// Routes the free plugin registers but the vendor docs leave out (verified on the live route index).
const research = [
	...(researchJson as ResearchOperation[]),
	...(undocumentedJson.routes as ResearchOperation[]),
];

/** `/orders/{order}/subscriptions/{subscription}` → `/orders/{}/subscriptions/{}` */
const normalise = (path: string) => path.replace(/\{\w+\}/g, '{}').replace(/\/$/, '');
const key = (method: string, path: string) => `${method.toUpperCase()} ${normalise(path)}`;
const byKey = new Map(research.map((op) => [key(op.m, op.p), op]));

const description = new Fluentcart().description;
const operations = description.properties.filter(
	(property): property is INodeProperties => property.name === 'operation',
);

const rows = operations.flatMap((property) =>
	(property.options as INodePropertyOptions[]).map((option) => ({
		resource: String(property.displayOptions?.show?.resource?.[0]),
		operation: String(option.value),
		option,
	})),
);
const named = rows.map((row) => [`${row.resource}.${row.operation}`, row] as const);

describe('every operation calls a documented FluentCart endpoint', () => {
	it.each(named)('%s', (_name, row) => {
		const request = row.option.routing?.request;
		expect(request?.method).toBeTruthy();
		expect(byKey.has(key(String(request?.method), String(request?.url)))).toBe(true);
	});
});

describe('Pro operations say so', () => {
	it.each(named)('%s', (_name, row) => {
		const request = row.option.routing?.request;
		const op = byKey.get(key(String(request?.method), String(request?.url)));
		if (op?.pro) {
			expect(row.option.description).toMatch(/^Requires FluentCart Pro\./);
		} else {
			expect(row.option.description).not.toMatch(/FluentCart Pro/);
		}
	});
});

describe('operation copy follows the n8n UX guidelines', () => {
	it.each(named)('%s', (_name, row) => {
		const { option } = row;
		expect(option.name).toMatch(/^[A-Z]/);
		expect(option.action).toMatch(/^[A-Z][a-z]/);
		expect(option.action).not.toMatch(/\b(a|an|the)\b/);
		expect(option.description).toBeTruthy();
		if (row.operation === 'getAll') expect(option.action).toMatch(/^Get many /);
	});

	it('lists resources alphabetically', () => {
		const resource = description.properties.find((p) => p.name === 'resource');
		const names = (resource?.options as INodePropertyOptions[]).map((o) => o.name);
		expect(names).toEqual([...names].sort());
	});

	it("lists every resource's operations alphabetically", () => {
		for (const property of operations) {
			const names = (property.options as INodePropertyOptions[]).map((o) => o.name);
			expect(names).toEqual([...names].sort());
		}
	});
});

describe('parameters follow the n8n UX guidelines', () => {
	const all: INodeProperties[] = [];
	const walk = (props: INodeProperties[]) => {
		for (const prop of props) {
			all.push(prop);
			const nested = (prop.options ?? []) as Array<INodeProperties | INodePropertyOptions>;
			walk(nested.filter((o): o is INodeProperties => 'displayName' in o && 'type' in o));
		}
	};
	walk(description.properties);

	it('booleans start with "Whether"', () => {
		for (const prop of all.filter((p) => p.type === 'boolean')) {
			expect(prop.description, prop.name).toMatch(/^Whether /);
		}
	});

	it('placeholders start with "e.g."', () => {
		for (const prop of all.filter(
			(p) => typeof p.placeholder === 'string' && p.type === 'string',
		)) {
			expect(prop.placeholder, prop.name).toMatch(/^e\.g\. /);
		}
	});

	it('dropdown options are sorted', () => {
		for (const prop of all.filter((p) => p.type === 'options' || p.type === 'multiOptions')) {
			if (['resource', 'operation'].includes(prop.name)) continue;
			const names = ((prop.options ?? []) as INodePropertyOptions[]).map((o) => o.name);
			expect(names, prop.name).toEqual([...names].sort());
		}
	});
});

describe('node description', () => {
	it('is usable as a tool and has a subtitle', () => {
		expect(description.usableAsTool).toBe(true);
		expect(description.subtitle).toBeTruthy();
	});

	it('never sends a base URL of its own (the credential builds it)', () => {
		expect(description.requestDefaults?.baseURL).toBeUndefined();
	});
});

describe('customer requests follow the documented body', () => {
	const customer = description.properties.filter(
		(property) => property.displayOptions?.show?.resource?.[0] === 'customer',
	);

	it('requires only the email on Create, as the vendor OpenAPI does', () => {
		const required = customer
			.filter(
				(property) =>
					property.required && property.displayOptions?.show?.operation?.includes('create'),
			)
			.map((property) => property.name);
		expect(required).toEqual(['email']);
	});

	it('sends no customer id in the Update body', () => {
		const update = rows.find((row) => row.resource === 'customer' && row.operation === 'update');
		const names = (update?.option.routing?.send?.preSend ?? []).map((fn) => fn.name);
		expect(names).not.toContain('addCustomerId');
		expect(names).not.toContain('buildFullName');
	});
});
