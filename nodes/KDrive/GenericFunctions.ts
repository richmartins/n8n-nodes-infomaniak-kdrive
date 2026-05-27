import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	IHttpRequestOptions,
	IHttpRequestMethods,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

const BASE_URL = 'https://api.infomaniak.com';

/**
 * Generic JSON request against the Infomaniak API.
 * Authentication is injected by the credential (Bearer token).
 *
 * Most kDrive responses are wrapped as: { result: "success", data: ... } or
 * { result: "error", error: { code, description } }. We unwrap `data` here.
 */
export async function kDriveApiRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	endpoint: string,
	body: IDataObject | Buffer | undefined = undefined,
	qs: IDataObject = {},
	option: Partial<IHttpRequestOptions> = {},
): Promise<any> {
	const options: IHttpRequestOptions = {
		method,
		url: `${BASE_URL}${endpoint}`,
		qs,
		json: true,
		...option,
	};

	if (body !== undefined && Object.keys(option).indexOf('body') === -1) {
		options.body = body as IDataObject;
	}

	if (Object.keys(qs).length === 0) {
		delete options.qs;
	}

	try {
		const response = await this.helpers.httpRequestWithAuthentication.call(
			this,
			'infomaniakKDriveApi',
			options,
		);

		// Unwrap { result, data } envelope when present.
		if (response && typeof response === 'object' && 'result' in response) {
			if (response.result === 'error') {
				throw new NodeApiError(this.getNode(), response as JsonObject, {
					message: response.error?.description ?? 'Infomaniak kDrive API error',
				});
			}
			return response.data ?? response;
		}
		return response;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

/**
 * Paginated list helper. The kDrive API uses cursor-based pagination on most
 * file-listing endpoints via `cursor` and returns `has_more` + `cursor` fields.
 */
export async function kDriveApiRequestAllItems(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	endpoint: string,
	body: IDataObject = {},
	qs: IDataObject = {},
): Promise<any[]> {
	const items: any[] = [];
	let cursor: string | undefined;

	do {
		const query: IDataObject = { ...qs, limit: 200 };
		if (cursor) query.cursor = cursor;

		// When pagination is exposed, the response is the raw envelope, not unwrapped.
		const raw = await this.helpers.httpRequestWithAuthentication.call(
			this,
			'infomaniakKDriveApi',
			{
				method,
				url: `${BASE_URL}${endpoint}`,
				qs: query,
				body: Object.keys(body).length ? body : undefined,
				json: true,
				returnFullResponse: true,
			},
		);

		const payload = raw.body ?? raw;
		const data = payload.data ?? payload;

		if (Array.isArray(data)) {
			items.push(...data);
		}

		cursor = payload.response?.cursor;
		if (!payload.response?.has_more) cursor = undefined;
	} while (cursor);

	return items;
}

/**
 * Resolve the drive ID for the current call. Operations can override the
 * default drive set on the credential by passing `driveId` as a node param.
 */
export function getDriveId(
	this: IExecuteFunctions,
	itemIndex: number,
	credentials: IDataObject,
): string {
	const override = this.getNodeParameter('driveId', itemIndex, '') as string;
	return override || (credentials.driveId as string);
}
