import type { INodeProperties } from 'n8n-workflow';
import {
	PRODUCT_ALL_FIELDS,
	PRODUCT_SIMPLE_FIELDS,
	productLocator,
} from '../../shared/descriptions';
import { addOperations } from '../../shared/builder';
import { getManyFields, operationRouting, outputFields } from '../../shared/routing';
import { productExtraOperations } from './extra';

const show = (operation: string[]) => ({ resource: ['product'], operation });
const PRODUCT_PATH = '/products/{productId}';

export const productOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['product'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create product',
			description: 'Add a draft product. Set its pricing in FluentCart before you sell it.',
			routing: operationRouting({ method: 'POST', path: '/products', rootProperty: 'data' }),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete product',
			description: 'Permanently remove a product and its variants',
			routing: operationRouting({ method: 'DELETE', path: PRODUCT_PATH, deleted: true }),
		},
		{
			name: 'Duplicate',
			value: 'duplicate',
			action: 'Duplicate product',
			description: 'Copy a product into a new draft',
			routing: operationRouting({
				method: 'POST',
				path: '/products/{productId}/duplicate',
				rootProperty: 'product',
			}),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get product',
			description: 'Retrieve a product with its details and variants',
			routing: operationRouting({
				method: 'GET',
				path: PRODUCT_PATH,
				rootProperty: 'product',
				simplifyFields: PRODUCT_SIMPLE_FIELDS,
				idField: 'ID',
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many products',
			description: 'List or search products by title, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/products',
				rootProperty: 'products.data',
				simplifyFields: PRODUCT_SIMPLE_FIELDS,
				idField: 'ID',
			}),
		},
		{
			name: 'Update Stock',
			value: 'updateStock',
			action: 'Update product stock',
			description: 'Set the stock of one product variant. FluentCart updates the stock status.',
			routing: operationRouting({
				method: 'PUT',
				path: '/products/{productId}/update-inventory/{variantId}',
			}),
		},
	],
	default: 'get',
};

export const productFields: INodeProperties[] = [
	{
		...productLocator,
		displayOptions: { show: show(['delete', 'duplicate', 'get', 'updateStock']) },
	},
	{
		displayName: 'Title',
		name: 'title',
		description: 'Product name shown in the store',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Developer Toolkit',
		displayOptions: { show: show(['create']) },
		routing: { send: { type: 'body', property: 'post_title' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			{
				displayName: 'Bundle',
				name: 'isBundle',
				type: 'boolean',
				default: false,
				description: 'Whether the product is a bundle of other products',
				routing: {
					send: {
						type: 'body',
						property: 'detail.other_info.is_bundle_product',
						value: '={{ $value ? "yes" : "no" }}',
					},
				},
			},
			{
				displayName: 'Fulfillment Type',
				name: 'fulfillmentType',
				type: 'options',
				default: 'digital',
				options: [
					{ name: 'Digital', value: 'digital' },
					{ name: 'Physical', value: 'physical' },
				],
				description: 'Default: Digital',
				routing: { send: { type: 'body', property: 'detail.fulfillment_type' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'draft',
				options: [
					{ name: 'Draft', value: 'draft' },
					{ name: 'Published', value: 'publish' },
				],
				description: 'Default: Draft',
				routing: { send: { type: 'body', property: 'post_status' } },
			},
		],
	},
	{
		displayName: 'Options',
		name: 'duplicateOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['duplicate']) },
		options: [
			{
				displayName: 'Copy Downloadable Files',
				name: 'files',
				type: 'boolean',
				default: false,
				description: 'Whether to copy the downloadable files',
				routing: {
					send: {
						type: 'body',
						property: 'import_downloadable_files',
						value: '={{ String($value) }}',
					},
				},
			},
			{
				displayName: 'Copy License Settings',
				name: 'licenses',
				type: 'boolean',
				default: false,
				description: 'Whether to copy the license settings (FluentCart Pro)',
				routing: {
					send: {
						type: 'body',
						property: 'import_license_settings',
						value: '={{ String($value) }}',
					},
				},
			},
			{
				displayName: 'Copy Stock Settings',
				name: 'stock',
				type: 'boolean',
				default: false,
				description: 'Whether to copy the stock management settings',
				routing: {
					send: {
						type: 'body',
						property: 'import_stock_management',
						value: '={{ String($value) }}',
					},
				},
			},
		],
	},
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
		displayOptions: { show: show(['updateStock']) },
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	{
		displayName: 'Total Stock',
		name: 'totalStock',
		type: 'number',
		required: true,
		default: 0,
		typeOptions: { minValue: 0 },
		displayOptions: { show: show(['updateStock']) },
		description: 'Units the store holds in total, including units committed to unfulfilled orders',
		routing: { send: { type: 'body', property: 'total_stock' } },
	},
	{
		displayName: 'Available Stock',
		name: 'available',
		type: 'number',
		required: true,
		default: 0,
		typeOptions: { minValue: 0 },
		displayOptions: { show: show(['updateStock']) },
		description: 'Units customers can still buy',
		routing: { send: { type: 'body', property: 'available' } },
	},
	...getManyFields(show(['getAll'])),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. toolkit',
				description: 'Matches the product title',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'View',
				name: 'activeView',
				type: 'options',
				default: 'publish',
				description: 'Show only the products in one of the tabs of the FluentCart products screen',
				options: [
					{ name: 'Bundle', value: 'bundle' },
					{ name: 'Digital', value: 'digital' },
					{ name: 'Draft', value: 'draft' },
					{ name: 'Not Bundle', value: 'non_bundle' },
					{ name: 'Not Subscription', value: 'not_subscribable' },
					{ name: 'Physical', value: 'physical' },
					{ name: 'Published', value: 'publish' },
					{ name: 'Subscription', value: 'subscribable' },
				],
				routing: { send: { type: 'query', property: 'active_view' } },
			},
		],
	},
	...outputFields(show(['get', 'getAll']), PRODUCT_SIMPLE_FIELDS, PRODUCT_ALL_FIELDS, 'ID'),
];

addOperations('product', productOperations, productFields, productExtraOperations);
