import {afterEach,describe,expect,it,vi} from 'vitest';
import {evolutionRequest} from '@/lib/evolution.server';
describe('Missing WhatsApp instance',()=>{
 afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
 it('treats a not-yet-created instance as disconnected without hiding other failures',async()=>{
  vi.stubEnv('LOVABLE_API_KEY','test-workspace');vi.stubEnv('UDC_EVOLUTION_API_JOS_API_KEY','test-connection');
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{"response":{"message":["Instance not found"]}}',{status:404})));
  await expect(evolutionRequest('/instance/fetchInstances','GET',undefined,true)).resolves.toEqual([]);
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('Unauthorized',{status:401})));
  await expect(evolutionRequest('/instance/fetchInstances','GET',undefined,true)).rejects.toThrow('401');
 });
});