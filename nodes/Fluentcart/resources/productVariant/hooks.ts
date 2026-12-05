import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { resolveIdParameter, resolvePath } from '../../shared/routing';
import { fluentApiRequest, getPath } from '../../shared/transport';

/** The variant columns FluentCart stores; Update sends all of them back. */
const VARIANT_FIELDS = [
	'id',
	'post_id',
	'variation_title',
	'sku',
	'item_price',
	'compare_price',
	'manage_cost',
	'item_cost',
	'fulfillment_type',
	'manage_stock',
	'stock_status',
	'total_stock',
	'available',
	'committed',
	'on_hold',
	'serial_index',
	'downloadable',
	'other_info',
];

/** preSend for Create: the product goes inside `variants` as `post_id`. */
export async function addProductToVariant(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = { ...((requestOptions.body as IDataObject) ?? {}) };
	const variant = { ...((body.variants as IDataObject) ?? {}) };
	variant.post_id = Number(await resolveIdParameter.call(this, 'productId'));
	if (variant.manage_stock === '1') {
		// FluentCart requires a stock status with tracked stock (422 "Stock status is required.").
		const total = Number(variant.total_stock ?? 0);
		if (variant.available === undefined) variant.available = total;
		if (variant.stock_status === undefined) {
			variant.stock_status = total > 0 ? 'in-stock' : 'out-of-stock';
		}
	}
	return { ...requestOptions, body: { ...body, variants: variant } };
}

/**
 * preSend for Update. `POST /products/variants/{id}` replaces the whole row:
 * a column left out is cleared (SKU, stock), and without `id` in the body it
 * fails with a server error (verified on 2.3.4, 2026-12-05). The stored
 * variant is read from the product's pricing and the user's changes laid over it.
 */
export async function mergeVariant(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const itemIndex = this.getItemIndex();
	const variantId = Number(this.getNodeParameter('variantId'));
	const { url } = await resolvePath.call(this, '/products/{productId}/pricing');
	const response = await fluentApiRequest.call(this, 'GET', url, {}, undefined, { itemIndex });
	const variants = (getPath(response, 'product.variants') as IDataObject[] | undefined) ?? [];
	const stored = variants.find((variant) => Number(variant.id) === variantId);
	if (!stored) {
		throw new NodeOperationError(
			this.getNode(),
			`The product has no variant with ID ${variantId} [item ${itemIndex}]`,
			{ description: 'Choose the variant from the list for this product.', itemIndex },
		);
	}
	const current: IDataObject = {};
	for (const field of VARIANT_FIELDS) {
		if (stored[field] !== undefined && stored[field] !== null) current[field] = stored[field];
	}
	const body = (requestOptions.body as IDataObject) ?? {};
	const changes = (body.variants as IDataObject) ?? {};
	return { ...requestOptions, body: { variants: { ...current, ...changes, id: variantId } } };
}
