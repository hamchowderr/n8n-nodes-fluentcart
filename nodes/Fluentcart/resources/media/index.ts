import { defineResource, type ParamSpec } from '../../shared/builder';
import { multipartFile } from '../../shared/routing';

const binaryField: ParamSpec = {
	name: 'binaryPropertyName',
	label: 'Input Binary Field',
	to: 'none',
	required: true,
	default: 'data',
	placeholder: 'e.g. data',
	description: 'The name of the input binary field holding the image',
};

/** Images in the WordPress media library, as FluentCart uses them. */
export const media = defineResource('media', 'getAll', [
	{
		name: 'Get Many',
		value: 'getAll',
		action: 'Get many media images',
		description: 'List the images in the media library. Fails with a message when there are none.',
		method: 'GET',
		path: '/app/attachments',
		rootProperty: 'attachments',
		limit: true,
	},
	{
		name: 'Upload',
		value: 'upload',
		action: 'Upload media image',
		description: "Add the input item's binary image to the media library",
		method: 'POST',
		path: '/app/upload-attachments',
		preSend: [multipartFile('file')],
		params: [binaryField],
	},
	{
		name: 'Upload for Editor',
		value: 'uploadEditor',
		action: 'Upload media image for editor',
		description: "Add the input item's binary image to the media library and return its full media details",
		method: 'POST',
		path: '/upload-editor-file',
		preSend: [multipartFile('file')],
		params: [binaryField],
	},
]);
