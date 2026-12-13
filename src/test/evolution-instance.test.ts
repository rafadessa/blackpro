import {describe,it,expect} from 'vitest';
import {instanceForUser} from '@/lib/evolution-instance';
describe('WhatsApp ownership',()=>{
 it('gives different resellers different instances',()=>{expect(instanceForUser('7f2c1497-1202-4bca-9087-0be340cf8ea7')).toBe('jose-7f2c1497-1202-4bca-9087-0be340cf8ea7');expect(instanceForUser('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee')).not.toBe(instanceForUser('7f2c1497-1202-4bca-9087-0be340cf8ea7'));});
});