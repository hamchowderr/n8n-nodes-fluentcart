import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { listSearch, loadOptions } from './listSearch';
import { couponFields, couponOperations } from './resources/coupon';
import { customerFieldsDescription, customerOperations } from './resources/customer';
import { customerAddressFields, customerAddressOperations } from './resources/customerAddress';
import { emailNotification } from './resources/emailNotification';
import { labelFields, labelOperations } from './resources/label';
import { licenseFields, licenseOperations } from './resources/license';
import { storeModule } from './resources/module';
import { orderFields, orderOperations } from './resources/order';
import { paymentMethod } from './resources/paymentMethod';
import { productFields, productOperations } from './resources/product';
import { productVariantFields, productVariantOperations } from './resources/productVariant';
import { productAttribute } from './resources/productAttribute';
import { productDownload } from './resources/productDownload';
import { renewal } from './resources/renewal';
import { review } from './resources/review';
import { shippingClass } from './resources/shippingClass';
import { shippingMethod } from './resources/shippingMethod';
import { shippingSetting } from './resources/shippingSetting';
import { shippingZone } from './resources/shippingZone';
import { storageDriver } from './resources/storageDriver';
import { storeSetting } from './resources/storeSetting';
import { taxClass } from './resources/taxClass';
import { taxRate } from './resources/taxRate';
import { taxRecord } from './resources/taxRecord';
import { taxSetting } from './resources/taxSetting';
import { reportFields, reportOperations } from './resources/report';
import { shipment } from './resources/shipment';
import { subscriptionFields, subscriptionOperations } from './resources/subscription';
import { storeFile } from './resources/storeFile';
import { productIntegration } from './resources/productIntegration';
import { printTemplate } from './resources/printTemplate';
import { onboarding } from './resources/onboarding';
import { media } from './resources/media';
import { lookup } from './resources/lookup';
import { integration } from './resources/integration';
import { dashboard } from './resources/dashboard';
import { activity } from './resources/activity';
import { DEFAULT_VERSION, NODE_VERSIONS, moveIntoCollection } from './shared/versioning';

// Version 2: optional parameters n8n's review found at the top of the form
// move into collections. Version 1 keeps them in place for saved workflows.
moveIntoCollection(couponFields, 'coupon', ['status', 'stackable', 'showOnCheckout'], {
	name: 'additionalFields',
	displayName: 'Additional Fields',
});
moveIntoCollection(customerAddressFields, 'customerAddress', ['typeFilter'], {
	name: 'getAllOptions',
	displayName: 'Options',
});
moveIntoCollection(orderFields, 'order', ['manageStock'], {
	name: 'updateStatusFields',
	displayName: 'Additional Fields',
});
moveIntoCollection(
	reportFields,
	'report',
	[
		'groupKey',
		'reportCurrency',
		'horizon',
		'activityPeriod',
		'riskBucket',
		'netSalesOnly',
		'cohortGroupBy',
		'cohortMetric',
		'retentionPeriod',
	],
	{ name: 'reportOptions', displayName: 'Options' },
);
moveIntoCollection(subscriptionFields, 'subscription', ['skipReason'], {
	name: 'skipRenewalFields',
	displayName: 'Additional Fields',
});

export class Fluentcart implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'FluentCart',
		name: 'fluentcart',
		icon: {
			light: 'file:../../icons/fluentcart.svg',
			dark: 'file:../../icons/fluentcart.dark.svg',
		},
		group: ['transform'],
		version: NODE_VERSIONS,
		defaultVersion: DEFAULT_VERSION,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Manage orders, customers, products, coupons, subscriptions, shipping, tax and store settings in FluentCart, and read its reports',
		defaults: {
			name: 'FluentCart',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'fluentcartApi', required: true }],
		requestDefaults: {
			// The credential turns these relative paths into the site's REST URL.
			ignoreHttpStatusErrors: true,
			returnFullResponse: true,
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Activity', value: 'activity' },
					{ name: 'Coupon', value: 'coupon' },
					{ name: 'Customer', value: 'customer' },
					{ name: 'Customer Address', value: 'customerAddress' },
					{ name: 'Dashboard', value: 'dashboard' },
					{ name: 'Email Notification', value: 'emailNotification' },
					{ name: 'File', value: 'storeFile' },
					{ name: 'Integration', value: 'integration' },
					{ name: 'Label', value: 'label' },
					{ name: 'License (Pro)', value: 'license' },
					{ name: 'Lookup', value: 'lookup' },
					{ name: 'Media', value: 'media' },
					{ name: 'Module', value: 'module' },
					{ name: 'Onboarding', value: 'onboarding' },
					{ name: 'Order', value: 'order' },
					{ name: 'Payment Method', value: 'paymentMethod' },
					{ name: 'Print Template', value: 'printTemplate' },
					{ name: 'Product', value: 'product' },
					{ name: 'Product Attribute', value: 'productAttribute' },
					{ name: 'Product Downloadable File', value: 'productDownload' },
					{ name: 'Product Integration', value: 'productIntegration' },
					{ name: 'Product Variant', value: 'productVariant' },
					{ name: 'Renewal Invoice', value: 'renewal' },
					{ name: 'Report', value: 'report' },
					{ name: 'Review', value: 'review' },
					{ name: 'Shipment', value: 'shipment' },
					{ name: 'Shipping Class', value: 'shippingClass' },
					{ name: 'Shipping Method', value: 'shippingMethod' },
					{ name: 'Shipping Setting', value: 'shippingSetting' },
					{ name: 'Shipping Zone', value: 'shippingZone' },
					{ name: 'Storage Driver', value: 'storageDriver' },
					{ name: 'Store Setting', value: 'storeSetting' },
					{ name: 'Subscription', value: 'subscription' },
					{ name: 'Tax Class', value: 'taxClass' },
					{ name: 'Tax Rate', value: 'taxRate' },
					{ name: 'Tax Record', value: 'taxRecord' },
					{ name: 'Tax Setting', value: 'taxSetting' },
				],
				default: 'order',
			},
			couponOperations,
			...couponFields,
			customerOperations,
			...customerFieldsDescription,
			customerAddressOperations,
			...customerAddressFields,
			emailNotification.operations,
			...emailNotification.fields,
			labelOperations,
			...labelFields,
			licenseOperations,
			...licenseFields,
			storeModule.operations,
			...storeModule.fields,
			orderOperations,
			...orderFields,
			paymentMethod.operations,
			...paymentMethod.fields,
			productOperations,
			...productFields,
			productAttribute.operations,
			...productAttribute.fields,
			productDownload.operations,
			...productDownload.fields,
			productVariantOperations,
			...productVariantFields,
			renewal.operations,
			...renewal.fields,
			reportOperations,
			...reportFields,
			review.operations,
			...review.fields,
			shipment.operations,
			...shipment.fields,
			shippingClass.operations,
			...shippingClass.fields,
			shippingMethod.operations,
			...shippingMethod.fields,
			shippingSetting.operations,
			...shippingSetting.fields,
			shippingZone.operations,
			...shippingZone.fields,
			storageDriver.operations,
			...storageDriver.fields,
			storeSetting.operations,
			...storeSetting.fields,
			subscriptionOperations,
			...subscriptionFields,
			taxClass.operations,
			...taxClass.fields,
			taxRate.operations,
			...taxRate.fields,
			taxRecord.operations,
			...taxRecord.fields,
			taxSetting.operations,
			...taxSetting.fields,
			activity.operations,
			...activity.fields,
			dashboard.operations,
			...dashboard.fields,
			integration.operations,
			...integration.fields,
			lookup.operations,
			...lookup.fields,
			media.operations,
			...media.fields,
			onboarding.operations,
			...onboarding.fields,
			printTemplate.operations,
			...printTemplate.fields,
			productIntegration.operations,
			...productIntegration.fields,
			storeFile.operations,
			...storeFile.fields,
		],
	};

	methods = { listSearch, loadOptions };
}
