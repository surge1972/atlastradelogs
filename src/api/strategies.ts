import { apiGet, apiPost, apiPut, apiDelete } from './client';

export function listStrategies() {
  return apiGet('/strategies');
}

export function getStrategy(id: string) {
  return apiGet(`/strategies/${id}`);
}

export function createStrategy(ir: unknown) {
  return apiPost('/strategies', ir);
}

export function updateStrategy(id: string, ir: unknown) {
  return apiPut(`/strategies/${id}`, ir);
}

export function deleteStrategy(id: string) {
  return apiDelete(`/strategies/${id}`);
}

export function testStrategy(id: string) {
  return apiPost(`/strategies/${id}/test`, {});
}

export function deployStrategy(id: string) {
  return apiPost(`/strategies/${id}/deploy`, {});
}

export function stopStrategy(id: string) {
  return apiPost(`/strategies/${id}/stop`, {});
}
