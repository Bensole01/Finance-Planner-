import { describe,it,expect } from 'vitest';
import { resolveLastWriteWins,sortOutboxItems } from '../src/lib/syncEngine';
describe('outbox sync',()=>{
 it('uses Last-Write-Wins',()=>{const local={updatedAt:'2026-12-29T10:00:00Z',balance:100};const remote={updatedAt:'2026-12-29T11:00:00Z',balance:90};expect(resolveLastWriteWins(local,remote).balance).toBe(90)});
 it('represents soft-delete tombstones',()=>{const local:{updatedAt:string;deletedAt:string|null}={updatedAt:'2026-12-29T10:00:00Z',deletedAt:null};const remote:{updatedAt:string;deletedAt:string|null}={updatedAt:'2026-12-29T12:00:00Z',deletedAt:'2026-12-29T12:00:00Z'};expect(resolveLastWriteWins(local,remote).deletedAt).toBeTruthy});
 it('flushes outbox mutations in UTC timestamp order',()=>{const ordered=sortOutboxItems([{clientUpdatedAt:'2026-12-29T12:00:00Z',id:'later'},{clientUpdatedAt:'2026-12-29T10:00:00Z',id:'earlier'}]);expect(ordered.map(x=>x.id)).toEqual(['earlier','later'])});
});
