import {
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
} from 'n8n-workflow';
import { fluentApiRequest, getPath } from '../Fluentcart/shared/transport';

/**
 * Polling trigger. Each event is a list endpoint sorted by ID, newest first;
 * the trigger remembers the highest ID it has seen and emits only records
 * above it.
 */
interface PollEvent {
	endpoint: string;
	dataPath: string;
	idField: string;
	pro?: boolean;
}

export const EVENTS: Record<string, PollEvent> = {
	newCustomer: { endpoint: '/customers', dataPath: 'customers.data', idField: 'id' },
	newLicense: {
		endpoint: '/licensing/licenses',
		dataPath: 'licenses.data',
		idField: 'id',
		pro: true,
	},
	newOrder: { endpoint: '/orders', dataPath: 'orders.data', idField: 'id' },
	newSubscription: { endpoint: '/subscriptions', dataPath: 'data.data', idField: 'id' },
};

const SORT = { sort_by: 'id', sort_type: 'desc' };
const PAGE_SIZE = 50;
const MAX_PAGES = 20;

export class FluentcartTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'FluentCart Trigger',
		name: 'fluentcartTrigger',
		icon: {
			light: 'file:../../icons/fluentcart.svg',
			dark: 'file:../../icons/fluentcart.dark.svg',
		},
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description:
			'Starts the workflow when an order, customer, subscription or license is added in FluentCart',
		defaults: {
			name: 'FluentCart Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'fluentcartApi', required: true }],
		properties: [
			{
				displayName: 'Trigger On',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'New Customer',
						value: 'newCustomer',
						description: 'A customer is added, by checkout or by hand',
					},
					{
						name: 'New License (Pro)',
						value: 'newLicense',
						description: 'Requires FluentCart Pro. A license is issued.',
					},
					{
						name: 'New Order',
						value: 'newOrder',
						description: 'An order is created, including renewals and unpaid orders',
					},
					{
						name: 'New Subscription',
						value: 'newSubscription',
						description: 'A subscription is created',
					},
				],
				default: 'newOrder',
				required: true,
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const eventName = this.getNodeParameter('event') as string;
		const event = EVENTS[eventName];
		const staticData = this.getWorkflowStaticData('node');
		const cursorKey = `${eventName}LastId`;
		const lastId = Number(staticData[cursorKey] ?? 0);
		const isManual = this.getMode() === 'manual';
		const extras = { pro: event.pro };

		// Manual test, or the first poll after activation: look at the newest record only.
		if (isManual || !lastId) {
			const response = await fluentApiRequest.call(
				this,
				'GET',
				event.endpoint,
				{ ...SORT, page: 1, per_page: 1 },
				undefined,
				extras,
			);
			const newest = (getPath(response, event.dataPath) as IDataObject[] | undefined)?.[0];
			if (!isManual) {
				// Nothing existed yet: remember that, so the next record counts as new.
				staticData[cursorKey] = newest ? Number(newest[event.idField]) : -1;
				return null;
			}
			return newest ? [this.helpers.returnJsonArray([newest])] : null;
		}

		const fresh: IDataObject[] = [];
		for (let page = 1; page <= MAX_PAGES; page++) {
			const response = await fluentApiRequest.call(
				this,
				'GET',
				event.endpoint,
				{ ...SORT, page, per_page: PAGE_SIZE },
				undefined,
				extras,
			);
			const records = (getPath(response, event.dataPath) as IDataObject[] | undefined) ?? [];
			const newer = records.filter((record) => Number(record[event.idField]) > lastId);
			fresh.push(...newer);
			if (records.length < PAGE_SIZE || newer.length < records.length) break;
		}
		if (fresh.length === 0) return null;

		fresh.sort((a, b) => Number(a[event.idField]) - Number(b[event.idField]));
		staticData[cursorKey] = Number(fresh[fresh.length - 1][event.idField]);
		return [this.helpers.returnJsonArray(fresh)];
	}
}
