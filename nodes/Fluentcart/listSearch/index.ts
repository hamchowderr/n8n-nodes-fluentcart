import type { IDataObject, ILoadOptionsFunctions, INodeListSearchItems, INodeListSearchResult } from 'n8n-workflow';
import { fluentApiRequest, getPath } from '../shared/transport';

const SEARCH_PAGE_SIZE = 50;

/** One list-search method per searchable FluentCart list endpoint. */
function makeSearch(
	endpoint: string,
	dataPath: string,
	label: (record: IDataObject) => string,
	extraQs: IDataObject = {},
	pro = false,
	idField = 'id',
) {
	return async function (
		this: ILoadOptionsFunctions,
		filter?: string,
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const page = paginationToken ? Number(paginationToken) : 1;
		const qs: IDataObject = { ...extraQs, page, per_page: SEARCH_PAGE_SIZE };
		if (filter) qs.search = filter;
		const response = await fluentApiRequest.call(this, 'GET', endpoint, qs, undefined, { pro });
		const records = getPath(response, dataPath);
		const list = Array.isArray(records) ? (records as IDataObject[]) : [];
		const results: INodeListSearchItems[] = list.map((record) => ({
			name: label(record),
			value: String(record[idField]),
		}));
		const paginator = dataPath.split('.').slice(0, -1).join('.');
		const lastPage = Number(getPath(response, `${paginator}.last_page`) ?? page);
		return { results, paginationToken: page < lastPage ? String(page + 1) : undefined };
	};
}

export function personName(record: IDataObject): string {
	const name =
		record.full_name || [record.first_name, record.last_name].filter(Boolean).join(' ');
	return name ? `${String(name)} (${String(record.email)})` : String(record.email ?? '');
}

export function orderLabel(record: IDataObject): string {
	const invoice = record.invoice_no ? String(record.invoice_no) : `#${String(record.id)}`;
	const customer = record.customer as IDataObject | undefined;
	return customer?.email ? `${invoice} (${String(customer.email)})` : invoice;
}

export const listSearch = {
	searchOrders: makeSearch('/orders', 'orders.data', orderLabel),
	searchCustomers: makeSearch('/customers', 'customers.data', personName),
};
