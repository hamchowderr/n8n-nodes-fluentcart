import type {
	IDataObject,
	IDisplayOptions,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
	INodePropertyOptions,
	PreSendAction,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { getManyFields, operationRouting, resolveIdParameter, type OperationSpec } from './routing';
import { FROM_V2, ONLY_V1 } from './versioning';

/**
 * Table-driven operations. Most FluentCart routes take a few IDs in the path,
 * a few query or body fields, and return one object. Each one is written as an
 * `OpSpec` and turned into an operation option plus its parameters here, so
 * every operation gets the same routing, error mapping and parameter rules.
 *
 * Parameters keep one definition per name within a resource: a parameter used
 * by several operations is one property whose `displayOptions` list them all
 * (two different properties with the same name break n8n's parameter checks).
 */

export type ParamType =
	| 'string'
	| 'number'
	| 'boolean'
	| 'options'
	| 'multiOptions'
	| 'json'
	| 'dateTime';

export interface ParamSpec {
	/** n8n parameter name (camelCase). A `{name}` token in the path is filled from it. */
	name: string;
	/** The parameter's display name. */
	label: string;
	description: string;
	type?: ParamType;
	/** Where the value goes. Default: `path` when the path has `{name}`, else `body`. */
	to?: 'path' | 'query' | 'body' | 'none';
	/**
	 * FluentCart's field name in the body or query. Dots nest (`data.method`).
	 * For a `json` parameter an empty key merges the object into the body root.
	 */
	key?: string;
	required?: boolean;
	default?: INodeProperties['default'];
	placeholder?: string;
	options?: INodePropertyOptions[];
	loadOptionsMethod?: string;
	/** Put the parameter in the operation's 'Additional Fields' collection. */
	optional?: boolean;
	/**
	 * Top-level in node version 1, in the collection from version 2 (moved for
	 * n8n's verification review; version 1 keeps saved workflows working).
	 */
	optionalFromV2?: boolean;
	/** Use this ready-made property (a resource locator) instead of building one. */
	property?: INodeProperties;
	/** Number parameters: send the value as a string list split on commas (for ID lists). */
	list?: boolean;
	typeOptions?: INodeProperties['typeOptions'];
}

export interface OpSpec extends Omit<OperationSpec, 'method' | 'path'> {
	name: string;
	value: string;
	action: string;
	description: string;
	method: OperationSpec['method'];
	path: string;
	params?: ParamSpec[];
	/** A paginated list: adds 'Return All' and 'Limit'. */
	paginate?: boolean;
	/** A list without pagination: adds only 'Limit'. */
	limit?: boolean;
}

function defaultFor(type: ParamType): INodeProperties['default'] {
	switch (type) {
		case 'number':
			return 0;
		case 'boolean':
			return false;
		case 'multiOptions':
			return [];
		case 'json':
			return '{}';
		default:
			return '';
	}
}

/** Parses a 'json' parameter value, which n8n may hand over as a string or an object. */
export function parseJsonParameter(
	context: IExecuteSingleFunctions,
	value: unknown,
	displayName: string,
): unknown {
	if (typeof value !== 'string') return value;
	if (value.trim() === '') return {};
	try {
		return JSON.parse(value) as unknown;
	} catch {
		throw new NodeOperationError(context.getNode(), `'${displayName}' isn't valid JSON`, {
			description: 'Enter a JSON object, for example {"enabled": "yes"}.',
		});
	}
}

/** A comma-separated list, a single number or an array, as a list of strings. */
function toList(value: unknown): string[] {
	if (Array.isArray(value)) return value.map((part) => String(part).trim()).filter((part) => part !== '');
	if (typeof value === 'number') return [String(value)];
	return String(value ?? '')
		.split(',')
		.map((part) => part.trim())
		.filter((part) => part !== '');
}

function setDeep(target: IDataObject, key: string, value: unknown): IDataObject {
	const parts = key.split('.');
	const root: IDataObject = { ...target };
	let node = root;
	for (let i = 0; i < parts.length - 1; i++) {
		const next = node[parts[i]];
		node[parts[i]] = next && typeof next === 'object' && !Array.isArray(next) ? { ...(next as IDataObject) } : {};
		node = node[parts[i]] as IDataObject;
	}
	node[parts[parts.length - 1]] = value as IDataObject;
	return root;
}

/**
 * preSend: writes the operation's body and query values. Done here rather than
 * with `routing.send` so dotted keys nest, JSON parameters are parsed, and
 * an empty optional value is left out.
 */
function sendParams(params: ParamSpec[], collection: string): PreSendAction {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		let body = { ...((requestOptions.body as IDataObject) ?? {}) };
		let qs = { ...((requestOptions.qs as IDataObject) ?? {}) };
		const v2 = (this.getNode().typeVersion ?? 1) >= 2;
		const isOptional = (param: ParamSpec) => param.optional || (param.optionalFromV2 && v2);
		const extra = params.some(isOptional)
			? ((this.getNodeParameter(collection, {}) as IDataObject) ?? {})
			: {};
		for (const param of params) {
			if (param.to === 'path' || param.to === 'none' || param.property) continue;
			const optional = isOptional(param);
			let value: unknown = optional
				? extra[param.name]
				: this.getNodeParameter(param.name, defaultFor(param.type ?? 'string'));
			if (value === undefined) continue;
			if (optional && (value === '' || (Array.isArray(value) && value.length === 0))) {
				continue;
			}
			if (param.type === 'json') value = parseJsonParameter(this, value, param.label);
			if (param.list) value = toList(value);
			const key = param.key ?? param.name;
			if (param.to === 'query') {
				qs = setDeep(qs, key, value);
			} else if (param.type === 'json' && key === '') {
				body = { ...body, ...((value as IDataObject) ?? {}) };
			} else {
				body = setDeep(body, key, value);
			}
		}
		const next: IHttpRequestOptions = { ...requestOptions, qs };
		if (requestOptions.method !== 'GET' && requestOptions.method !== 'DELETE') next.body = body;
		else if (Object.keys(body).length > 0) next.body = body;
		return next;
	};
}

function resolveTarget(param: ParamSpec, path: string): ParamSpec {
	if (param.to) return param;
	return { ...param, to: path.includes(`{${param.name}}`) ? 'path' : 'body' };
}

function buildProperty(param: ParamSpec): INodeProperties {
	if (param.property) return { ...param.property };
	const type = param.type ?? 'string';
	const property: INodeProperties = {
		displayName: param.label,
		name: param.name,
		type,
		default: param.default ?? defaultFor(type),
		description: param.description,
	};
	if (param.required && !param.optional) property.required = true;
	if (param.placeholder) property.placeholder = param.placeholder;
	if (param.options) property.options = param.options;
	if (param.loadOptionsMethod) {
		property.typeOptions = { ...(param.typeOptions ?? {}), loadOptionsMethod: param.loadOptionsMethod };
	} else if (param.typeOptions) {
		property.typeOptions = param.typeOptions;
	}
	if (type === 'json' && !property.typeOptions) property.typeOptions = { rows: 4 };
	return property;
}

/** Compares two properties, ignoring where they are shown. */
function sameDefinition(a: INodeProperties, b: INodeProperties): boolean {
	const strip = (property: INodeProperties) => {
		const copy: Partial<INodeProperties> = { ...property };
		delete copy.displayOptions;
		return JSON.stringify(copy);
	};
	return strip(a) === strip(b);
}

function addOperationTo(property: INodeProperties, resource: string, operation: string): void {
	const show = (property.displayOptions?.show ?? {}) as NonNullable<IDisplayOptions['show']>;
	const resources = (show.resource as string[] | undefined) ?? [];
	if (resources.length > 0 && !resources.includes(resource)) {
		throw new Error(`Parameter '${property.name}' is shared across resources`);
	}
	// Shown for every operation of the resource already.
	if (resources.length > 0 && show.operation === undefined) return;
	const operations = (show.operation as string[] | undefined) ?? [];
	if (operations.includes(operation)) return;
	property.displayOptions = {
		...(property.displayOptions ?? {}),
		show: { ...show, resource: [resource], operation: [...operations, operation] },
	};
}

/**
 * Adds `property` (shown for `operation`) to `fields`, or, when the resource
 * already has a property of that name with the same definition, shows that
 * one for `operation` too. Extra `show` conditions (e.g. `returnAll`) are kept.
 */
function mergeField(
	fields: INodeProperties[],
	property: INodeProperties,
	resource: string,
	operation: string,
): void {
	const existing = fields.find((field) => {
		if (field.name !== property.name) return false;
		const resources = (field.displayOptions?.show?.resource as string[] | undefined) ?? [resource];
		return resources.includes(resource);
	});
	if (!existing) {
		const show = (property.displayOptions?.show ?? {}) as NonNullable<IDisplayOptions['show']>;
		fields.push({
			...property,
			displayOptions: { show: { ...show, resource: [resource], operation: [operation] } },
		});
		return;
	}
	if (!sameDefinition(existing, property)) {
		throw new Error(
			`Parameter '${resource}.${property.name}' has two definitions (operation '${operation}')`,
		);
	}
	addOperationTo(existing, resource, operation);
}

/**
 * Adds table-defined operations to a resource: their options go into
 * `operationProperty.options`, their parameters into `fields` (reusing a
 * property of the same name when its definition is the same).
 */
export function addOperations(
	resource: string,
	operationProperty: INodeProperties,
	fields: INodeProperties[],
	specs: OpSpec[],
): void {
	const options = (operationProperty.options ?? []) as INodePropertyOptions[];
	for (const spec of specs) {
		if (options.some((option) => option.value === spec.value)) {
			throw new Error(`Operation '${resource}.${spec.value}' is defined twice`);
		}
		const params = (spec.params ?? []).map((param) => resolveTarget(param, spec.path));
		const collection = `${spec.value}Fields`;
		const sendable = params.filter((p) => p.to !== 'path' && p.to !== 'none' && !p.property);
		const routing = operationRouting({
			...spec,
			preSend: [...(sendable.length > 0 ? [sendParams(params, collection)] : []), ...(spec.preSend ?? [])],
		});
		options.push({
			name: spec.name,
			value: spec.value,
			action: spec.action,
			description: spec.description,
			routing,
		});

		const show = { resource: [resource], operation: [spec.value] };
		for (const param of params.filter((p) => !p.optional)) {
			const property = buildProperty(param);
			if (param.optionalFromV2) property.displayOptions = { show: { ...ONLY_V1 } };
			mergeField(fields, property, resource, spec.value);
		}
		const optional = params.filter((p) => p.optional || p.optionalFromV2);
		if (optional.length > 0) {
			const onlyV2 = optional.every((p) => p.optionalFromV2);
			fields.push({
				displayName: spec.method === 'GET' ? 'Options' : 'Additional Fields',
				name: collection,
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: onlyV2 ? { ...show, ...FROM_V2 } : show },
				options: optional
					.map((param) => {
						const property = buildProperty({ ...param, required: false });
						delete property.required;
						if (param.optionalFromV2 && !onlyV2) property.displayOptions = { show: { ...FROM_V2 } };
						return property;
					})
					.sort((a, b) => a.displayName.localeCompare(b.displayName)),
			});
		}
		if (spec.paginate) {
			for (const property of getManyFields({})) {
				mergeField(fields, property, resource, spec.value);
			}
		}
		if (spec.limit) {
			mergeField(
				fields,
				{
					displayName: 'Limit',
					name: 'maxResults',
					type: 'number',
					typeOptions: { minValue: 1 },
					default: 50,
					description: 'Max number of results to return',
					routing: { output: { maxResults: '={{ $value }}' } },
				},
				resource,
				spec.value,
			);
		}
	}
	options.sort((a, b) => a.name.localeCompare(b.name));
	operationProperty.options = options;
}

/** Builds a new resource from table-defined operations. */
export function defineResource(
	resource: string,
	defaultOperation: string,
	specs: OpSpec[],
): { operations: INodeProperties; fields: INodeProperties[] } {
	const operations: INodeProperties = {
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: [resource] } },
		options: [],
		default: defaultOperation,
	};
	const fields: INodeProperties[] = [];
	addOperations(resource, operations, fields, specs);
	return { operations, fields };
}

/**
 * preSend factory: copies path IDs into the body, for routes that read the
 * record ID from the body instead of the URL. `map` is body key → parameter name.
 */
export function pathToBody(map: Record<string, string>): PreSendAction {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const body = { ...((requestOptions.body as IDataObject) ?? {}) };
		for (const [key, parameter] of Object.entries(map)) {
			body[key] = await resolveIdParameter.call(this, parameter);
		}
		return { ...requestOptions, body };
	};
}
