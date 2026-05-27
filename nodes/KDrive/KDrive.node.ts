import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { kDriveApiRequest, kDriveApiRequestAllItems, getDriveId } from './GenericFunctions';
import { fileOperations, fileFields } from './descriptions/FileDescription';
import { folderOperations, folderFields } from './descriptions/FolderDescription';

export class KDrive implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Infomaniak kDrive',
		name: 'kDrive',
		icon: 'file:kdrive.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Interact with Infomaniak kDrive — list, upload, download, share files',
		defaults: { name: 'kDrive' },
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'infomaniakKDriveApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: 'https://api.infomaniak.com',
			headers: { 'Content-Type': 'application/json' },
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'File', value: 'file' },
					{ name: 'Folder', value: 'folder' },
				],
				default: 'file',
			},
			...fileOperations,
			...fileFields,
			...folderOperations,
			...folderFields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		const credentials = await this.getCredentials('infomaniakKDriveApi');
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				const driveId = getDriveId.call(this, i, credentials);

				// ────────────────────────────────────────────────────────────
				// FILE OPERATIONS
				// ────────────────────────────────────────────────────────────
				if (resource === 'file') {
					if (operation === 'download') {
						const fileId = this.getNodeParameter('fileId', i) as string;
						const binaryPropertyName = this.getNodeParameter(
							'binaryPropertyName',
							i,
						) as string;

						// Fetch metadata so we know the name + mime type.
						const meta = await kDriveApiRequest.call(
							this,
							'GET',
							`/2/drive/${driveId}/files/${fileId}`,
						);

						// Download raw bytes. kDrive returns the file (often via a redirect).
						const buffer = (await this.helpers.httpRequestWithAuthentication.call(
							this,
							'infomaniakKDriveApi',
							{
								method: 'GET',
								url: `https://api.infomaniak.com/2/drive/${driveId}/files/${fileId}/download`,
								encoding: 'arraybuffer',
								returnFullResponse: false,
								json: false,
							},
						)) as Buffer;

						const binaryData = await this.helpers.prepareBinaryData(
							Buffer.from(buffer),
							meta?.name ?? `file-${fileId}`,
							meta?.mime_type,
						);

						returnData.push({
							json: meta as IDataObject,
							binary: { [binaryPropertyName]: binaryData },
							pairedItem: { item: i },
						});
						continue;
					}

					if (operation === 'upload') {
						const parentId = this.getNodeParameter('parentId', i) as string;
						const binaryPropertyName = this.getNodeParameter(
							'binaryPropertyName',
							i,
						) as string;
						const conflict = this.getNodeParameter('conflict', i) as string;

						const binaryData = this.helpers.assertBinaryData(i, binaryPropertyName);
						const fileName =
							(this.getNodeParameter('fileName', i, '') as string) ||
							binaryData.fileName ||
							'unnamed';
						const buffer = await this.helpers.getBinaryDataBuffer(i, binaryPropertyName);

						const response = await this.helpers.httpRequestWithAuthentication.call(
							this,
							'infomaniakKDriveApi',
							{
								method: 'POST',
								url: `https://api.infomaniak.com/2/drive/${driveId}/upload`,
								qs: {
									directory_id: parentId,
									file_name: fileName,
									total_size: buffer.length,
									conflict,
								},
								body: buffer,
								headers: {
									'Content-Type': binaryData.mimeType || 'application/octet-stream',
								},
								json: false,
							},
						);

						const parsed =
							typeof response === 'string' ? JSON.parse(response) : response;
						returnData.push({
							json: (parsed.data ?? parsed) as IDataObject,
							pairedItem: { item: i },
						});
						continue;
					}

					if (operation === 'get') {
						const fileId = this.getNodeParameter('fileId', i) as string;
						const data = await kDriveApiRequest.call(
							this,
							'GET',
							`/2/drive/${driveId}/files/${fileId}`,
						);
						returnData.push({ json: data, pairedItem: { item: i } });
						continue;
					}

					if (operation === 'delete') {
						const fileId = this.getNodeParameter('fileId', i) as string;
						const data = await kDriveApiRequest.call(
							this,
							'DELETE',
							`/2/drive/${driveId}/files/${fileId}`,
						);
						returnData.push({ json: { success: true, ...data }, pairedItem: { item: i } });
						continue;
					}

					if (operation === 'move') {
						const fileId = this.getNodeParameter('fileId', i) as string;
						const destinationId = this.getNodeParameter('destinationId', i) as string;
						const data = await kDriveApiRequest.call(
							this,
							'POST',
							`/2/drive/${driveId}/files/${fileId}/move/${destinationId}`,
						);
						returnData.push({ json: data, pairedItem: { item: i } });
						continue;
					}

					if (operation === 'copy') {
						const fileId = this.getNodeParameter('fileId', i) as string;
						const destinationId = this.getNodeParameter('destinationId', i) as string;
						const newName = this.getNodeParameter('newName', i, '') as string;
						const body: IDataObject = { destination_directory_id: destinationId };
						if (newName) body.name = newName;
						const data = await kDriveApiRequest.call(
							this,
							'POST',
							`/2/drive/${driveId}/files/${fileId}/copy`,
							body,
						);
						returnData.push({ json: data, pairedItem: { item: i } });
						continue;
					}

					if (operation === 'rename') {
						const fileId = this.getNodeParameter('fileId', i) as string;
						const newName = this.getNodeParameter('newName', i) as string;
						const data = await kDriveApiRequest.call(
							this,
							'POST',
							`/2/drive/${driveId}/files/${fileId}/rename`,
							{ name: newName },
						);
						returnData.push({ json: data, pairedItem: { item: i } });
						continue;
					}

					if (operation === 'share') {
						const fileId = this.getNodeParameter('fileId', i) as string;
						const shareOptions = this.getNodeParameter('shareOptions', i, {}) as IDataObject;

						const body: IDataObject = {};
						if (shareOptions.password) body.password = shareOptions.password;
						if (shareOptions.validUntil) body.valid_until = shareOptions.validUntil;
						if (shareOptions.permission) body.permission = shareOptions.permission;
						if (shareOptions.canDownload !== undefined)
							body.can_download = shareOptions.canDownload;

						const data = await kDriveApiRequest.call(
							this,
							'POST',
							`/2/drive/${driveId}/files/${fileId}/share/link`,
							body,
						);
						returnData.push({ json: data, pairedItem: { item: i } });
						continue;
					}

					if (operation === 'search') {
						const query = this.getNodeParameter('query', i, '') as string;
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;

						const qs: IDataObject = {};
						if (query) qs.query = query;
						if (filters.type) qs.types = filters.type;
						if (filters.extension) qs.extensions = filters.extension;
						if (filters.modifiedAfter) qs.modified_after = filters.modifiedAfter;

						if (returnAll) {
							const results = await kDriveApiRequestAllItems.call(
								this,
								'GET',
								`/2/drive/${driveId}/files/search`,
								{},
								qs,
							);
							returnData.push(
								...results.map((r) => ({ json: r as IDataObject, pairedItem: { item: i } })),
							);
						} else {
							qs.limit = this.getNodeParameter('limit', i) as number;
							const results = await kDriveApiRequest.call(
								this,
								'GET',
								`/2/drive/${driveId}/files/search`,
								undefined,
								qs,
							);
							const arr = Array.isArray(results) ? results : results?.data ?? [];
							returnData.push(
								...arr.map((r: IDataObject) => ({ json: r, pairedItem: { item: i } })),
							);
						}
						continue;
					}
				}

				if (resource === 'folder') {
					if (operation === 'list') {
						const folderId = this.getNodeParameter('folderId', i) as string;
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;

						if (returnAll) {
							const results = await kDriveApiRequestAllItems.call(
								this,
								'GET',
								`/2/drive/${driveId}/files/${folderId}/files`,
							);
							returnData.push(
								...results.map((r) => ({ json: r as IDataObject, pairedItem: { item: i } })),
							);
						} else {
							const limit = this.getNodeParameter('limit', i) as number;
							const results = await kDriveApiRequest.call(
								this,
								'GET',
								`/2/drive/${driveId}/files/${folderId}/files`,
								undefined,
								{ limit },
							);
							const arr = Array.isArray(results) ? results : [];
							returnData.push(
								...arr.map((r: IDataObject) => ({ json: r, pairedItem: { item: i } })),
							);
						}
						continue;
					}

					if (operation === 'create') {
						const parentId = this.getNodeParameter('parentId', i) as string;
						const folderName = this.getNodeParameter('folderName', i) as string;
						const data = await kDriveApiRequest.call(
							this,
							'POST',
							`/2/drive/${driveId}/files/${parentId}/directory`,
							{ name: folderName },
						);
						returnData.push({ json: data, pairedItem: { item: i } });
						continue;
					}

					if (operation === 'delete') {
						const folderId = this.getNodeParameter('folderId', i) as string;
						const data = await kDriveApiRequest.call(
							this,
							'DELETE',
							`/2/drive/${driveId}/files/${folderId}`,
						);
						returnData.push({ json: { success: true, ...data }, pairedItem: { item: i } });
						continue;
					}
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
