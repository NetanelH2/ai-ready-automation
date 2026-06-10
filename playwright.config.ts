import {defineConfig, devices} from '@playwright/test'
import os from 'os'
import dotenv from 'dotenv'

dotenv.config({quiet: true})

export default defineConfig({
	testDir: './src',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 2 : undefined,
	reporter: [
		['list'],
		[
			'allure-playwright',
			{
				resultsDir: 'allure-results',
				environmentInfo: {
					os_platform: os.platform(),
					os_release: os.release(),
					os_version: os.version(),
					node_version: process.version,
				},
			},
		],
		[
			'html',
			{
				open: 'never',
				outputFolder: 'playwright-report',
			},
		],
		['junit', {outputFile: 'test-results/results.xml'}],
	],
	use: {
		baseURL: 'https://www.saucedemo.com/',
		trace: 'on',
	},

	projects: [
		{
			name: 'chromium',
			use: {
				...devices['Desktop Chrome'],
			},
		},
		...(process.env.CI
			? [
					{
						name: 'firefox',
						use: {
							...devices['Desktop Firefox'],
						},
					},
					{
						name: 'webkit',
						use: {
							...devices['Desktop Safari'],
						},
					},
				]
			: []),
	],
})
