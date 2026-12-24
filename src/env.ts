import { defineEnvVars } from '@sveltejs/kit/env'

export const variables = defineEnvVars({
	TRAIN_API_KEY: {
		static: true,
		description: 'CTA Train Tracker API key'
	}
})
