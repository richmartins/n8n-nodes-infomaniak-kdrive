import type { INodeProperties } from 'n8n-workflow';

export const folderOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['folder'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a folder',
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a folder',
				description: 'Move the folder and its contents to the trash',
			},
			{
				name: 'List',
				value: 'list',
				action: 'List folder contents',
				description: 'List files and subfolders inside a folder',
			},
		],
		default: 'list',
	},
];

export const folderFields: INodeProperties[] = [
	{
		displayName: 'Drive ID',
		name: 'driveId',
		type: 'string',
		default: '',
		placeholder: 'Leave empty to use the default from credentials',
		displayOptions: { show: { resource: ['folder'] } },
	},

	{
		displayName: 'Parent Folder ID',
		name: 'parentId',
		type: 'string',
		required: true,
		default: '',
		description: 'ID of the parent folder. Use 1 for the kDrive root.',
		displayOptions: { show: { resource: ['folder'], operation: ['create'] } },
	},
	{
		displayName: 'Folder Name',
		name: 'folderName',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { resource: ['folder'], operation: ['create'] } },
	},

	{
		displayName: 'Folder ID',
		name: 'folderId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { resource: ['folder'], operation: ['delete'] } },
	},

	{
		displayName: 'Folder ID',
		name: 'folderId',
		type: 'string',
		required: true,
		default: '1',
		description: 'ID of the folder to list. Use 1 for the kDrive root.',
		displayOptions: { show: { resource: ['folder'], operation: ['list'] } },
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: { show: { resource: ['folder'], operation: ['list'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 100,
		typeOptions: { minValue: 1, maxValue: 1000 },
		displayOptions: { show: { resource: ['folder'], operation: ['list'], returnAll: [false] } },
	},
];
