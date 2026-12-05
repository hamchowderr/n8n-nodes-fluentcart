import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { operationRouting } from '../../shared/routing';

const show = (operation: string[]) => ({ resource: ['report'], operation });

interface ReportSpec {
	name: string;
	value: string;
	path: string;
	action: string;
	description: string;
	grouped?: boolean;
	dated?: boolean;
}

/**
 * The free FluentCart reports, as shown on its Reports screen. Units differ by
 * report (verified on 2.3.4, 2026-12-05); each description says which.
 */
const REPORTS: ReportSpec[] = [
	{
		name: 'Get Coupons',
		value: 'coupons',
		path: '/reports/coupon-overview',
		action: 'Get coupon report',
		description: 'Coupon use for a period: discount given, orders with a coupon and their share',
		grouped: true,
	},
	{
		name: 'Get Customers',
		value: 'customers',
		path: '/reports/customer-overview',
		action: 'Get customer report',
		description:
			'New, returning and renewing customers for a period, with net revenue from each in cents',
		grouped: true,
	},
	{
		name: 'Get Dashboard Stats',
		value: 'dashboardStats',
		path: '/reports/dashboard-stats',
		action: 'Get dashboard stats',
		description:
			'The headline numbers of the FluentCart dashboard: all orders, paid orders, paid items and paid order value (in cents)',
		dated: false,
	},
	{
		name: 'Get Orders',
		value: 'orders',
		path: '/reports/order-chart',
		action: 'Get order report',
		description:
			'Order count, items, gross and net sales, refunds and averages for a period, in whole currency units',
		grouped: true,
	},
	{
		name: 'Get Payment Methods',
		value: 'paymentMethods',
		path: '/reports/payment-methods',
		action: 'Get payment method report',
		description:
			'Orders, sales and refunds per payment method for a period, in whole currency units',
		grouped: true,
	},
	{
		name: 'Get Product Sales',
		value: 'productSales',
		path: '/reports/product-sales',
		action: 'Get product sales report',
		description: 'Units, orders, gross, refunds and net per product for a period, in cents',
		grouped: true,
	},
	{
		name: 'Get Refunds',
		value: 'refunds',
		path: '/reports/refunds-overview',
		action: 'Get refund report',
		description:
			'Refunded amount and count, full and partial refunds, by payment method and reason, in whole currency units',
		grouped: true,
	},
	{
		name: 'Get Revenue',
		value: 'revenue',
		path: '/reports/revenue',
		action: 'Get revenue report',
		description:
			'Gross sales, net revenue, refunds, tax, shipping and discounts for a period, per day, month or year, in whole currency units',
		grouped: true,
	},
	{
		name: 'Get Subscription Health',
		value: 'subscriptionHealth',
		path: '/reports/subscription-health',
		action: 'Get subscription health',
		description:
			'Current MRR, ARPU and subscriptions by state (active, trial, failing, paused, canceling), in whole currency units',
		dated: false,
	},
	{
		name: 'Get Subscriptions',
		value: 'subscriptions',
		path: '/reports/subscriptions-overview',
		action: 'Get subscription report',
		description: 'New and churned subscriptions, churn rate, MRR changes and renewals for a period',
		grouped: true,
	},
	{
		name: 'Get Top Products',
		value: 'topProducts',
		path: '/reports/fetch-top-sold-products',
		action: 'Get top products report',
		description:
			'Best-selling products for a period by quantity, with sales in whole currency units',
	},
];

const ranged = REPORTS.filter((r) => r.dated !== false).map((r) => r.value);
const grouped = REPORTS.filter((r) => r.grouped).map((r) => r.value);

export const reportOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['report'] } },
	options: REPORTS.map(
		(report): INodePropertyOptions => ({
			name: report.name,
			value: report.value,
			action: report.action,
			description: report.description,
			routing: operationRouting({ method: 'GET', path: report.path }),
		}),
	),
	default: 'revenue',
};

export const reportFields: INodeProperties[] = [
	{
		displayName: 'Date Range',
		name: 'rangeKey',
		type: 'options',
		default: 'last_30',
		displayOptions: { show: show(ranged) },
		description: 'The period to report on',
		options: [
			{ name: 'Custom', value: 'custom' },
			{ name: 'Last 12 Months', value: 'last_12_months' },
			{ name: 'Last 30 Days', value: 'last_30' },
			{ name: 'Last 7 Days', value: 'last_7' },
			{ name: 'Last Month', value: 'last_month' },
			{ name: 'This Month', value: 'this_month' },
			{ name: 'Today', value: 'today' },
			{ name: 'Year to Date', value: 'year_to_date' },
		],
		routing: {
			send: {
				type: 'query',
				property: 'params[rangeKey]',
				value: "={{ $value === 'custom' ? undefined : $value }}",
			},
		},
	},
	{
		displayName: 'Start Date',
		name: 'startDate',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: { show: { ...show(ranged), rangeKey: ['custom'] } },
		description: 'First day of the period',
		routing: {
			send: { type: 'query', property: 'params[startDate]', value: '={{ $value.slice(0, 10) }}' },
		},
	},
	{
		displayName: 'End Date',
		name: 'endDate',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: { show: { ...show(ranged), rangeKey: ['custom'] } },
		description: 'Last day of the period',
		routing: {
			send: { type: 'query', property: 'params[endDate]', value: '={{ $value.slice(0, 10) }}' },
		},
	},
	{
		displayName: 'Start Date',
		name: 'dashboardStartDate',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: { show: show(['dashboardStats']) },
		description: 'First day of the period',
		routing: {
			send: { type: 'query', property: 'params[startDate]', value: '={{ $value.slice(0, 10) }}' },
		},
	},
	{
		displayName: 'End Date',
		name: 'dashboardEndDate',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: { show: show(['dashboardStats']) },
		description: 'Last day of the period',
		routing: {
			send: { type: 'query', property: 'params[endDate]', value: '={{ $value.slice(0, 10) }}' },
		},
	},
	{
		displayName: 'Group By',
		name: 'groupKey',
		type: 'options',
		default: 'default',
		displayOptions: { show: show(grouped) },
		description: 'How to split the chart data in the report',
		options: [
			{ name: 'Automatic', value: 'default' },
			{ name: 'Day', value: 'daily' },
			{ name: 'Month', value: 'monthly' },
			{ name: 'Year', value: 'yearly' },
		],
		routing: { send: { type: 'query', property: 'params[groupKey]' } },
	},
];
