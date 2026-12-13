export async function evolutionRequest(path: string, method = 'GET', body?: unknown, allowMissingInstance = false) {
 const apiKey = process.env['LOVABLE_API_KEY'];
 const connectionKey = process.env['UDC_EVOLUTION_API_JOS_API_KEY'];
 if(!apiKey || !connectionKey) throw new Error('A conexão da Evolution API ainda não está configurada.');
 const response = await fetch(`https://connector-gateway.lovable.dev/udc_evolution_api_jos${path}`, { method, headers: { Authorization:`Bearer ${apiKey}`, 'X-Connection-Api-Key':connectionKey, 'Content-Type':'application/json' }, ...(body === undefined ? {} : {body:JSON.stringify(body)}) });
 if(!response.ok) { const errorBody = await response.text(); if(allowMissingInstance && response.status === 404 && errorBody.includes('Instance') && errorBody.includes('not found')) return []; console.error(`Evolution request failed [${response.status}]: ${errorBody}`); throw new Error(`Evolution API [${response.status}]: ${errorBody}`); }
 return response.json() as Promise<unknown>;
}