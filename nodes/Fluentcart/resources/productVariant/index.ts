import type { INodeProperties } from 'n8n-workflow';
import { productLocator } from '../../shared/descriptions';
import { operationRouting } from '../../shared/routing';
import { addProductToVariant, mergeVariant } from './hooks';

const show = (operation: string[]) => ({ resource: ['productVariant'], operation });
const VARIANT_PATH = '/products/variants/{variantId}';

export const productVariantOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['productVariant'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create product variant',
			description:
				'Add a one-time price option (variant) to a product, with its price in cents. A product needs one before it can be sold.',
			routing: operationRouting({
				method: 'POST',
				path: '/products/variants',
				rootProperty: 'data',
				preSend: [addProductToVariant],
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete product variant',
			description: 'Permanently remove a variant from its product',
			routing: operationRouting({ method: 'DELETE', path: VARIANT_PATH, deleted: true }),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many product variants',
			description: "List a product's variants with their prices (in cents) and stock",
			routing: operationRouting({
				method: 'GET',
				path: '/products/{productId}/pricing',
				rootProperty: 'product.variants',
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update product variant',
			description:
				"Change a variant's title, price, compare-at price, SKU or stock. Fields left out keep their current value.",
			routing: operationRouting({
				method: 'POST',
				path: VARIANT_PATH,
				rootProperty: 'data',
				preSend: [mergeVariant],
			}),
		},
	],
	default: 'getAll',
};

function variantFields(): INodeProperties[] {
	return [
		{
			displayName: 'Compare-At Price (Cents)',
			name: 'comparePrice',
			type: 'number',
			typeOptions: { minValue: 0 },
			default: 0,
			placeholder: 'e.g. 2499',
			description:
				'The crossed-out "was" price in the smallest currency unit. Must not be lower than the price.',
			routing: { send: { type: 'body', property: 'variants.compare_price' } },
		},
		{
			displayName: 'SKU',
			name: 'sku',
			type: 'string',
			default: '',
			placeholder: 'e.g. TSHIRT-RED-M',
			description: 'Stock keeping unit, up to 30 characters, unique in the store',
			routing: { send: { type: 'body', property: 'variants.sku' } },
		},
		{
			displayName: 'Track Stock',
			name: 'manageStock',
			type: 'boolean',
			default: false,
			description: 'Whether FluentCart counts stock for this variant',
			routing: {
				send: {
					type: 'body',
					property: 'variants.manage_stock',
					value: "={{ $value ? '1' : '0' }}",
				},
			},
		},
		{
			displayName: 'Total Stock',
			name: 'totalStock',
			type: 'number',
			typeOptions: { minValue: 0 },
			default: 0,
			description: 'Units in stock, used when Track Stock is on',
			routing: { send: { type: 'body', property: 'variants.total_stock' } },
		},
	];
}

export const productVariantFields: INodeProperties[] = [
	{ ...productLocator, displayOptions: { show: { resource: ['productVariant'] } } },
	{
		displayName: 'Variant Name or ID',
		name: 'variantId',
		type: 'options',
		required: true,
		default: '',
		typeOptions: {
			loadOptionsMethod: 'getProductVariants',
			loadOptionsDependsOn: ['productId.value'],
		},
		displayOptions: { show: show(['delete', 'update']) },
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Red, Medium',
		displayOptions: { show: show(['create']) },
		description: 'Name of the variant shown to buyers',
		routing: { send: { type: 'body', property: 'variants.variation_title' } },
	},
	{
		displayName: 'Price (Cents)',
		name: 'price',
		type: 'number',
		required: true,
		typeOptions: { minValue: 0 },
		default: 0,
		placeholder: 'e.g. 1999',
		displayOptions: { show: show(['create']) },
		description: 'Price in the smallest currency unit, as FluentCart stores it: 1999 is 19.99',
		routing: { send: { type: 'body', property: 'variants.item_price' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'createFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: variantFields(),
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: (
			[
				...variantFields(),
				{
					displayName: 'Price (Cents)',
					name: 'price',
					type: 'number',
					typeOptions: { minValue: 0 },
					default: 0,
					placeholder: 'e.g. 1999',
					description: 'Price in the smallest currency unit: 1999 is 19.99',
					routing: { send: { type: 'body', property: 'variants.item_price' } },
				},
				{
					displayName: 'Title',
					name: 'title',
					type: 'string',
					default: '',
					placeholder: 'e.g. Red, Medium',
					description: 'Name of the variant shown to buyers',
					routing: { send: { type: 'body', property: 'variants.variation_title' } },
				},
			] as INodeProperties[]
		).sort((a, b) => a.displayName.localeCompare(b.displayName)),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: { show: show(['getAll']) },
		description: 'Max number of results to return',
		routing: { output: { maxResults: '={{ $value }}' } },
	},
];
