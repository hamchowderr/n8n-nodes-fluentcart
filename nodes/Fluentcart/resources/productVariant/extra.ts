import type { INodeProperties } from 'n8n-workflow';
import type { OpSpec, ParamSpec } from '../../shared/builder';
import { productLocator } from '../../shared/descriptions';

/** The variant picker, shared by the core and the extra variant operations. */
export const variantIdField: INodeProperties = {
	displayName: 'Variant Name or ID',
	name: 'variantId',
	type: 'options',
	required: true,
	default: '',
	typeOptions: {
		loadOptionsMethod: 'getProductVariants',
		loadOptionsDependsOn: ['productId.value'],
	},
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};

const product: ParamSpec = {
	name: 'productId',
	label: 'Product',
	description: '',
	property: productLocator,
	to: 'none',
};
const variant: ParamSpec = {
	name: 'variantId',
	label: 'Variant',
	description: '',
	property: variantIdField,
	to: 'path',
};
const variantIds = (name: string, key: string): ParamSpec => ({
	name,
	label: 'Variant IDs',
	key,
	list: true,
	required: true,
	placeholder: 'e.g. 1, 2',
	description: 'Comma-separated IDs of the variants',
});

/** Variant operations beyond the core ones (see shared/builder.ts). */
export const productVariantExtraOperations: OpSpec[] = [
	{
		name: 'Bulk Update Prices',
		value: 'bulkUpdate',
		action: 'Update many product variant prices',
		description: 'Change the price, compare-at price or status of several variants in one call',
		method: 'POST',
		path: '/products/variants/bulk-update',
		params: [
			{
				name: 'variantUpdates',
				label: 'Updates (JSON)',
				key: 'updates',
				type: 'json',
				required: true,
				default: '[{"id": 1, "item_price": 1000, "compare_price": 0, "item_status": "active"}]',
				description: 'The changes as a JSON list, one object per variant with its ID. Prices are in cents.',
			},
		],
	},
	{
		name: 'Get Several by ID',
		value: 'getByIds',
		action: 'Get product variants by IDs',
		description: 'Retrieve the names of several variants by their IDs',
		method: 'GET',
		path: '/products/fetchVariationsByIds',
		rootProperty: 'products',
		params: [{ ...variantIds('fetchVariantIds', 'productIds'), to: 'query' }],
	},
	{
		name: 'Get Upgrade Options',
		value: 'getUpgradePaths',
		action: 'Get product variant upgrade options',
		description: 'List the plans an order of this variant can upgrade to',
		method: 'GET',
		path: '/products/variation/{variantId}/upgrade-paths',
		rootProperty: 'upgradePaths',
		params: [
			product,
			variant,
			{
				name: 'orderHash',
				label: 'Order Hash',
				key: 'params.order_hash',
				to: 'query',
				required: true,
				placeholder: 'e.g. 3f2b1c...',
				description: "The order's UUID (its 'uuid' field)",
			},
		],
	},
	{
		name: 'List Across Products',
		value: 'list',
		action: 'List product variants across products',
		description: 'List variants of any product, optionally only the given IDs',
		method: 'GET',
		path: '/products/variants',
		rootProperty: 'variants',
		limit: true,
		params: [
			{
				name: 'listVariantIds',
				label: 'Variant IDs',
				key: 'params.variant_ids',
				to: 'query',
				list: true,
				optional: true,
				placeholder: 'e.g. 1, 2',
				description: 'Comma-separated IDs to return only those variants',
			},
			{
				name: 'withProduct',
				label: 'Include Product',
				key: 'params.with_product',
				to: 'query',
				type: 'boolean',
				optional: true,
				description: 'Whether to include the product of each variant',
			},
		],
	},
	{
		name: 'Set Media',
		value: 'setMedia',
		action: 'Set product variant media',
		description: "Replace a variant's images",
		method: 'POST',
		path: '/products/variants/{variantId}/setMedia',
		params: [
			product,
			variant,
			{
				name: 'variantMedia',
				label: 'Media (JSON)',
				key: 'media',
				type: 'json',
				required: true,
				default: '[{"id": 0, "title": "Front", "url": "https://example.com/front.jpg"}]',
				description: 'The images as a JSON list of media library ID, title and URL',
			},
		],
	},
	{
		name: 'Set Pricing Table',
		value: 'setPricingTable',
		action: 'Set product variant pricing table',
		description: 'Set the text shown in the pricing table for a variant',
		method: 'PUT',
		path: '/products/variants/{variantId}/pricing-table',
		params: [
			product,
			variant,
			{
				name: 'pricingTableDescription',
				label: 'Description',
				key: 'description',
				required: true,
				typeOptions: { rows: 3 },
				description: 'The pricing table text',
			},
		],
	},
	{
		name: 'Set Tax Exempt',
		value: 'setTaxExempt',
		action: 'Set product variant tax exempt',
		description: 'Choose whether a variant is taxed, and with which tax class',
		method: 'POST',
		path: '/products/variants/{variantId}/tax-exempt',
		params: [
			product,
			variant,
			{
				name: 'variantTaxExempt',
				label: 'Tax Exempt',
				key: 'tax_exempt',
				type: 'options',
				required: true,
				default: 'no',
				description: 'Whether the variant is exempt from tax',
				options: [
					{ name: 'No', value: 'no' },
					{ name: 'Yes', value: 'yes' },
				],
			},
			{
				name: 'variantTaxClass',
				label: 'Tax Class Slug',
				key: 'tax_class',
				optional: true,
				placeholder: 'e.g. standard',
				description: 'The tax class to use when the variant is taxable',
			},
		],
	},
	{
		name: 'Update Many',
		value: 'groupBulkUpdate',
		action: 'Update many product variants',
		description: 'Apply the same values to several variants. Prices and costs are in cents.',
		method: 'POST',
		path: '/products/variants/group-bulk-update',
		params: [
			variantIds('groupVariantIds', 'variant_ids'),
			{ name: 'groupSku', label: 'SKU', key: 'sku', optional: true, description: 'SKU, used only when one variant is given' },
			{ name: 'groupItemPrice', label: 'Price (Cents)', key: 'item_price', type: 'number', optional: true, description: 'Price in cents' },
			{ name: 'groupComparePrice', label: 'Compare-at Price (Cents)', key: 'compare_price', type: 'number', optional: true, description: 'Compare-at price in cents' },
			{ name: 'groupManageStock', label: 'Track Stock', key: 'manage_stock', type: 'boolean', optional: true, description: 'Whether to track stock' },
			{ name: 'groupTotalStock', label: 'Stock', key: 'total_stock', type: 'number', optional: true, description: 'Units in stock' },
			{
				name: 'groupFulfillmentType',
				label: 'Fulfillment Type',
				key: 'fulfillment_type',
				type: 'options',
				optional: true,
				description: 'How the variant is delivered',
				options: [
					{ name: 'Digital', value: 'digital' },
					{ name: 'Physical', value: 'physical' },
				],
			},
			{ name: 'groupManageCost', label: 'Track Cost', key: 'manage_cost', type: 'boolean', optional: true, description: 'Whether to track cost' },
			{ name: 'groupItemCost', label: 'Cost (Cents)', key: 'item_cost', type: 'number', optional: true, description: 'Cost in cents' },
		],
	},
];
