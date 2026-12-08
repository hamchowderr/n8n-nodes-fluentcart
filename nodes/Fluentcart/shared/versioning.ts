import type { IDisplayOptions, INodeProperties } from 'n8n-workflow';

/**
 * Node version 2 moved optional parameters from the top of the form into
 * 'Options' / 'Additional Fields' collections (n8n verification review,
 * 2026-12-08). Version 1 keeps them where saved workflows expect them.
 */
export const NODE_VERSIONS = [1, 2];
export const DEFAULT_VERSION = 2;

/** Shown only in node version 1. */
export const ONLY_V1 = { '@version': [1] };
/** Shown from node version 2 on. */
export const FROM_V2 = { '@version': [{ _cnd: { gte: 2 } }] };

type Show = NonNullable<IDisplayOptions['show']>;

function showOf(property: INodeProperties): Show {
	return (property.displayOptions?.show ?? {}) as Show;
}

function operationsOf(property: INodeProperties): string[] {
	return (showOf(property).operation as string[] | undefined) ?? [];
}

/**
 * Moves the named top-level parameters of one resource into a collection,
 * from node version 2 on. For each operation that shows the parameter, it
 * joins that operation's existing collection, or a new one named
 * `fallback.name` when the operation has none. The top-level parameter stays,
 * shown only in version 1, so saved version 1 workflows keep their values.
 *
 * Collection children keep their `routing`, so declarative sending works the
 * same; a child shown for only some of a collection's operations gets a
 * `/operation` condition.
 */
export function moveIntoCollection(
	fields: INodeProperties[],
	resource: string,
	names: string[],
	fallback: { name: string; displayName: 'Options' | 'Additional Fields' },
): void {
	const inResource = (property: INodeProperties) =>
		((showOf(property).resource as string[] | undefined) ?? []).includes(resource);

	for (const name of names) {
		const original = fields.find(
			(field) => field.name === name && inResource(field) && field.type !== 'collection',
		);
		if (!original) throw new Error(`moveIntoCollection: '${resource}.${name}' not found`);
		const operations = operationsOf(original);
		const extraShow = { ...showOf(original) };
		delete extraShow.resource;
		delete extraShow.operation;
		delete extraShow['@version'];

		const child: INodeProperties = { ...original };
		delete child.required;
		delete child.displayOptions;

		original.displayOptions = {
			...(original.displayOptions ?? {}),
			show: { ...showOf(original), ...ONLY_V1 },
		};

		// Group the operations by the collection that will hold the child.
		const targets = new Map<INodeProperties, string[]>();
		let created: INodeProperties | undefined;
		for (const operation of operations) {
			let collection = fields.find(
				(field) =>
					field.type === 'collection' && inResource(field) && operationsOf(field).includes(operation),
			);
			if (!collection) {
				created =
					created ??
					fields.find(
						(field) =>
							field.type === 'collection' && field.name === fallback.name && inResource(field),
					);
				if (!created) {
					created = {
						displayName: fallback.displayName,
						name: fallback.name,
						type: 'collection',
						placeholder: 'Add Field',
						default: {},
						displayOptions: { show: { resource: [resource], operation: [], ...FROM_V2 } },
						options: [],
					};
					fields.push(created);
				}
				const show = showOf(created);
				const ops = (show.operation as string[]) ?? [];
				if (!ops.includes(operation)) show.operation = [...ops, operation];
				collection = created;
			}
			targets.set(collection, [...(targets.get(collection) ?? []), operation]);
		}

		for (const [collection, ops] of targets) {
			// A new collection can gain operations from later names, so its
			// children always name their operations.
			const all = operationsOf(collection);
			const conditions: Show = { ...FROM_V2 };
			if (collection === created || ops.length !== all.length) conditions['/operation'] = ops;
			for (const [key, value] of Object.entries(extraShow)) conditions[`/${key}`] = value;
			const options = (collection.options ?? []) as INodeProperties[];
			if (options.some((option) => option.name === name)) {
				throw new Error(`moveIntoCollection: '${resource}.${name}' already in '${collection.name}'`);
			}
			options.push({ ...child, displayOptions: { show: conditions } });
			options.sort((a, b) => a.displayName.localeCompare(b.displayName));
			collection.options = options;
		}
	}
}
