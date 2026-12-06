import { defineResource, type ParamSpec } from '../../shared/builder';
import { productLocator } from '../../shared/descriptions';

const downloadId: ParamSpec = {
	name: 'downloadId',
	label: 'Downloadable File ID',
	description: "The downloadable file's ID, from 'Add'",
	required: true,
	placeholder: 'e.g. 3',
};

const driver: ParamSpec = {
	name: 'driver',
	label: 'Storage',
	key: 'driver',
	type: 'options',
	required: true,
	default: 'local',
	description: 'Where the file is stored',
	options: [
		{ name: 'Amazon S3', value: 's3' },
		{ name: 'Local (This Site)', value: 'local' },
	],
};

/** Downloadable files attached to digital products. */
export const productDownload = defineResource('productDownload', 'add', [
	{
		name: 'Add',
		value: 'add',
		action: 'Add product downloadable files',
		description:
			"Attach already-uploaded files to a product as downloads. Returns all the product's downloadable files.",
		method: 'POST',
		path: '/products/{productId}/sync-downloadable-files',
		rootProperty: 'downloadable_files',
		params: [
			{ name: 'productId', label: 'Product', description: '', property: productLocator, to: 'path' },
			{
				name: 'downloadableFiles',
				label: 'Files (JSON)',
				key: 'downloadable_files',
				type: 'json',
				required: true,
				default:
					'[{"title": "User guide", "type": "zip", "driver": "local", "file_name": "guide.zip", "file_path": "guide.zip", "product_variation_id": [], "settings": {"download_limit": "", "download_expiry": ""}}]',
				description:
					"The files as a JSON list. 'file_name' and 'file_path' are the stored name from 'File > Upload'; an empty 'product_variation_id' means every variant.",
			},
		],
	},
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete product downloadable file',
		description: 'Detach a downloadable file from its product',
		method: 'DELETE',
		path: '/products/{downloadId}/delete',
		deleted: true,
		params: [downloadId],
	},
	{
		name: 'Get Download Link',
		value: 'getLink',
		action: 'Get product download link',
		description: 'Get a signed link to a downloadable file, valid for 7 days',
		method: 'GET',
		path: '/products/getDownloadableUrl/{downloadId}',
		params: [downloadId],
	},
	{
		name: 'Update',
		value: 'update',
		action: 'Update product downloadable file',
		description: 'Replace the details of a downloadable file. Send every field you want to keep.',
		method: 'PUT',
		path: '/products/{downloadId}/update',
		params: [
			downloadId,
			{ name: 'title', label: 'Title', key: 'title', required: true, placeholder: 'e.g. User guide', description: 'Name shown to the customer' },
			{ name: 'fileType', label: 'File Type', key: 'type', required: true, placeholder: 'e.g. zip', description: 'The file type, usually its extension' },
			driver,
			{
				name: 'fileName',
				label: 'Stored File Name',
				key: 'file_name',
				required: true,
				placeholder: 'e.g. guide.zip__fluent-cart__.1796537044.zip',
				description: "The stored file name, from 'File > Upload'",
			},
			{ name: 'filePath', label: 'File Path', key: 'file_path', optional: true, description: 'Stored path, if different from the file name' },
			{
				name: 'variantIds',
				label: 'Variant IDs',
				key: 'product_variation_id',
				list: true,
				optional: true,
				placeholder: 'e.g. 6, 10',
				description: 'Comma-separated variants that include the file. Leave empty for every variant.',
			},
			{ name: 'serial', label: 'Position', key: 'serial', type: 'number', optional: true, description: 'Sort position among the product files' },
			{ name: 'downloadLimit', label: 'Download Limit', key: 'settings.download_limit', type: 'number', optional: true, description: 'How many times a buyer can download it (0 for no limit)' },
			{ name: 'downloadExpiry', label: 'Expiry Days', key: 'settings.download_expiry', type: 'number', optional: true, description: 'Days the download stays available after purchase (0 for no limit)' },
		],
	},
]);
