import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
export default defineConfig({
 site:'https://novixa.lat',
 output:'server',
 adapter:cloudflare({imageService:'passthrough',remoteBindings:false,inspectorPort:false,prerenderEnvironment:'node'}),
});
