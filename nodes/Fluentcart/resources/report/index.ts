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
	/** Takes a 'params[currency]' filter. */
	currency?: boolean;
	method?: 'GET' | 'POST';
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
	{
		name: 'Get Country Heat Map',
		value: 'countryHeatMap',
		path: '/reports/country-heat-map',
		action: 'Get country heat map',
		description: 'Number of orders per customer country, all time',
		dated: false,
	},
	{
		name: 'Get Coupon Breakdown',
		value: 'couponBreakdown',
		path: '/reports/coupons',
		action: 'Get coupon breakdown report',
		description: 'Per-coupon orders, customers, sales and discount for a period, in cents',
		currency: true,
	},
	{
		name: 'Get Customer Insights',
		value: 'customerInsights',
		path: '/reports/customer-insights',
		action: 'Get customer insights report',
		description: 'Repeat purchase rates, lifetime value and time between orders for customers of a period',
		currency: true,
	},
	{
		name: 'Get Failed Orders',
		value: 'failedOrders',
		path: '/reports/failed-orders',
		action: 'Get failed orders report',
		description: 'Orders whose payment failed in a period',
		currency: true,
	},
	{
		name: 'Get Future Renewals',
		value: 'futureRenewals',
		path: '/reports/future-renewals',
		action: 'Get future renewals report',
		description: 'Projected subscription renewals and revenue per month ahead, in cents',
		dated: false,
		currency: true,
	},
	{
		name: 'Get Installments',
		value: 'installments',
		path: '/reports/installments',
		action: 'Get installments report',
		description: 'Installment plans: payments collected, scheduled and overdue, in cents',
		dated: false,
		currency: true,
	},
	{
		name: 'Get Installments at Risk',
		value: 'installmentsAtRisk',
		path: '/reports/installments/at-risk',
		action: 'Get installments at risk report',
		description: 'Installment plans with overdue or lapsed payments, one item per plan',
		dated: false,
		currency: true,
	},
	{
		name: 'Get Locations',
		value: 'locations',
		path: '/reports/locations',
		action: 'Get locations report',
		description: 'Orders, customers and sales per country for a period, in cents',
		currency: true,
	},
	{
		name: 'Get New vs Returning Customers',
		value: 'newVsReturning',
		path: '/reports/fetch-new-vs-returning-customer',
		action: 'Get new vs returning customers report',
		description: 'Orders and sales from new and from returning customers in a period',
		currency: true,
	},
	{
		name: 'Get Order Mix',
		value: 'orderMix',
		path: '/reports/order-mix',
		action: 'Get order mix report',
		description: 'Orders of a period by type, status, discount and fulfillment',
		currency: true,
	},
	{
		name: 'Get Overview',
		value: 'overview',
		path: '/reports/overview',
		action: 'Get reports overview',
		description: 'Gross and net revenue per month this year against last year, with top countries and products',
		dated: false,
		currency: true,
	},
	{
		name: 'Get Recent Activities',
		value: 'recentActivities',
		path: '/reports/get-recent-activities',
		action: 'Get recent activities report',
		description: 'The latest store activity, as on the dashboard',
		dated: false,
	},
	{
		name: 'Get Recent Orders',
		value: 'recentOrders',
		path: '/reports/get-recent-orders',
		action: 'Get recent orders report',
		description: 'The latest orders, as on the dashboard',
		dated: false,
	},
	{
		name: 'Get Report Meta',
		value: 'reportMeta',
		path: '/reports/fetch-report-meta',
		action: 'Get report meta',
		description: 'Currencies, order counts per currency, store mode and first order date the reports use',
	},
	{
		name: 'Get Sales Growth',
		value: 'salesGrowth',
		path: '/reports/sales-growth-chart',
		action: 'Get sales growth report',
		description: 'Orders and net revenue per day, month or year of a period',
		grouped: true,
		currency: true,
	},
	{
		name: 'Get Source Channels',
		value: 'sourceChannels',
		path: '/reports/source-channels',
		action: 'Get source channels report',
		description: 'Customers and revenue per marketing channel (email, search, social, direct) for a period',
		grouped: true,
		currency: true,
	},
	{
		name: 'Get Sources',
		value: 'sources',
		path: '/reports/sources',
		action: 'Get sources report',
		description: 'Orders and sales per UTM source for a period, in cents',
		currency: true,
	},
	{
		name: 'Get Subscription Cohorts',
		value: 'subscriptionCohorts',
		path: '/reports/subscription-cohorts',
		action: 'Get subscription cohorts report',
		description: 'Subscriber or MRR retention per signup cohort. Needs retention snapshots.',
		dated: false,
		currency: true,
	},
	{
		name: 'Get Subscription Retention',
		value: 'subscriptionRetention',
		path: '/reports/subscription-retention',
		action: 'Get subscription retention report',
		description: 'Active, new and churned subscriptions per period',
		currency: true,
	},
	{
		name: 'Get Subscription Variations',
		value: 'subscriptionVariations',
		path: '/reports/subscription-variations',
		action: 'Get subscription variations',
		description: 'Products and variations that have subscriptions, for filtering subscription reports',
		dated: false,
	},
	{
		name: 'Generate Retention Snapshots',
		value: 'generateRetention',
		path: '/reports/retention-snapshots/generate',
		action: 'Generate retention snapshots',
		description: "Start rebuilding the subscription retention data. Run 'Run Retention Snapshot Step' with the returned token until it is done.",
		dated: false,
		method: 'POST',
	},
	{
		name: 'Run Retention Snapshot Step',
		value: 'retentionStep',
		path: '/reports/retention-snapshots/step',
		action: 'Run retention snapshot step',
		description: "Run the next step of a retention snapshot rebuild started with 'Generate Retention Snapshots'",
		dated: false,
		method: 'POST',
	},
];

const ranged = REPORTS.filter((r) => r.dated !== false).map((r) => r.value);
const grouped = REPORTS.filter((r) => r.grouped).map((r) => r.value);
const withCurrency = REPORTS.filter((r) => r.currency).map((r) => r.value);

export const reportOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['report'] } },
	options: [...REPORTS].sort((a, b) => (a.name < b.name ? -1 : 1)).map(
		(report): INodePropertyOptions => ({
			name: report.name,
			value: report.value,
			action: report.action,
			description: report.description,
			routing: operationRouting({ method: report.method ?? 'GET', path: report.path }),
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
	{
		displayName: 'Currency',
		name: 'reportCurrency',
		type: 'string',
		default: '',
		placeholder: 'e.g. USD',
		displayOptions: { show: show(withCurrency) },
		description: "Only orders in this currency. Left empty, the store's default currency.",
		routing: { send: { type: 'query', property: 'params[currency]', value: '={{ $value || undefined }}' } },
	},
	{
		displayName: 'Months Ahead',
		name: 'horizon',
		type: 'options',
		default: '12',
		displayOptions: { show: show(['futureRenewals']) },
		description: 'How far ahead to project',
		options: [
			{ name: '12 Months', value: '12' },
			{ name: '3 Months', value: '3' },
			{ name: '6 Months', value: '6' },
		],
		routing: { send: { type: 'query', property: 'params[horizon]' } },
	},
	{
		displayName: 'Period',
		name: 'activityPeriod',
		type: 'options',
		default: 'all',
		displayOptions: { show: show(['recentActivities']) },
		description: 'Which activity to include',
		options: [
			{ name: 'All', value: 'all' },
			{ name: 'This Week', value: 'this_week' },
			{ name: 'Today', value: 'today' },
			{ name: 'Yesterday', value: 'yesterday' },
		],
		routing: { send: { type: 'query', property: 'groupKey' } },
	},
	{
		displayName: 'Bucket',
		name: 'riskBucket',
		type: 'options',
		default: 'overdue',
		displayOptions: { show: show(['installmentsAtRisk']) },
		description: 'Overdue plans, or plans that have lapsed',
		options: [
			{ name: 'Lapsed', value: 'lapsed' },
			{ name: 'Overdue', value: 'overdue' },
		],
		routing: { send: { type: 'query', property: 'bucket' } },
	},
	{
		displayName: 'Net Sales Only',
		name: 'netSalesOnly',
		type: 'boolean',
		default: false,
		displayOptions: { show: show(['overview']) },
		description: 'Whether to count net sales only',
		routing: { send: { type: 'query', property: 'params[net_sales_only]', value: '={{ $value ? 1 : 0 }}' } },
	},
	{
		displayName: 'Cohort By',
		name: 'cohortGroupBy',
		type: 'options',
		default: 'month',
		displayOptions: { show: show(['subscriptionCohorts']) },
		description: 'Group subscribers by signup month or year',
		options: [
			{ name: 'Month', value: 'month' },
			{ name: 'Year', value: 'year' },
		],
		routing: { send: { type: 'query', property: 'params[groupBy]' } },
	},
	{
		displayName: 'Metric',
		name: 'cohortMetric',
		type: 'options',
		default: 'subscribers',
		displayOptions: { show: show(['subscriptionCohorts']) },
		description: 'Count subscribers or recurring revenue',
		options: [
			{ name: 'MRR', value: 'mrr' },
			{ name: 'Subscribers', value: 'subscribers' },
		],
		routing: { send: { type: 'query', property: 'params[metric]' } },
	},
	{
		displayName: 'Period',
		name: 'retentionPeriod',
		type: 'options',
		default: 'month',
		displayOptions: { show: show(['subscriptionRetention']) },
		description: 'Count per month or per year',
		options: [
			{ name: 'Month', value: 'month' },
			{ name: 'Year', value: 'year' },
		],
		routing: { send: { type: 'query', property: 'params[period]' } },
	},
	{
		displayName: 'Token',
		name: 'snapshotToken',
		type: 'string',
		typeOptions: { password: true },
		required: true,
		default: '',
		displayOptions: { show: show(['retentionStep']) },
		description: "The token 'Generate Retention Snapshots' returned",
		routing: { send: { type: 'body', property: 'token' } },
	},
];
