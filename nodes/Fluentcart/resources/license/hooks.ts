import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

/**
 * Formats any ISO 8601 date as the `YYYY-MM-DD HH:MM:SS` (UTC) FluentCart
 * expects, or returns `lifetime` unchanged.
 */
export function toFluentDate(value: unknown): string | undefined {
	const raw = String(value ?? '').trim();
	if (raw === '' || raw === 'lifetime') return raw || undefined;
	const date = new Date(raw);
	if (Number.isNaN(date.getTime())) return undefined;
	return date.toISOString().slice(0, 19).replace('T', ' ');
}

/** preSend for Extend Validity: sends the date in FluentCart's format. */
export async function formatExpirationDate(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	const formatted = toFluentDate(body.expiration_date);
	if (!formatted) {
		const itemIndex = this.getItemIndex();
		throw new NodeOperationError(
			this.getNode(),
			`'${String(body.expiration_date ?? '')}' in 'Expiration Date' isn't a date [item ${itemIndex}]`,
			{ description: "Enter a date such as 2027-06-15, or turn on 'Lifetime'.", itemIndex },
		);
	}
	return { ...requestOptions, body: { ...body, expiration_date: formatted } };
}
