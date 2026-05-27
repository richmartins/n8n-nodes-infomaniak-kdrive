import {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class InfomaniakKDriveApi implements ICredentialType {
	name = 'infomaniakKDriveApi';

	displayName = 'Infomaniak kDrive API';

	documentationUrl = 'https://www.infomaniak.com/en/support/faq/2582/add-and-manage-infomaniak-api-tokens';

	icon = 'file:icons/infomaniak.svg' as const;

	properties: INodeProperties[] = [
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Personal API token from Infomaniak Manager → Profile → Developer → API tokens. Required scope: <code>drive</code>.',
		},
		{
			displayName: 'Default Drive ID',
			name: 'driveId',
			type: 'string',
			default: '',
			required: true,
			description:
				'Your kDrive ID (numeric). You can find it in the URL when browsing kDrive on ksuite.infomaniak.com, or via the <code>GET /3/drive</code> endpoint.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.infomaniak.com',
			url: '/2/profile',
			method: 'GET',
		},
	};
}
