import type {
	DeclarativeRestApiSettings,
	IDataObject,
	IExecutePaginationFunctions,
	IExecuteSingleFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	IN8nHttpFullResponse,
	INodeExecutionData,
	IDisplayOptions,
	INodeProperties,
	JsonObject,
	INodePropertyOptions,
	PostReceiveAction,
	PreSendAction,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';
import { pathSegment } from './connection';
import { failureInSuccess, fluentApiError } from './errors';
import { fluentApiRequest, getPath } from './transport';

/**
 * Declarative routing helpers. Every operation's routing is built with
 * `operationRouting()`, so every request gets the same path handling,
 * error mapping and response unwrapping. Template: copy as-is to other
 * Fluent plugin packages.
 */

export const PAGE_SIZE = 100;

export interface OperationSpec {
	method: IHttpRequestMethods;
	/** Endpoint path with `{parameterName}` tokens, e.g. `/orders/{orderId}/transactions`. */
	path: string;
	/** The route comes from the Pro add-on. */
	pro?: boolean;
	/** Where the record (or list of records) sits in the response, e.g. `order` or `orders.data`. */
	rootProperty?: string;
	/** Replace the response with `{ deleted: true }`. */
	deleted?: boolean;
	/** Fields kept when 'Output' is 'Simplified'. */
	simplifyFields?: string[];
	/** The record's ID field, always kept by 'Output' > 'Selected Fields' (default `id`). */
	idField?: string;
	/** preSend steps run before path parameters are resolved (e.g. `fillFromRecord`). */
	prepare?: PreSendAction[];
	/** Extra preSend steps, run after path parameters are resolved. */
	preSend?: PreSendAction[];
	/** Extra postReceive steps, run after unwrapping and simplifying. */
	postReceive?: PostReceiveAction[];
	/** The response is a file: read it as raw bytes. */
	binary?: boolean;
}

function itemIndexOf(context: IExecuteSingleFunctions): number {
	try {
		return context.getItemIndex();
	} catch {
		return 0;
	}
}

interface ResourceLocatorValue {
	__rl?: boolean;
	mode?: string;
	value?: unknown;
}

/**
 * Resolves one ID parameter (a resource locator or a plain value) to a path segment.
 * A locator in URL mode has already been reduced to the ID by its `extractValue`.
 */
export async function resolveIdParameter(
	this: IExecuteSingleFunctions,
	name: string,
): Promise<string> {
	const raw = this.getNodeParameter(name, undefined, { extractValue: false }) as
		| ResourceLocatorValue
		| string
		| number
		| undefined;
	const isLocator = typeof raw === 'object' && raw !== null;
	const value: unknown = isLocator
		? this.getNodeParameter(name, undefined, { extractValue: true })
		: raw;
	return toSegment(this, name, value);
}

function toSegment(context: IExecuteSingleFunctions, name: string, value: unknown): string {
	try {
		return pathSegment(value);
	} catch {
		throw new NodeOperationError(context.getNode(), `'${String(value ?? '')}' isn't a valid ID`, {
			description: `Choose a record from the list or enter its ID in the '${name}' parameter.`,
			itemIndex: itemIndexOf(context),
		});
	}
}

/**
 * Replaces `{parameterName}` tokens in `template` with resolved IDs. Tokens
 * already filled by an earlier preSend (see `fillFromRecord`) are left alone.
 */
export async function resolvePath(
	this: IExecuteSingleFunctions,
	template: string,
): Promise<{ url: string; qs: IDataObject }> {
	const tokens = Array.from(template.matchAll(/\{(\w+)\}/g)).map((match) => match[1]);
	let url = template;
	for (const name of tokens) {
		const segment = await resolveIdParameter.call(this, name);
		url = url.replace(`{${name}}`, segment);
	}
	return { url, qs: {} };
}

/** preSend: resolves the `{parameterName}` tokens in the request URL. */
export const resolvePathParameters: PreSendAction = async function (
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const template = String(requestOptions.url ?? '');
	if (!/\{\w+\}/.test(template)) return requestOptions;
	const { url, qs } = await resolvePath.call(this, template);
	return { ...requestOptions, url, qs: { ...((requestOptions.qs as IDataObject) ?? {}), ...qs } };
};

/**
 * preSend factory: fills a `{token}` in the URL from a field of another record.
 * FluentCart addresses subscription actions as
 * `/orders/{order}/subscriptions/{subscriptionId}`, so the subscription is read
 * first and its `parent_order_id` fills `{order}`. Runs before path resolution.
 */
export function fillFromRecord(
	token: string,
	getPathTemplate: string,
	rootProperty: string,
	field: string,
): PreSendAction {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const template = String(requestOptions.url ?? '');
		if (!template.includes(`{${token}}`)) return requestOptions;
		const itemIndex = itemIndexOf(this);
		const { url } = await resolvePath.call(this, getPathTemplate);
		const response = await fluentApiRequest.call(this, 'GET', url, {}, undefined, { itemIndex });
		const value = getPath(response, `${rootProperty}.${field}`);
		if (value === undefined || value === null || value === '') {
			throw new NodeOperationError(
				this.getNode(),
				`FluentCart returned the record without '${field}' [item ${itemIndex}]`,
				{ description: 'Check the ID in the node parameters and run the node again.', itemIndex },
			);
		}
		return { ...requestOptions, url: template.replace(`{${token}}`, pathSegment(value)) };
	};
}

/**
 * preSend factory: FluentCart requires `key` on some updates (a coupon's
 * code and title, a customer's email). When the user left it out, the current value is read first
 * so that the update only changes what the user set.
 */
export function keepCurrentValue(
	getPathTemplate: string,
	rootProperty: string,
	bodyPath: string,
	key: string | string[],
): PreSendAction {
	const keys = Array.isArray(key) ? key : [key];
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const body = { ...((requestOptions.body as IDataObject) ?? {}) };
		const target = (bodyPath ? ((body[bodyPath] as IDataObject) ?? {}) : body) as IDataObject;
		const missing = keys.filter((k) => target[k] === undefined || target[k] === '');
		if (missing.length === 0) return requestOptions;
		const { url, qs } = await resolvePath.call(this, getPathTemplate);
		const response = await fluentApiRequest.call(this, 'GET', url, qs, undefined, {
			itemIndex: itemIndexOf(this),
		});
		const record = getPath(response, rootProperty) as IDataObject | undefined;
		const next = { ...target };
		for (const k of missing) {
			if (record?.[k] !== undefined && record[k] !== null) next[k] = record[k];
		}
		return { ...requestOptions, body: bodyPath ? { ...body, [bodyPath]: next } : next };
	};
}

/**
 * postReceive factory: for endpoints whose response doesn't hold the record
 * reads the record again and returns it.
 */
export function refetch(getPathTemplate: string, rootProperty = ''): PostReceiveAction {
	return async function (this: IExecuteSingleFunctions): Promise<INodeExecutionData[]> {
		const { url, qs } = await resolvePath.call(this, getPathTemplate);
		const response = await fluentApiRequest.call(this, 'GET', url, qs, undefined, {
			itemIndex: itemIndexOf(this),
		});
		const record = getPath(response, rootProperty);
		return record && typeof record === 'object' ? [{ json: record as IDataObject }] : [];
	};
}

/** postReceive factory: maps any non-2xx response, or a failure inside a 200, to a clear error. */
export function checkResponse(
	spec: Pick<OperationSpec, 'pro' | 'rootProperty'>,
): PostReceiveAction {
	const expectKey = spec.rootProperty ? spec.rootProperty.split('.')[0] : undefined;
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
		response: IN8nHttpFullResponse,
	): Promise<INodeExecutionData[]> {
		const itemIndex = itemIndexOf(this);
		if (response.statusCode >= 300) {
			throw fluentApiError(this.getNode(), response.statusCode, response.body, {
				pro: spec.pro,
				itemIndex,
			});
		}
		const failure = failureInSuccess(response.body, expectKey);
		if (failure) {
			throw new NodeApiError(this.getNode(), (response.body ?? {}) as JsonObject, {
				message: `${failure} [item ${itemIndex}]`,
				description: 'Check the node parameters and run the node again.',
				itemIndex,
			});
		}
		return items;
	};
}

/** postReceive factory: returns the record, or one item per record, found at `path`. */
export function unwrap(path: string): PostReceiveAction {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		const value = getPath(items[0]?.json, path);
		if (Array.isArray(value)) {
			return value.map((entry) => ({
				json: (entry && typeof entry === 'object' ? entry : { value: entry }) as IDataObject,
			}));
		}
		if (value && typeof value === 'object') return [{ json: value as IDataObject }];
		return [];
	};
}

/**
 * Some routes answer with a bare JSON list (one item per entry) or a bare
 * `true` (`{ success: true }`).
 */
export async function splitList(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	if (items.length !== 1) return items;
	const body = items[0].json as unknown;
	if (typeof body === 'boolean') return [{ json: { success: body } }];
	if (!Array.isArray(body)) return items;
	return (body as unknown[]).map((json) => ({
		json: (json && typeof json === 'object' ? json : { value: json }) as IDataObject,
	}));
}

/**
 * postReceive factory for the 'Output' parameter (n8n UX guidelines, AI tool
 * nodes): 'simplified' keeps `fields`, 'raw' keeps everything, and 'selected'
 * keeps the record ID plus the fields chosen in 'Fields'.
 */
export function simplify(fields: string[], idField = 'id'): PostReceiveAction {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		const output = this.getNodeParameter('output', 'simplified') as string;
		if (output === 'raw') return items;
		const keep =
			output === 'selected'
				? [idField, ...((this.getNodeParameter('fields', []) as string[]) ?? [])]
				: fields;
		return items.map((item) => {
			const json: IDataObject = {};
			for (const field of keep) {
				if (item.json[field] !== undefined) json[field] = item.json[field];
			}
			return { ...item, json };
		});
	};
}

/** postReceive: replaces the response with `{ deleted: true }` (n8n UX guidelines). */
export const markDeleted: PostReceiveAction = async function (): Promise<INodeExecutionData[]> {
	return [{ json: { deleted: true } }];
};

/**
 * Pagination for 'Return All' and 'Limit': requests `page` 1, 2, … with `per_page` in the
 * query string until a page comes back short.
 */
export async function paginateAll(
	this: IExecutePaginationFunctions,
	requestData: DeclarativeRestApiSettings.ResultOptions,
): Promise<INodeExecutionData[]> {
	// 'Limit' pages too: FluentCart caps per_page (150 for reviews, 200 elsewhere),
	// so one request with per_page = Limit fails above the cap.
	const returnAll = this.getNodeParameter('returnAll', false) as boolean;
	const limit = returnAll ? Infinity : Number(this.getNodeParameter('limit', 50));
	const pageSize = Math.min(PAGE_SIZE, limit);
	const results: INodeExecutionData[] = [];
	for (let page = 1; page <= 10_000 && results.length < limit; page++) {
		const pageItems = await this.makeRoutingRequest({
			...requestData,
			options: {
				...requestData.options,
				qs: { ...(requestData.options.qs ?? {}), page, per_page: pageSize },
			},
		});
		results.push(...pageItems);
		if (pageItems.length < pageSize) break;
	}
	return returnAll ? results : results.slice(0, limit);
}

/** Builds the `routing` for one operation option. */
export function operationRouting(spec: OperationSpec): INodePropertyOptions['routing'] {
	const postReceive: PostReceiveAction[] = [checkResponse(spec)];
	if (spec.deleted) {
		postReceive.push(markDeleted);
	} else if (spec.rootProperty) {
		postReceive.push(unwrap(spec.rootProperty));
	} else {
		postReceive.push(splitList);
	}
	if (spec.simplifyFields) postReceive.push(simplify(spec.simplifyFields, spec.idField));
	postReceive.push(...(spec.postReceive ?? []));

	return {
		request: spec.binary
			? { method: spec.method, url: spec.path, encoding: 'arraybuffer', json: false }
			: { method: spec.method, url: spec.path },
		send: { preSend: [...(spec.prepare ?? []), resolvePathParameters, ...(spec.preSend ?? [])] },
		output: { postReceive },
	};
}

/** 'Return All' + 'Limit' for a Get Many operation. */
export function getManyFields(show: NonNullable<IDisplayOptions['show']>): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			routing: {
				// Both modes page through paginateAll, which reads 'Limit' itself.
				send: { paginate: true },
				operations: { pagination: paginateAll },
			},
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: { show: { ...show, returnAll: [false] } },
			typeOptions: { minValue: 1 },
			default: 50,
			description: 'Max number of results to return',
		},
	];
}

/** Turns a FluentCart field name into a label: `invoice_no` → `Invoice No`. */
function fieldLabel(field: string): string {
	if (field.toLowerCase() === 'id') return 'ID';
	return field
		.split('_')
		.map((word) => (word === 'id' ? 'ID' : word.charAt(0).toUpperCase() + word.slice(1)))
		.join(' ');
}

/**
 * The 'Output' parameter for AI tool nodes (n8n UX guidelines): Simplified
 * (the same 10 fields 'Simplify' would keep), Raw, or Selected Fields with a
 * 'Fields' picker. The record ID is always returned with Selected Fields.
 */
export function outputFields(
	show: NonNullable<IDisplayOptions['show']>,
	simpleFields: string[],
	allFields: string[],
	idField = 'id',
): INodeProperties[] {
	return [
		{
			displayName: 'Output',
			name: 'output',
			type: 'options',
			displayOptions: { show },
			default: 'simplified',
			description: 'How much of each record to return. Smaller output keeps AI agents focused.',
			options: [
				{
					name: 'Raw',
					value: 'raw',
					description: 'Return every field FluentCart sends',
				},
				{
					name: 'Selected Fields',
					value: 'selected',
					description: 'Return the ID plus the fields you choose',
				},
				{
					name: 'Simplified',
					value: 'simplified',
					description: `Return the ${simpleFields.length} most useful fields: ${simpleFields.join(', ')}`,
				},
			],
		},
		{
			displayName: 'Fields',
			name: 'fields',
			type: 'multiOptions',
			displayOptions: { show: { ...show, output: ['selected'] } },
			default: [],
			description: `Fields to return. The ID (${idField}) is always included.`,
			options: allFields
				.filter((field) => field !== idField)
				.map((field) => ({ name: fieldLabel(field), value: field }))
				.sort((a, b) => a.name.localeCompare(b.name)),
		},
	];
}

/** preSend factory: merges fixed values into the request body. */
export function addToBody(values: IDataObject): PreSendAction {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		return {
			...requestOptions,
			body: { ...((requestOptions.body as IDataObject) ?? {}), ...values },
		};
	};
}

/**
 * preSend factory: sends the input item's binary file as multipart/form-data,
 * under `field`, with the other body fields as plain form fields. The binary
 * property's name comes from the 'binaryPropertyName' parameter.
 */
export function multipartFile(field = 'file'): PreSendAction {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const property = String(this.getNodeParameter('binaryPropertyName', 'data'));
		const meta = this.helpers.assertBinaryData(property);
		const content = await this.helpers.getBinaryDataBuffer(property);
		const boundary = `----FluentCartN8n${Date.now().toString(16)}`;
		const quote = (value: string) => value.replace(/["\r\n]/g, '_');
		const parts: Buffer[] = [];
		const fields = (requestOptions.body ?? {}) as IDataObject;
		for (const [key, value] of Object.entries(fields)) {
			if (value === undefined || value === null) continue;
			const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
			parts.push(
				Buffer.from(
					`--${boundary}\r\nContent-Disposition: form-data; name="${quote(key)}"\r\n\r\n${text}\r\n`,
				),
			);
		}
		parts.push(
			Buffer.from(
				`--${boundary}\r\nContent-Disposition: form-data; name="${quote(field)}"; filename="${quote(meta.fileName ?? 'file')}"\r\nContent-Type: ${meta.mimeType}\r\n\r\n`,
			),
			content,
			Buffer.from(`\r\n--${boundary}--\r\n`),
		);
		return {
			...requestOptions,
			body: Buffer.concat(parts),
			headers: {
				...(requestOptions.headers ?? {}),
				'Content-Type': `multipart/form-data; boundary=${boundary}`,
			},
		};
	};
}
