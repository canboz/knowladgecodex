import { loadEnvConfig } from '@next/env';
import OpenAI from 'openai';
loadEnvConfig(process.cwd());
async function main() {
  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 0, timeout: 15000, logLevel: 'off' });
    await client.models.retrieve(process.env.OPENAI_MODEL!);
    console.log('Configured AI model is accessible. No generation request was made.');
  } catch (error) {
    console.log(JSON.stringify({ modelAccessible: false, status: error instanceof OpenAI.APIError ? error.status : undefined }));
    process.exitCode = 1;
  }
}
main();
