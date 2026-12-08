import type { IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { defineResource, type ParamSpec } from '../../shared/builder';
import { multipartFile } from '../../shared/routing';

const driver: ParamSpec = {
	name: 'fileDriver',
	label: 'Storage',
	key: 'driver',
	to: 'query',
	type: 'options',
	required: true,
	default: 'local',
	description: 'Where the files are stored',
	options: [
		{ name: 'Amazon S3', value: 's3' },
		{ name: 'Local (This Site)', value: 'local' },
	],
};

/**
 * The local driver stops after `per_page` files (default 10) and has no page
 * parameter, so 'Limit' goes to FluentCart as `per_page`. Amazon S3 ignores it
 * and returns every file; the node then trims to 'Limit'.
 */
async function limitAsPerPage(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const limit = Number(this.getNodeParameter('maxResults', 50));
	return { ...requestOptions, qs: { ...(requestOptions.qs ?? {}), per_page: limit } };
}

/** Files in the store's download storage, which products attach as downloads. */
export const storeFile = defineResource('storeFile', 'getAll', [
	{
		name: 'Delete',
		value: 'delete',
		action: 'Delete file',
		description: 'Permanently remove a file from the download storage',
		method: 'DELETE',
		path: '/files/delete',
		deleted: true,
		params: [
			{ name: 'filePath', label: 'File Path', key: 'file_path', to: 'query', required: true, placeholder: 'e.g. guide.zip__fluent-cart__.1796537044.zip', description: "The file's path, from 'Get Many'" },
			driver,
			{ name: 'fileBucket', label: 'Bucket', key: 'bucket', to: 'query', optional: true, description: 'The bucket, for Amazon S3' },
		],
	},
	{
		name: 'Get Buckets',
		value: 'getBuckets',
		action: 'Get file buckets',
		description: 'List the buckets of a storage driver',
		method: 'GET',
		path: '/files/bucket-list',
		params: [driver],
	},
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many files',
		description: 'List the files in the download storage',
		method: 'GET',
		path: '/files',
		rootProperty: 'files',
		limit: true,
		preSend: [limitAsPerPage],
		params: [
			driver,
			{ name: 'fileSearch', label: 'Search', key: 'search', to: 'query', optional: true, placeholder: 'e.g. guide', description: 'Only files whose name contains this text' },
		],
	},
	{
		name: 'Upload',
		value: 'upload',
		action: 'Upload file',
		description: "Upload the input item's binary file to the download storage. Attach it to a product with 'Product Downloadable File' > 'Add'.",
		method: 'POST',
		path: '/files/upload',
		preSend: [multipartFile('file')],
		params: [
			{ name: 'binaryPropertyName', label: 'Input Binary Field', to: 'none', required: true, default: 'data', placeholder: 'e.g. data', description: 'The name of the input binary field holding the file' },
			{ name: 'uploadName', label: 'File Name', key: 'name', required: true, placeholder: 'e.g. user-guide', description: 'The stored name, without the extension (it keeps the original one)' },
			{ ...driver, name: 'uploadDriver', to: 'body' },
		],
	},
]);
