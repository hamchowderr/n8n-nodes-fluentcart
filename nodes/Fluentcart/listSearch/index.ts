import type {
	IDataObject,
	ILoadOptionsFunctions,
	INodeListSearchItems,
	INodeListSearchResult,
	INodePropertyOptions,
} from 'n8n-workflow';
import { pathSegment } from '../shared/connection';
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
	const name = record.full_name || [record.first_name, record.last_name].filter(Boolean).join(' ');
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
	searchCoupons: makeSearch(
		'/coupons',
		'coupons.data',
		(r) => `${String(r.title)} (${String(r.code)})`,
	),
	searchSubscriptions: makeSearch('/subscriptions', 'data.data', (r) =>
		`#${String(r.id)} ${String(r.item_name ?? '')}`.trim(),
	),
	searchLicenses: makeSearch(
		'/licensing/licenses',
		'licenses.data',
		(r) => `${String(r.license_key)} (#${String(r.id)})`,
		{},
		true,
	),
	searchProducts: makeSearch(
		'/products',
		'products.data',
		(r) => String(r.post_title),
		{},
		false,
		'ID',
	),
};

export const loadOptions = {
	/** The addresses of the customer chosen in 'Customer'. */
	async getCustomerAddresses(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
		const customerId = this.getCurrentNodeParameter('customerId', { extractValue: true });
		if (customerId === undefined || customerId === '') return [];
		const response = await fluentApiRequest.call(
			this,
			'GET',
			`/customers/${pathSegment(customerId)}/address`,
		);
		const addresses = (getPath(response, 'addresses') as IDataObject[] | undefined) ?? [];
		return addresses.map((address) => {
			const primary = String(address.is_primary) === '1' ? ', primary' : '';
			const line = [address.address_1, address.city, address.country].filter(Boolean).join(', ');
			return {
				name: `${line || `Address ${String(address.id)}`} (${String(address.type || 'no type')}${primary})`,
				value: String(address.id),
				description: address.label ? `Label: ${String(address.label)}` : undefined,
			};
		});
	},

	/** Every label in the store. */
	async getLabels(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
		const response = await fluentApiRequest.call(this, 'GET', '/labels');
		const labels = (getPath(response, 'labels') as IDataObject[] | undefined) ?? [];
		return labels
			.map((label) => ({ name: String(label.value), value: String(label.id) }))
			.sort((a, b) => a.name.localeCompare(b.name));
	},

	/** Every product variant in the store, for order lines. */
	async getAllVariants(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
		const response: unknown = await fluentApiRequest.call(this, 'GET', '/variants');
		const variants = Array.isArray(response) ? (response as IDataObject[]) : [];
		return variants
			.filter((variant) => variant.item_status !== 'inactive')
			.map((variant) => ({
				name: String(variant.variation_title ?? `Variant ${String(variant.id)}`),
				value: String(variant.id),
				description: `ID ${String(variant.id)}, price ${(Number(variant.item_price ?? 0) / 100).toFixed(2)}${variant.sku ? `, SKU ${String(variant.sku)}` : ''}`,
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
	},

	/** The variants of the product chosen in 'Product'. */
	async getProductVariants(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
		const productId = this.getCurrentNodeParameter('productId', { extractValue: true });
		if (productId === undefined || productId === '') return [];
		const response = await fluentApiRequest.call(
			this,
			'GET',
			`/products/${pathSegment(productId)}`,
			{ 'with[]': 'variants' },
		);
		const variants =
			(getPath(response, 'product.variants') as IDataObject[] | undefined) ??
			(getPath(response, 'product.detail.variants') as IDataObject[] | undefined) ??
			[];
		return variants
			.map((variant) => ({
				name: String(variant.variation_title ?? `Variant ${String(variant.id)}`),
				value: String(variant.id),
				description: variant.sku ? `SKU: ${String(variant.sku)}` : undefined,
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
	},
};
